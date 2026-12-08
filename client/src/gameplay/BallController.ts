import * as CANNON from 'cannon-es';
import type { FixedUpdatable } from '../core/GameLoop';
import type { DirectionInput } from '../input/InputTypes';
import type { RigidBodyLike } from '../physics/RigidBodyLike';

export interface DriveConfig {
  readonly accel: number;
  readonly maxSpeed: number;
}

export interface Toggleable {
  enabled: boolean;
}

/**
 * "Gas pedal" control: while a direction is held, push the body that way —
 * but only while its speed along that direction is below `maxSpeed`.
 * Opposite direction = braking. Released = coasting.
 */
export class BallController implements FixedUpdatable, Toggleable {
  enabled = true;
  private readonly force = new CANNON.Vec3();

  constructor(
    private readonly input: DirectionInput,
    private readonly body: RigidBodyLike,
    private readonly cfg: DriveConfig,
  ) {}

  fixedUpdate(): void {
    if (!this.enabled) return;
    const { x, z } = this.input.direction;
    const len = Math.hypot(x, z); // < 1 for analog input (tilt): a gentler push
    if (len === 0) return;

    const v = this.body.velocity;
    if ((v.x * x + v.z * z) / len >= this.cfg.maxSpeed) return;

    const f = this.body.mass * this.cfg.accel;
    this.force.set(x * f, 0, z * f);
    this.body.applyForce(this.force);
  }
}
