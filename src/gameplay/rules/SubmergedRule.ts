import type { SubmersionSensor } from '../../physics/Buoyancy';
import type { LevelOutcome, LevelRule } from './LevelRule';

/** Lose when the body is more than `threshold` (0..1) under water. */
export class SubmergedRule implements LevelRule {
  constructor(
    private readonly sensor: SubmersionSensor,
    private readonly threshold: number,
  ) {}

  evaluate(): LevelOutcome | null {
    return this.sensor.submerged > this.threshold ? 'lost' : null;
  }
}
