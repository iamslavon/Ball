import type { FixedUpdatable } from '../core/GameLoop';

/** Something that can be shown see-through. */
export interface Fadeable {
  setOpacity(opacity: number): void;
}

export interface GhostConfig {
  /** Opacity while ghosted (0..1). */
  readonly opacity: number;
  /** Seconds fully ghosted before fading back. */
  readonly holdSec: number;
  /** Seconds to fade back to solid. */
  readonly fadeSec: number;
}

/** Makes the target see-through for a moment, then fades it back to solid. Runs on simulation time, so it pauses with the game. */
export class GhostEffect implements FixedUpdatable {
  private elapsed = -1; // < 0 → idle

  constructor(
    private readonly target: Fadeable,
    private readonly cfg: GhostConfig,
  ) {}

  play(): void {
    this.elapsed = 0;
    this.target.setOpacity(this.cfg.opacity);
  }

  stop(): void {
    if (this.elapsed < 0) return;
    this.elapsed = -1;
    this.target.setOpacity(1);
  }

  fixedUpdate(dt: number): void {
    if (this.elapsed < 0) return;
    this.elapsed += dt;
    const { opacity, holdSec, fadeSec } = this.cfg;
    const t = (this.elapsed - holdSec) / fadeSec;
    if (t >= 1) return this.stop();
    if (t > 0) this.target.setOpacity(opacity + (1 - opacity) * t);
  }
}
