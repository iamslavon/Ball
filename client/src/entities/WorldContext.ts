import type { Object3D } from 'three';
import type { PhysicsWorld } from '../physics/PhysicsWorld';

/** Where entities put their visuals and bodies. */
export interface WorldContext {
  readonly scene: Object3D;
  readonly physics: PhysicsWorld;
}
