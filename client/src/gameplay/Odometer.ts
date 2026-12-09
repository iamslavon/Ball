import type { FixedUpdatable } from '../core/GameLoop';

/** Distance covered while `counting` is true (e.g. while the race clock runs), for the average speed. */
export class Odometer implements FixedUpdatable {
  private _distance = 0;

  constructor(
    private readonly speed: () => number, // m/s
    private readonly counting: () => boolean,
  ) {}

  /** Meters since the last reset. */
  get distance(): number {
    return this._distance;
  }

  reset(): void {
    this._distance = 0;
  }

  fixedUpdate(dt: number): void {
    if (this.counting()) this._distance += this.speed() * dt;
  }
}
