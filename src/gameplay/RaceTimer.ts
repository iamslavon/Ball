import type { FixedUpdatable } from '../core/GameLoop';

/** What the UI needs to show race times, in seconds. */
export interface RaceTimes {
  readonly running: boolean;
  /** Since the start of the race. */
  readonly total: number;
  /** Since the start of the current lap. */
  readonly currentLap: number;
  /** Finished laps, in order. */
  readonly laps: readonly number[];
}

/**
 * Race stopwatch on simulation time: it advances only in fixed steps, so a
 * paused game (menu open, tab hidden) doesn't count.
 */
export class RaceTimer implements FixedUpdatable, RaceTimes {
  private _running = false;
  private _total = 0;
  private lapStart = 0;
  private readonly _laps: number[] = [];

  get running(): boolean {
    return this._running;
  }

  get total(): number {
    return this._total;
  }

  get currentLap(): number {
    return this._total - this.lapStart;
  }

  get laps(): readonly number[] {
    return this._laps;
  }

  get bestLap(): number | null {
    return this._laps.length ? Math.min(...this._laps) : null;
  }

  start(): void {
    this._running = true;
  }

  /** Closes the current lap and starts the next one. */
  lap(): void {
    this._laps.push(this.currentLap);
    this.lapStart = this._total;
  }

  stop(): void {
    this._running = false;
  }

  reset(): void {
    this._running = false;
    this._total = 0;
    this.lapStart = 0;
    this._laps.length = 0;
  }

  fixedUpdate(dt: number): void {
    if (this._running) this._total += dt;
  }
}
