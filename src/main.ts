/**
 * Composition root — the only place that creates concrete classes and wires them.
 * Everything else depends on interfaces passed in through constructors.
 */
import './style.css';
import { AudioEngine } from './audio/AudioEngine';
import { createBrownNoiseBuffer, createWhiteNoiseBuffer } from './audio/createNoiseBuffer';
import { ChimeSound } from './audio/ChimeSound';
import { HoleSound } from './audio/HoleSound';
import { SplashSound } from './audio/SplashSound';
import { RollingSound } from './audio/RollingSound';
import { GameConfig as cfg } from './config/GameConfig';
import { EventBus } from './core/EventBus';
import { GameLoop } from './core/GameLoop';
import { Ball } from './entities/Ball';
import { GateMarker } from './entities/GateMarker';
import { Level } from './entities/Level';
import { PulseEffect } from './entities/PulseEffect';
import { SplashEffect } from './entities/SplashEffect';
import { WaterSurface } from './entities/WaterSurface';
import type { WorldContext } from './entities/WorldContext';
import { BallController } from './gameplay/BallController';
import { GameSession, type GameEvents } from './gameplay/GameSession';
import { RaceTimer } from './gameplay/RaceTimer';
import { FallRule } from './gameplay/rules/FallRule';
import { HoleCaptureRule } from './gameplay/rules/HoleCaptureRule';
import { LapRaceRule, type RaceListener } from './gameplay/rules/LapRaceRule';
import type { LevelRule } from './gameplay/rules/LevelRule';
import { SubmergedRule } from './gameplay/rules/SubmergedRule';
import { KeyboardInput } from './input/KeyboardInput';
import { LEVELS } from './levels/levels';
import { Buoyancy } from './physics/Buoyancy';
import { FloatingMotion, type PointLoad } from './physics/FloatingMotion';
import { PhysicsWorld } from './physics/PhysicsWorld';
import { WaveField } from './physics/WaveField';
import { MaterialLibrary } from './render/MaterialLibrary';
import { FollowCamera } from './render/FollowCamera';
import { RenderContext } from './render/RenderContext';
import { Hud } from './ui/Hud';
import { LevelMenu } from './ui/LevelMenu';
import { MessageOverlay } from './ui/MessageOverlay';
import { formatTime } from './ui/formatTime';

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
      splash.play(s.x, s.y, s.z, s.speed);
      water?.addSplash(s.x, s.z, s.speed / cfg.water.foam.fullSpeed);
      splashSound.play(s.speed);
    }, (p) => currentLevel?.hole?.shelters(p) ?? false) // the cup under the hole is dry
  : null;

// Gameplay
const input = new KeyboardInput();
const controller = new BallController(input, ball.body, cfg.drive);
const events = new EventBus<GameEvents>();
let currentLevel: Level | null = null;
const createLevel = (def: (typeof LEVELS)[number]): Level => {
  const level = new Level(world, materials, def, { platform: cfg.level, hole: cfg.hole, gate: cfg.gate, movable: !!waves }, ball.body, ball.radius);
  if (waves) level.attach(new FloatingMotion(level.root.body, waves, level.bounds, cfg.float, [ballLoad]));
  return (currentLevel = level);
};
// Race progress → stopwatch, next-gate marker, HUD, chimes (sounds are created below; only called once the game runs)
const timer = new RaceTimer();
const race: RaceListener = {
  onRaceProgress(p, passedGate, lapCompleted) {
    if (passedGate === null) timer.reset();
    else if (passedGate === 0 && !timer.running && !p.finished) timer.start();
    if (lapCompleted) timer.lap();
    if (p.finished) timer.stop();
    hud.setRace(p.lap, p.laps, p.nextGate, p.gates, p.finished);
    if (p.finished || !currentLevel) marker.hide();
    else marker.showAt(currentLevel.root.visuals, currentLevel.gates[p.nextGate]);
    if (passedGate === null || p.finished) return;
    (lapCompleted ? lapSound : gateSound).play();
  },
};
const session = new GameSession(
  LEVELS,
  createLevel,
  (level) => {
    const rules: LevelRule[] = [new FallRule(ball.body, cfg.level.loseY)];
    if (level.hole) rules.push(new HoleCaptureRule(level.hole, ball.body));
    if (level.gates.length) rules.push(new LapRaceRule(level.gates, ball.body, cfg.race.laps, race));
    if (buoyancy) rules.push(new SubmergedRule(buoyancy, cfg.buoyancy.lostAtSubmerged));
    return rules;
  },
  ball,
  controller,
  events,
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
const holeSound = new HoleSound(audio, noise.white, cfg.audio.hole);
const splashSound = new SplashSound(audio, noise.white, cfg.audio.splash);
const gateSound = new ChimeSound(audio, cfg.audio.gate);
const lapSound = new ChimeSound(audio, cfg.audio.lap);
const finishSound = new ChimeSound(audio, cfg.audio.finish);

// UI
const hud = new Hud(el('hud'), () => ball.horizontalSpeed, timer, 'Arrows — accelerate/brake · R — restart · L — levels · M — mute');
const overlay = new MessageOverlay(el('overlay'));

events.on('levelStarted', ({ index, total, name }) => {
  camera.snap();
  hud.setLevel(index, total, name);
  if (!currentLevel?.gates.length) {
    hud.clearRace();
    marker.hide();
  }
  overlay.hide();
  pulse.stop();
});
events.on('levelWon', ({ isLast }) => {
  const level = currentLevel;
  if (level?.hole) {
    const { x, z, radius } = level.hole.def;
    pulse.play(level.root.visuals, x, z, radius);
    holeSound.play();
  } else if (level?.gates.length) {
    const finish = level.gates[0];
    pulse.play(level.root.visuals, finish.x, finish.z, finish.halfWidth);
    finishSound.play();
  }
  const next = isLast ? 'Enter — play again' : 'Enter — next level';
  const best = timer.bestLap;
  const times = level?.gates.length && best !== null ? `Time ${formatTime(timer.total)} · Best lap ${formatTime(best)}\n` : '';
  overlay.show(isLast ? 'All levels complete!' : 'Level complete!', times + next, cfg.ui.winMessageDelayMs);
});
events.on('levelLost', () => {
  timer.stop();
  overlay.show('Fell off', 'R — retry');
});

input.onAction('restart', () => session.restart());
input.onAction('confirm', () => session.advance());
input.onAction('mute', () => audio.toggleMute());

// Level menu: modal, pauses the game (simulation, rendering, audio) while open
const menu = new LevelMenu(
  el('menu'),
  LEVELS.map((l) => l.name),
  {
    onPick: (index) => session.load(index),
    onOpenChange: (open) => {
      audio.setPaused(open);
      if (open) loop.stop();
      else loop.start();
    },
  },
);
input.onAction('menu', () => menu.show(session.levelIndex));

// Loop: forces → water clock → gameplay (incl. floating) → physics step; then visuals → audio → UI → render
const loop = new GameLoop(cfg.loop.fixedStep, cfg.loop.maxSubSteps).addFixed(controller);
if (waves && buoyancy) loop.addFixed(waves, buoyancy);
loop.addFixed(session, timer, physics).addFrame(ball, session, pulse, marker);
if (water) loop.addFrame(water, splash);
loop.addFrame(rolling, hud, camera, render).start();

session.load(0);
