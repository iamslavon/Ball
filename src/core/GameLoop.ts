/** Runs at a fixed rate (physics, gameplay). */
export interface FixedUpdatable {
  fixedUpdate(dt: number): void;
}

/** Runs once per rendered frame (visual sync, UI, rendering). */
export interface FrameUpdatable {
  frameUpdate(dt: number): void;
}

/**
 * Fixed-timestep loop. Fixed systems run in registration order every step,
 * frame systems once per animation frame. Substeps are capped so a slow frame
 * can't snowball.
 */
export class GameLoop {
  private readonly fixed: FixedUpdatable[] = [];
  private readonly frame: FrameUpdatable[] = [];
  private accumulator = 0;
  private last = 0;
  private rafId = 0;

  constructor(
    private readonly step: number,
    private readonly maxSubSteps: number,
  ) {}

  addFixed(...systems: FixedUpdatable[]): this {
    this.fixed.push(...systems);
    return this;
  }

  addFrame(...systems: FrameUpdatable[]): this {
    this.frame.push(...systems);
    return this;
  }

  start(): void {
    this.last = performance.now();
    this.rafId = requestAnimationFrame(this.tick);
  }

  stop(): void {
    cancelAnimationFrame(this.rafId);
  }

  private readonly tick = (now: number): void => {
    const dt = Math.min((now - this.last) / 1000, this.step * this.maxSubSteps);
    this.last = now;

    this.accumulator += dt;
    let steps = 0;
    while (this.accumulator >= this.step && steps < this.maxSubSteps) {
      for (const s of this.fixed) s.fixedUpdate(this.step);
      this.accumulator -= this.step;
      steps++;
    }

    for (const s of this.frame) s.frameUpdate(dt);
    this.rafId = requestAnimationFrame(this.tick);
  };
}
