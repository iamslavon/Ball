import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import type { Disposable } from '../core/Disposable';
import type { FixedUpdatable } from '../core/GameLoop';
import type { HoleDef } from '@shared/levels/LevelDef';
import type { ReferenceFrame } from '../physics/ReferenceFrame';
import type { RigidBodyLike, Vec3Like } from '../physics/RigidBodyLike';
import type { CollisionPart } from '../physics/PhysicsWorld';
import type { LevelBuild } from './LevelRoot';

export interface HoleConfig {
  readonly cupDepth: number;
  readonly pullDown: number;
  readonly pullIn: number;
  readonly wallSegments: number; // boxes in the collision ring of the cup wall
}

export interface CupMaterials {
  readonly cupWall: THREE.Material;
  readonly cupFloor: THREE.Material;
  /** Depth-only: keeps the water surface from showing inside the cup. */
  readonly depthMask: THREE.Material;
}

/**
 * The cup under a hole (walls + floor, visual and physical) and the "funnel"
 * force that helps a body over the hole drop in instead of skipping across.
 * Works in the level's local frame, so it keeps working when the level moves.
 * The opening in the plate itself is cut by `Platform`.
 */
export class Hole implements FixedUpdatable, Disposable {
  private readonly meshes: THREE.Mesh[];
  private readonly world = new CANNON.Vec3();
  private readonly local = new CANNON.Vec3();
  private readonly inward = new CANNON.Vec3();
  private readonly pull = new CANNON.Vec3();

  constructor(
    build: LevelBuild,
    materials: CupMaterials,
    readonly def: HoleDef,
    private readonly cfg: HoleConfig,
    private readonly target: RigidBodyLike,
    private readonly targetRadius: number,
    private readonly frame: ReferenceFrame,
  ) {
    const { x, z, radius: r } = def;
    const D = cfg.cupDepth;

    const wallGeometry = new THREE.CylinderGeometry(r, r, D, 48, 1, true).translate(0, -D / 2, 0);
    const walls = new THREE.Mesh(wallGeometry, materials.cupWall);
    walls.position.set(x, 0, z);

    const floor = new THREE.Mesh(new THREE.CircleGeometry(r, 48), materials.cupFloor);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(x, -D + 0.001, z);

    const mask = new THREE.Mesh(new THREE.CircleGeometry(r, 48), materials.depthMask);
    mask.rotation.x = -Math.PI / 2;
    mask.position.set(x, -0.02, z);
    mask.renderOrder = 1; // after the cup and ball, before the water

    this.meshes = [walls, floor, mask];
    build.visuals.add(walls, floor, mask);

    build.addCollision([
      ...Hole.wallRing(x, z, r, D, cfg.wallSegments),
      { shape: new CANNON.Box(new CANNON.Vec3(r, 0.1, r)), offset: new CANNON.Vec3(x, -D - 0.1, z) },
    ]);
  }

  /**
   * Cup wall collision: a ring of thin boxes from the plate top (y = 0) down to
   * the floor. Boxes, not a triangle mesh: cannon-es sphere-vs-trimesh contacts
   * can launch a ball wedged in a tight cup at several m/s.
   */
  private static wallRing(x: number, z: number, r: number, depth: number, segments: number): CollisionPart[] {
    const thickness = 0.2;
    const center = r + thickness / 2;
    const halfLength = (Math.PI * center) / segments * 1.1; // slight overlap so no gaps
    const shape = new CANNON.Box(new CANNON.Vec3(thickness / 2, depth / 2, halfLength)); // shared by all segments
    return Array.from({ length: segments }, (_, i) => {
      const a = (i / segments) * Math.PI * 2;
      const orientation = new CANNON.Quaternion().setFromAxisAngle(new CANNON.Vec3(0, 1, 0), -a); // local x → radial
      return { shape, offset: new CANNON.Vec3(x + Math.cos(a) * center, -depth / 2, z + Math.sin(a) * center), orientation };
    });
  }

  /** True when a body's center is inside the hole and below the plate surface. */
  hasCaptured(p: Vec3Like): boolean {
    const l = this.toLocal(p);
    return this.isOver(l) && l.y < -this.targetRadius * 0.5;
  }

  /** True when a body's center is in the hole's dry shaft (above the cup floor, up to just over the plate). */
  shelters(p: Vec3Like): boolean {
    const l = this.toLocal(p);
    return this.isOver(l) && l.y < this.targetRadius && l.y > -this.cfg.cupDepth - this.targetRadius;
  }

  fixedUpdate(_dt: number): void {
    const t = this.target;
    const l = this.toLocal(t.position);
    const restingY = -this.cfg.cupDepth + this.targetRadius + 0.05;
    if (!this.isOver(l) || l.y < restingY) return;

    const dx = this.def.x - l.x;
    const dz = this.def.z - l.z;
    const dist = Math.hypot(dx, dz);
    const k = dist > 1e-4 ? (this.cfg.pullIn * t.mass) / dist : 0;
    this.inward.set(dx * k, 0, dz * k);
    this.frame.vectorToWorldFrame(this.inward, this.pull);
    this.pull.y -= this.cfg.pullDown * t.mass;
    t.applyForce(this.pull);
  }

  private toLocal(p: Vec3Like): CANNON.Vec3 {
    this.world.set(p.x, p.y, p.z);
    return this.frame.pointToLocalFrame(this.world, this.local);
  }

  private isOver(l: Vec3Like): boolean {
    return Math.hypot(l.x - this.def.x, l.z - this.def.z) < this.def.radius;
  }

  /** Collision shapes go away with the level's body. */
  dispose(): void {
    for (const m of this.meshes) {
      m.removeFromParent();
      m.geometry.dispose();
    }
  }
}
