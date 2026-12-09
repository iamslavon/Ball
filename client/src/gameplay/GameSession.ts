import type { EventBus } from '../core/EventBus';
import type { FixedUpdatable, FrameUpdatable } from '../core/GameLoop';
import type { Level } from '../entities/Level';
import type { LevelDef } from '@shared/levels/LevelDef';
import type { Vec3Like } from '../physics/RigidBodyLike';
import type { Toggleable } from './BallController';
import type { LevelRule } from './rules/LevelRule';

export type SessionState = 'playing' | 'finished' | 'respawning';

export interface GameEvents {
  levelStarted: { index: number; name: string };
  /** The level's win condition was met (e.g. all laps of the race done). */
  levelFinished: undefined;
  /** The player fell off (a lose rule fired); they come back after the respawn delay. */
  fellOff: undefined;
  /** The player was put back on the track mid-race. */
  respawned: undefined;
  /** A race (all laps) was finished on the level at `index`; `time` in seconds. */
  raceFinished: { index: number; time: number };
}

/** Where and when a player who fell off comes back. */
export interface RespawnPolicy {
  /** Seconds (simulation time) from the fall to the respawn. */
  readonly delay: number;
  /** World surface point to put the player on, or null to restart the level (e.g. the race hasn't started yet). */
  point(): Vec3Like | null;
}

export interface Spawnable {
  /** Put at rest on a surface point (world coordinates). */
  placeAt(x: number, surfaceY: number, z: number): void;
}

/**
 * Flow on the chosen track: start, finish, fall off and respawn, restart; another track only when the player picks one.
 * Knows nothing about rendering, physics details or the DOM — it builds levels and rules through injected factories.
 */
export class GameSession implements FixedUpdatable, FrameUpdatable {
  private level: Level | null = null;
  private rules: readonly LevelRule[] = [];
  private index = 0;
  private _state: SessionState = 'playing';
  private respawnIn = 0;

  constructor(
    private readonly levels: readonly LevelDef[],
    private readonly createLevel: (def: LevelDef) => Level,
    private readonly createRules: (level: Level) => readonly LevelRule[],
    private readonly player: Spawnable,
    private readonly controller: Toggleable,
    private readonly events: EventBus<GameEvents>,
    private readonly respawn: RespawnPolicy,
  ) {}

  get state(): SessionState {
    return this._state;
  }

  get levelIndex(): number {
    return this.index;
  }

  load(index: number): void {
    this.level?.dispose();
    this.index = index;
    this.level = this.createLevel(this.levels[index]);
    this.rules = this.createRules(this.level);
    this.restart();
  }

  /** Back to the start of the current level (level geometry is reused). */
  restart(): void {
    const def = this.levels[this.index];
    const p = this.level!.surfacePoint(def.start.x, def.start.y ?? 0, def.start.z); // level may be moving
    this.player.placeAt(p.x, p.y, p.z);
    for (const rule of this.rules) rule.reset?.();
    this.setState('playing');
    this.events.emit('levelStarted', { index: this.index, name: def.name });
  }

  fixedUpdate(dt: number): void {
    this.level?.fixedUpdate(dt);
    if (this._state === 'respawning') return this.waitToRespawn(dt);
    if (this._state !== 'playing') return;

    for (const rule of this.rules) {
      const outcome = rule.evaluate();
      if (outcome === 'won') return this.win();
      if (outcome === 'lost') return this.lose();
    }
  }

  frameUpdate(): void {
    this.level?.frameUpdate();
  }

  private win(): void {
    this.setState('finished');
    this.events.emit('levelFinished', undefined);
  }

  private lose(): void {
    this.setState('respawning');
    this.respawnIn = this.respawn.delay;
    this.events.emit('fellOff', undefined);
  }

  private waitToRespawn(dt: number): void {
    this.respawnIn -= dt;
    if (this.respawnIn > 0) return;
    const p = this.respawn.point();
    if (!p) return this.restart();
    this.player.placeAt(p.x, p.y, p.z);
    for (const rule of this.rules) rule.respawned?.();
    this.setState('playing');
    this.events.emit('respawned', undefined);
  }

  private setState(s: SessionState): void {
    this._state = s;
    this.controller.enabled = s === 'playing';
  }
}
