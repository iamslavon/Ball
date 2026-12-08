import type { RigidBodyLike } from '../../physics/RigidBodyLike';
import type { LevelOutcome, LevelRule } from './LevelRule';

/** Lose when the body falls below `minY`. */
export class FallRule implements LevelRule {
  constructor(
    private readonly body: RigidBodyLike,
    private readonly minY: number,
  ) {}

  evaluate(): LevelOutcome | null {
    return this.body.position.y < this.minY ? 'lost' : null;
  }
}
