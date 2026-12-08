import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import type { Disposable } from '../core/Disposable';
import { BLOCK_SIDES, type BlockDef, type BlockSide } from '@shared/levels/LevelDef';
import { rampRun, sideNormal, yawOf } from '@shared/levels/footprint';
import type { CollisionPart } from '../physics/PhysicsWorld';
import type { LevelBuild } from './LevelRoot';
import type { PlatformMaterials } from './Platform';

export interface BlockMaterials extends PlatformMaterials {
  readonly rampTop: THREE.Material;
}

export interface BlockConfig {
  /** How far the block and its ramps reach below the surface they stand on (so they look solid over water). */
  readonly skirt: number;
  /** Default ramp run per metre of block height (4 → about 14°). */
  readonly rampRunPerHeight: number;
  /** Default width of a `narrow` ramp. */
  readonly narrowWidth: number;
  /** Thickness of a ramp's collision slab under its slope. */
  readonly rampThickness: number;
}

/** Rotation about y that turns +x into each side's outward direction. */
const SIDE_YAW: Readonly<Record<BlockSide, number>> = {
  east: 0,
  north: Math.PI / 2,
  west: Math.PI,
  south: -Math.PI / 2,
};

/**
 * A raised block with a flat top and an optional ramp on each side.
 * Visual: a box plus one wedge per ramp. Collision: a box plus one tilted thin box per ramp
 * (primitive shapes only), whose top face is exactly the slope.
 */
export class Block implements Disposable {
  private readonly group = new THREE.Group();
  private readonly geometries: THREE.BufferGeometry[] = [];

  constructor(build: LevelBuild, materials: BlockMaterials, def: BlockDef, cfg: BlockConfig) {
    const H = def.height;
    const s = cfg.skirt;
    this.group.position.set(def.x, def.y ?? 0, def.z);
    this.group.rotation.y = yawOf(def.rotation);
    this.group.updateMatrixWorld(); // level-local: the group isn't attached yet

    const parts: CollisionPart[] = [];
    const body = new THREE.BoxGeometry(def.w, H + s, def.d).translate(0, (H - s) / 2, 0);
    this.geometries.push(body);
    const box = new THREE.Mesh(body, [materials.plateSide, materials.plateSide, materials.plateTop, materials.plateSide, materials.plateSide, materials.plateSide]);
    box.receiveShadow = true;
    this.group.add(box);
    parts.push(this.part(this.group, new CANNON.Box(new CANNON.Vec3(def.w / 2, H / 2, def.d / 2)), new THREE.Vector3(0, H / 2, 0)));

    for (const side of BLOCK_SIDES) {
      const ramp = def.sides?.[side];
      const L = rampRun(def, side, cfg.rampRunPerHeight);
      if (!ramp || L <= 0 || H <= 0) continue;
      const n = sideNormal(side);
      const full = n.x !== 0 ? def.d : def.w;
      const W = ramp.kind === 'narrow' ? Math.min(ramp.width ?? cfg.narrowWidth, full) : full;

      // Side frame: origin on the block face at the base, +x pointing outward
      const frame = new THREE.Group();
      frame.position.set((n.x * def.w) / 2, 0, (n.z * def.d) / 2);
      frame.rotation.y = SIDE_YAW[side];
      this.group.add(frame);
      frame.updateMatrixWorld();

      const wedge = Block.wedgeGeometry(L, H, W, s);
      this.geometries.push(wedge);
      const mesh = new THREE.Mesh(wedge, [materials.plateSide, materials.rampTop]);
      mesh.receiveShadow = true;
      frame.add(mesh);

      const a = Math.atan2(H, L);
      const len = Math.hypot(L, H);
      const t = cfg.rampThickness;
      const center = new THREE.Vector3(L / 2 - (Math.sin(a) * t) / 2, H / 2 - (Math.cos(a) * t) / 2, 0);
      parts.push(this.part(frame, new CANNON.Box(new CANNON.Vec3(len / 2, t / 2, W / 2)), center, -a));
    }
    build.visuals.add(this.group);
    build.addCollision(parts);
  }

  /** A shape placed in `frame` (at `at`, tilted by `tilt` about z), expressed in the level's frame. */
  private part(frame: THREE.Object3D, shape: CANNON.Shape, at: THREE.Vector3, tilt = 0): CollisionPart {
    const m = new THREE.Matrix4().compose(at, new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), tilt), new THREE.Vector3(1, 1, 1));
    m.premultiply(frame.matrixWorld);
    const p = new THREE.Vector3();
    const q = new THREE.Quaternion();
    m.decompose(p, q, new THREE.Vector3());
    return { shape, offset: new CANNON.Vec3(p.x, p.y, p.z), orientation: new CANNON.Quaternion(q.x, q.y, q.z, q.w) };
  }

  /**
   * Wedge whose high edge (height H) is at x = 0 and which slopes down to the surface at x = L; z spans ±W/2.
   * It reaches `skirt` below the surface and starts slightly inside the block, so no faces coincide.
   */
  private static wedgeGeometry(L: number, H: number, W: number, skirt: number): THREE.BufferGeometry {
    const e = 0.01;
    const shape = new THREE.Shape().moveTo(-e, -skirt).lineTo(L, -skirt).lineTo(L, 0).lineTo(0, H).lineTo(-e, H).closePath();
    return new THREE.ExtrudeGeometry(shape, { depth: W, bevelEnabled: false }).translate(0, 0, -W / 2);
  }

  /** Collision shapes go away with the level's body. */
  dispose(): void {
    this.group.removeFromParent();
    for (const g of this.geometries) g.dispose();
  }
}
