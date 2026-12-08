import type { RigidBodyLike, Vec3Like } from '../../physics/RigidBodyLike';
import type { LevelOutcome, LevelRule } from './LevelRule';

export interface CaptureZone {
  hasCaptured(position: Vec3Like): boolean;
}

/** Win when the body ends up in the hole. */
export class HoleCaptureRule implements LevelRule {
  constructor(
    private readonly zone: CaptureZone,
    private readonly body: RigidBodyLike,
  ) {}

  evaluate(): LevelOutcome | null {
    return this.zone.hasCaptured(this.body.position) ? 'won' : null;
  }
}
