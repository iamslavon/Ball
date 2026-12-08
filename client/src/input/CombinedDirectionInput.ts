import type { DirectionInput } from './InputTypes';

/** Several direction sources at once (e.g. keyboard + tilt): their sum, capped at length 1. */
export class CombinedDirectionInput implements DirectionInput {
  private readonly dir = { x: 0, z: 0 };

  constructor(private readonly sources: readonly DirectionInput[]) {}

  get direction(): { readonly x: number; readonly z: number } {
    let x = 0;
    let z = 0;
    for (const s of this.sources) {
      x += s.direction.x;
      z += s.direction.z;
    }
    const len = Math.hypot(x, z);
    const k = len > 1 ? 1 / len : 1;
    this.dir.x = x * k;
    this.dir.z = z * k;
    return this.dir;
  }
}
