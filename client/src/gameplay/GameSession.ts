import type { EventBus } from '../core/EventBus';
import type { FixedUpdatable, FrameUpdatable } from '../core/GameLoop';
import type { Level } from '../entities/Level';
import type { LevelDef } from '@shared/levels/LevelDef';
import type { Toggleable } from './BallController';
import type { LevelRule } from './rules/LevelRule';

export type SessionState = 'playing' | 'won' | 'lost' | 'finished';

export interface GameEvents {
  levelStarted: { index: number; total: number; name: string };
  levelWon: { isLast: boolean };
  levelLost: undefined;
  /** A race (all laps) was finished on the level at `index`; `time` in seconds. */
  raceFinished: { index: number; time: number };
}

export interface Spawnable {
  /** Put at rest on a surface point (world coordinates). */
  placeAt(x: number, surfaceY: number, z: number): void;
}

/**
 * Level flow and state machine. Knows nothing about rendering, physics details
 * or the DOM — it builds levels and rules through injected factories.
 */
export class GameSession implements FixedUpdatable, FrameUpdatable {
  private level: Level | null = null;
  private rules: readonly LevelRule[] = [];
  private index = 0;
  private _state: SessionState = 'playing';

  constructor(
    private readonly levels: readonly LevelDef[],
    private readonly createLevel: (def: LevelDef) => Level,
    private readonly createRules: (level: Level) => readonly LevelRule[],
    private readonly player: Spawnable,
    private readonly controller: Toggleable,
    private readonly events: EventBus<GameEvents>,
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
    this.events.emit('levelStarted', { index: this.index, total: this.levels.length, name: def.name });
  }

  /** Next level after a win; from the start after the last one. */
  advance(): void {
    if (this._state === 'won') this.load(this.index + 1);
    else if (this._state === 'finished') this.load(0);
  }

  fixedUpdate(dt: number): void {
    this.level?.fixedUpdate(dt);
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
    const isLast = this.index === this.levels.length - 1;
    this.setState(isLast ? 'finished' : 'won');
    this.events.emit('levelWon', { isLast });
  }

  private lose(): void {
    this.setState('lost');
    this.events.emit('levelLost', undefined);
  }

  private setState(s: SessionState): void {
    this._state = s;
    this.controller.enabled = s === 'playing';
  }
}
