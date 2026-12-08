import * as CANNON from 'cannon-es';
import type { FixedUpdatable } from '../core/GameLoop';

/** A shape placed (and optionally rotated) relative to its body. */
export interface CollisionPart {
  readonly shape: CANNON.Shape;
  readonly offset?: CANNON.Vec3;
  readonly orientation?: CANNON.Quaternion;
}

export interface PhysicsConfig {
  readonly gravity: number;
  readonly friction: number;
  readonly restitution: number;
}

/** Owns the physics world and the shared contact materials. */
export class PhysicsWorld implements FixedUpdatable {
  readonly world: CANNON.World;
  readonly staticMaterial = new CANNON.Material('static');
  readonly dynamicMaterial = new CANNON.Material('dynamic');

  constructor(cfg: PhysicsConfig) {
    this.world = new CANNON.World({ gravity: new CANNON.Vec3(0, cfg.gravity, 0) });
    this.world.addContactMaterial(
      new CANNON.ContactMaterial(this.staticMaterial, this.dynamicMaterial, {
        friction: cfg.friction,
        restitution: cfg.restitution,
      }),
    );
  }

  add(body: CANNON.Body): void {
    this.world.addBody(body);
  }

  remove(body: CANNON.Body): void {
    this.world.removeBody(body);
  }

  /** True if the body had any contact during the last step. */
  isTouching(body: CANNON.Body): boolean {
    for (const c of this.world.contacts) if (c.bi === body || c.bj === body) return true;
    return false;
  }

  fixedUpdate(dt: number): void {
    this.world.step(dt);
  }
}
