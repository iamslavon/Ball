import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import type { Disposable } from '../core/Disposable';
import type { FrameUpdatable } from '../core/GameLoop';
import type { CollisionPart } from '../physics/PhysicsWorld';
import type { WorldContext } from './WorldContext';

/** What level pieces build into: a visual parent and one shared collision body. */
export interface LevelBuild {
  readonly visuals: THREE.Object3D;
  addCollision(parts: readonly CollisionPart[]): void;
}

/**
 * Everything that makes up a level, as one rigid whole: a Group for visuals and
 * a single compound body for collision. Static by default; kinematic when
 * something (waves, rails, …) is going to move it.
 */
export class LevelRoot implements LevelBuild, FrameUpdatable, Disposable {
  readonly visuals = new THREE.Group();
  readonly body: CANNON.Body;

  constructor(
    private readonly ctx: WorldContext,
    movable: boolean,
  ) {
    this.body = new CANNON.Body({
      mass: 0,
      type: movable ? CANNON.Body.KINEMATIC : CANNON.Body.STATIC,
      material: ctx.physics.staticMaterial,
    });
    ctx.physics.add(this.body);
    ctx.scene.add(this.visuals);
  }

  addCollision(parts: readonly CollisionPart[]): void {
    for (const p of parts) this.body.addShape(p.shape, p.offset, p.orientation);
  }

  frameUpdate(): void {
    const { position: p, quaternion: q } = this.body;
    this.visuals.position.set(p.x, p.y, p.z);
    this.visuals.quaternion.set(q.x, q.y, q.z, q.w);
  }

  /** Children free their own geometry; this removes the containers. */
  dispose(): void {
    this.visuals.removeFromParent();
    this.ctx.physics.remove(this.body);
  }
}
