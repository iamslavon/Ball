/**
 * Composition root — the only place (with main.ts, which picks the tracks) that creates concrete classes and wires them.
 * Everything else depends on interfaces passed in through constructors.
 * The editor's test drive calls it too, so it plays a track with exactly the game's code.
 */
import './style.css';
import { AudioEngine } from './audio/AudioEngine';
import { createBrownNoiseBuffer, createWhiteNoiseBuffer } from './audio/createNoiseBuffer';
import { ChimeSound } from './audio/ChimeSound';
import { SplashSound } from './audio/SplashSound';
import { RollingSound } from './audio/RollingSound';
import { GameConfig as cfg } from './config/GameConfig';
import { EventBus } from './core/EventBus';
import { GameLoop } from './core/GameLoop';
import { Ball } from './entities/Ball';
import { GateMarker } from './entities/GateMarker';
import { GhostEffect } from './entities/GhostEffect';
import { Level } from './entities/Level';
import { PulseEffect } from './entities/PulseEffect';
import { SplashEffect } from './entities/SplashEffect';
import { WaterSurface } from './entities/WaterSurface';
import type { WorldContext } from './entities/WorldContext';
import { BallController } from './gameplay/BallController';
import { GameSession, type GameEvents } from './gameplay/GameSession';
import { GateRespawn } from './gameplay/GateRespawn';
import { Odometer } from './gameplay/Odometer';
import { PersonalBests } from './gameplay/PersonalBests';
import { RaceTimer } from './gameplay/RaceTimer';
import { FallRule } from './gameplay/rules/FallRule';
import { LapRaceRule, type RaceListener } from './gameplay/rules/LapRaceRule';
import type { LevelRule } from './gameplay/rules/LevelRule';
import { SubmergedRule } from './gameplay/rules/SubmergedRule';
import { CombinedDirectionInput } from './input/CombinedDirectionInput';
import type { ActionInput, DirectionInput, GameAction } from './input/InputTypes';
import { KeyboardInput } from './input/KeyboardInput';
import { TiltInput } from './input/TiltInput';
import { ActionButtons } from './input/ActionButtons';
import { isTouchDevice } from './input/isTouchDevice';
import type { LevelDef } from '@shared/levels/LevelDef';
import { Buoyancy } from './physics/Buoyancy';
import { FloatingMotion, type PointLoad } from './physics/FloatingMotion';
import { PhysicsWorld } from './physics/PhysicsWorld';
import { WaveField } from './physics/WaveField';
import { MaterialLibrary } from './render/MaterialLibrary';
import { FollowCamera } from './render/FollowCamera';
import { RenderContext } from './render/RenderContext';
import { ControlsDialog, type ControlHint } from './ui/ControlsDialog';
import { FinishPanel } from './ui/FinishPanel';
import { Hud } from './ui/Hud';
import { MessageOverlay } from './ui/MessageOverlay';
import { TapPrompt } from './ui/TapPrompt';
import { TrackMenu } from './ui/TrackMenu';

/** What the game lets the outside world follow (e.g. to save race times). */
export interface GameHandle {
  readonly events: Pick<EventBus<GameEvents>, 'on'>;
  /** The level being played. */
  readonly levelIndex: number;
  /** The player's best time per track; the leaderboard adds the saved ones. */
  readonly personalBests: PersonalBests;
}

/**
 * Starts the game on the page's #app, #hud, #actions, #finish, #overlay, #menu, #help and #tap-prompt elements.
 * The player races on the track they picked: after the finish they restart it or pick another one from the list.
 */

export function startGame(levels: readonly LevelDef[]): GameHandle {
  const el = (id: string) => document.getElementById(id)!;

  // Infrastructure
  const render = new RenderContext(el('app'), cfg.render);
  const physics = new PhysicsWorld(cfg.physics);
  const materials = new MaterialLibrary();
  const world: WorldContext = { scene: render.scene, physics };

  // Entities
  const ball = new Ball(world, materials.ball, cfg.ball);
  const camera = new FollowCamera(render.camera, render.sun, ball.body, { ...cfg.camera, fullSpeed: cfg.drive.maxSpeed });
  const pulse = new PulseEffect(cfg.effects);
  const ghost = new GhostEffect(ball, cfg.respawn.ghost);
  const marker = new GateMarker(materials.gateMarker, cfg.effects.marker);

  // Water (optional): one wave field drives both the visuals and the floating
  const waves = cfg.water.enabled ? new WaveField(cfg.water) : null;
  const water = waves ? new WaterSurface(render.scene, waves, cfg.water) : null;
  const ballLoad: PointLoad = {
    get active() { return physics.isTouching(ball.body); },
    position: ball.body.position,
    weight: cfg.ball.mass,
  };
  const splash = new SplashEffect(render.scene, cfg.effects.splash, cfg.physics.gravity);
  const buoyancy = waves
    ? new Buoyancy(ball.body, ball.radius, waves, cfg.buoyancy, Math.abs(cfg.physics.gravity), (s) => {
        if (physics.isTouching(ball.body)) return; // a wave washing over the deck under a rolling ball is no splash
        splash.play(s.x, s.y, s.z, s.speed);
        water?.addSplash(s.x, s.z, s.speed / cfg.water.foam.fullSpeed);
        splashSound.play(s.speed);
      })
    : null;

  // Input: keyboard everywhere; on phones/tablets also device tilt + on-screen buttons
  const touch = isTouchDevice();
  const keyboard = new KeyboardInput();
  const tilt = touch ? new TiltInput(cfg.tilt) : null;
  const direction: DirectionInput = tilt ? new CombinedDirectionInput([keyboard, tilt]) : keyboard;
  const key = (k: string) => (touch ? '' : ` (${k})`);
  const buttons = new ActionButtons(el('actions'), {
    restart: { icon: '⟲', title: `Restart${key('R')}` },
    menu: { icon: '☰', title: `Tracks${key('L')}` },
    help: { icon: '?', title: `Controls${key('H')}` },
    mute: { icon: '♪', title: `Sound on/off${key('M')}` },
  });
  const actionInputs: ActionInput[] = [keyboard, buttons];
  const onAction = (action: GameAction, handler: () => void) => actionInputs.forEach((i) => i.onAction(action, handler));

  // Gameplay
  const controller = new BallController(direction, ball.body, cfg.drive);
  const events = new EventBus<GameEvents>();
  let currentLevel: Level | null = null;
  let lapRule: LapRaceRule | null = null;
  const createLevel = (def: LevelDef): Level => {
    const level = new Level(world, materials, def, { platform: cfg.level, gate: cfg.gate, wall: cfg.wall, block: cfg.block, movable: !!waves });
    if (waves) level.attach(new FloatingMotion(level.root.body, waves, level.bounds, cfg.float, [ballLoad]));
    return (currentLevel = level);
  };
  // Race progress → stopwatch, next-gate marker, HUD, chimes (sounds are created below; only called once the game runs)
  const timer = new RaceTimer();
  const odometer = new Odometer(() => ball.horizontalSpeed, () => timer.running && session.state === 'playing');
  const personalBests = new PersonalBests();
  let lastFinish: { time: number; previousBest: number | undefined } | null = null;
  const race: RaceListener = {
    onRaceProgress(p, passedGate, lapCompleted) {
      if (passedGate === null) {
        timer.reset();
        odometer.reset();
        lastFinish = null;
      }
      else if (passedGate === 0 && !timer.running && !p.finished) timer.start();
      if (lapCompleted) timer.lap();
      if (p.finished) timer.stop();
      if (p.finished && passedGate !== null) {
        lastFinish = { time: timer.total, previousBest: personalBests.get(session.levelIndex) };
        personalBests.record(session.levelIndex, timer.total);
        events.emit('raceFinished', { index: session.levelIndex, time: timer.total });
      }
      hud.setRace(p);
      if (p.finished || !currentLevel) marker.hide();
      else marker.showAt(currentLevel.root.visuals, currentLevel.gates[p.nextGate]);
      if (passedGate === null || p.finished) return;
      (lapCompleted ? lapSound : gateSound).play();
    },
  };
  const session = new GameSession(
    levels,
    createLevel,
    (level) => {
      const rules: LevelRule[] = [new FallRule(ball.body, cfg.level.loseY)];
      lapRule = level.gates.length ? new LapRaceRule(level.gates, ball.body, cfg.race.laps, race) : null;
      if (lapRule) rules.push(lapRule);
      if (buoyancy) rules.push(new SubmergedRule(buoyancy, cfg.buoyancy.lostAtSubmerged));
      return rules;
    },
    ball,
    controller,
    events,
    new GateRespawn(cfg.respawn.delaySec, cfg.respawn.afterGate, () => currentLevel, () => lapRule?.lastPassed ?? null),
  );

  // Audio
  const audio = new AudioEngine(cfg.audio);
  const noise = { brown: createBrownNoiseBuffer(audio.context), white: createWhiteNoiseBuffer(audio.context) };
  const rolling = new RollingSound(
    audio,
    noise,
    {
      get rollingSpeed() { return ball.horizontalSpeed; },
      get grounded() { return physics.isTouching(ball.body); },
    },
    { ...cfg.audio.rolling, fullSpeed: cfg.drive.maxSpeed },
    ball.radius,
  );
  const splashSound = new SplashSound(audio, noise.white, cfg.audio.splash);
  const gateSound = new ChimeSound(audio, cfg.audio.gate);
  const lapSound = new ChimeSound(audio, cfg.audio.lap);
  const finishSound = new ChimeSound(audio, cfg.audio.finish);

  // UI
  const hud = new Hud(el('hud'), () => ball.horizontalSpeed, timer, 'Drive through the start gate');
  const overlay = new MessageOverlay(el('overlay'));
  const finishPanel = new FinishPanel(
    el('finish'),
    { onRestart: () => session.restart(), onTracks: () => menu.show(session.levelIndex) },
    touch ? null : { restart: 'R', tracks: 'L' },
  );

  // Menus: modal, they pause the game (simulation, rendering, audio) while open
  const pause = (open: boolean) => {
    audio.setPaused(open);
    if (open) loop.stop();
    else loop.start();
  };
  const menu = new TrackMenu(el('menu'), levels.map((l) => l.name), { onPick: (index) => session.load(index), onOpenChange: pause }, (i) => personalBests.get(i), !touch);
  const controlsHelp: ControlHint[] = touch
    ? [
        { keys: ['Tilt'], action: 'Roll the ball: tilt the phone the way you want it to go' },
        { keys: ['⟲'], action: 'Restart the race' },
        { keys: ['☰'], action: 'Choose a track' },
        { keys: ['♪'], action: 'Sound on/off' },
      ]
    : [
        { keys: ['↑', '↓', '←', '→'], action: 'Push the ball that way; the opposite arrow brakes' },
        { keys: ['R'], action: 'Restart the race' },
        { keys: ['L', 'Esc'], action: 'Choose a track' },
        { keys: ['M'], action: 'Sound on/off' },
        { keys: ['H'], action: 'This help' },
      ];
  const help = new ControlsDialog(el('help'), [...controlsHelp, { keys: ['Gates'], action: `Drive through the gates in order; ${cfg.race.laps} laps to finish` }], pause);

  events.on('levelStarted', ({ name }) => {
    camera.snap();
    tilt?.calibrate(); // the way the device is held now = no tilt
    hud.setTrack(name);
    if (!currentLevel?.gates.length) {
      hud.clearRace();
      marker.hide();
    }
    overlay.hide();
    finishPanel.hide();
    pulse.stop();
    ghost.stop();
  });
  events.on('levelFinished', () => {
    const level = currentLevel;
    if (level?.gates.length) {
      const finish = level.gates[0];
      pulse.play(level.root.visuals, finish.x, finish.y, finish.z, finish.halfWidth);
      finishSound.play();
    }
    if (!lastFinish) return;
    finishPanel.show(
      {
        track: levels[session.levelIndex].name,
        time: lastFinish.time,
        laps: [...timer.laps],
        previousBest: lastFinish.previousBest,
        averageKmh: lastFinish.time > 0 ? (odometer.distance / lastFinish.time) * 3.6 : 0,
      },
      cfg.ui.finishDelayMs,
    );
  });
  events.on('fellOff', () => overlay.show('Fell off', timer.running ? 'Back on the track in a moment' : ''));
  events.on('respawned', () => {
    overlay.hide();
    camera.snap();
    ghost.play();
  });

  onAction('restart', () => session.restart());
  onAction('menu', () => menu.show(session.levelIndex));
  onAction('help', () => help.toggle());
  onAction('mute', () => buttons.setPressed('mute', audio.toggleMute()));

  // Loop: forces → water clock → gameplay (incl. floating) → physics step; then visuals → audio → UI → render
  const loop = new GameLoop(cfg.loop.fixedStep, cfg.loop.maxSubSteps).addFixed(controller);
  if (waves && buoyancy) loop.addFixed(waves, buoyancy);
  loop.addFixed(session, timer, odometer, ghost, physics).addFrame(ball, session, pulse, marker);
  if (water) loop.addFrame(water, splash);
  loop.addFrame(rolling, hud, camera, render).start();

  session.load(0);

  // Tilt needs a tap first: iOS asks for sensor permission only from a user gesture
  if (tilt) {
    new TapPrompt(el('tap-prompt')).show('Tap to start', 'Hold the phone comfortably and tilt it to roll the ball', () => {
      void tilt.enable().then((ok) => {
        if (!ok) overlay.show('Tilt is off', 'Motion access was denied — allow it in browser settings and reload', 0);
      });
    });
  }

  return {
    events,
    get levelIndex() {
      return session.levelIndex;
    },
    personalBests,
  };
}
