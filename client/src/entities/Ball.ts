import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import type { Disposable } from '../core/Disposable';
import type { FrameUpdatable } from '../core/GameLoop';
import type { WorldContext } from './WorldContext';

export interface BallConfig {
  readonly radius: number;
  readonly mass: number;
  readonly linearDamping: number;
  readonly angularDamping: number;
}

/** Physics body + mesh of the player ball. Mesh follows the body every frame. */
export class Ball implements FrameUpdatable, Disposable {
  readonly body: CANNON.Body;
  readonly radius: number;
  private readonly mesh: THREE.Mesh;

  constructor(
    private readonly ctx: WorldContext,
    /** The ball's own material (nothing else uses it), so its opacity can change. */
    private readonly material: THREE.Material,
    cfg: BallConfig,
  ) {
    this.radius = cfg.radius;

    this.mesh = new THREE.Mesh(new THREE.SphereGeometry(cfg.radius, 32, 16), material);
    this.mesh.castShadow = true;
    ctx.scene.add(this.mesh);

    this.body = new CANNON.Body({
      mass: cfg.mass,
      shape: new CANNON.Sphere(cfg.radius),
      material: ctx.physics.dynamicMaterial,
      linearDamping: cfg.linearDamping,
      angularDamping: cfg.angularDamping,
    });
    ctx.physics.add(this.body);
  }

  /** Puts the ball at rest on a surface point. */
  placeAt(x: number, surfaceY: number, z: number): void {
    const b = this.body;
    b.position.set(x, surfaceY + this.radius + 0.05, z);
    b.velocity.setZero();
    b.angularVelocity.setZero();
    b.force.setZero();
    b.torque.setZero();
    b.quaternion.set(0, 0, 0, 1);
  }

  /** 1 = solid; below 1 the ball is see-through (e.g. right after a respawn). */
  setOpacity(opacity: number): void {
    const transparent = opacity < 1;
    if (this.material.transparent !== transparent) {
      this.material.transparent = transparent;
      this.material.depthWrite = !transparent;
      this.material.needsUpdate = true; // switches the shader program; happens only at the start and end of a fade
    }
    this.material.opacity = opacity;
  }

  get horizontalSpeed(): number {
    return Math.hypot(this.body.velocity.x, this.body.velocity.z);
  }

  frameUpdate(): void {
    const { position: p, quaternion: q } = this.body;
    this.mesh.position.set(p.x, p.y, p.z);
    this.mesh.quaternion.set(q.x, q.y, q.z, q.w);
  }

  dispose(): void {
    this.ctx.scene.remove(this.mesh);
    this.mesh.geometry.dispose();
    this.ctx.physics.remove(this.body);
  }
}
