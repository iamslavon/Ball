import type { Vec3 } from 'cannon-es';

export interface Vec3Like {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

/** What gameplay code needs from a dynamic body. `CANNON.Body` satisfies it. */
export interface RigidBodyLike {
  readonly mass: number;
  readonly position: Vec3Like;
  readonly velocity: Vec3Like;
  applyForce(force: Vec3): void;
}
