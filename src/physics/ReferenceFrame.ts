import type { Vec3 } from 'cannon-es';

/** A moving coordinate frame (e.g. a floating level). `CANNON.Body` satisfies it. */
export interface ReferenceFrame {
  pointToLocalFrame(worldPoint: Vec3, result?: Vec3): Vec3;
  pointToWorldFrame(localPoint: Vec3, result?: Vec3): Vec3;
  vectorToWorldFrame(localVector: Vec3, result?: Vec3): Vec3;
}
