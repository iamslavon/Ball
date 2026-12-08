import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import type { Disposable } from '../core/Disposable';
import type { HoleDef, PlatformDef } from '@shared/levels/LevelDef';
import { yawOf } from '@shared/levels/footprint';
import type { CollisionPart } from '../physics/PhysicsWorld';
import { trimeshFromGeometry } from '../physics/trimeshFromGeometry';
import type { LevelBuild } from './LevelRoot';

export interface PlatformMaterials {
  readonly plateTop: THREE.Material;
  readonly plateSide: THREE.Material;
}

export interface PlatformConfig {
  readonly plateThickness: number;
  /** Size of the precise-collision square around a hole, beyond the hole radius. */
  readonly rimMargin: number;
}

/** Local rectangle on the ground plane: x0..x1, z0..z1. */
interface Rect {
  readonly x0: number;
  readonly x1: number;
  readonly z0: number;
  readonly z1: number;
}

/** Hole in platform-local coordinates. */
interface LocalHole {
  readonly x: number;
  readonly z: number;
  readonly radius: number;
}

/**
 * A rectangular plate (top at its `y`, optionally rotated), optionally with a hole cut out.
 *
 * Visual: one extruded mesh (one draw call).
 * Collision: flat boxes everywhere; a triangle mesh only in a small square
 * around the hole. A plate-sized triangle mesh makes a resting ball drift
 * (cannon-es sphere-vs-trimesh contacts on internal edges), boxes don't.
 */
export class Platform implements Disposable {
  private readonly mesh: THREE.Mesh;

  constructor(
    build: LevelBuild,
    materials: PlatformMaterials,
    def: PlatformDef,
    cfg: PlatformConfig,
    hole: HoleDef | null,
  ) {
    const t = cfg.plateThickness;
    const bounds: Rect = { x0: -def.w / 2, x1: def.w / 2, z0: -def.d / 2, z1: def.d / 2 };
    const y = def.y ?? 0;
    const yaw = yawOf(def.rotation);
    const local: LocalHole | null =
      hole && Platform.canHold(def, hole.x, hole.z) ? { x: hole.x - def.x, z: hole.z - def.z, radius: hole.radius } : null;

    this.mesh = new THREE.Mesh(Platform.slabGeometry(bounds, t, local), [materials.plateTop, materials.plateSide]);
    this.mesh.position.set(def.x, y, def.z);
    this.mesh.rotation.y = yaw;
    this.mesh.receiveShadow = true;
    build.visuals.add(this.mesh);

    const at = new CANNON.Vec3(def.x, y, def.z);
    const orientation = new CANNON.Quaternion().setFromAxisAngle(new CANNON.Vec3(0, 1, 0), yaw);
    build.addCollision(
      Platform.collisionParts(bounds, t, local, cfg.rimMargin).map((p) => ({
        shape: p.shape,
        offset: p.offset ? orientation.vmult(p.offset).vadd(at) : at,
        orientation,
      })),
    );
  }

  /** Holes are cut only into flat, unrotated plates at y = 0. */
  static canHold(def: PlatformDef, x: number, z: number): boolean {
    return !def.rotation && !def.y && Math.abs(x - def.x) < def.w / 2 && Math.abs(z - def.z) < def.d / 2;
  }

  private static collisionParts(b: Rect, t: number, hole: LocalHole | null, margin: number): CollisionPart[] {
    if (!hole) return Platform.boxes([b], t);

    const e = hole.radius + margin;
    const tile: Rect = {
      x0: Math.max(b.x0, hole.x - e),
      x1: Math.min(b.x1, hole.x + e),
      z0: Math.max(b.z0, hole.z - e),
      z1: Math.min(b.z1, hole.z + e),
    };
    // Only the flat top of the tile: the hole's vertical wall is the cup's box ring (see Hole)
    const tileGeometry = Platform.topSurface(tile, hole);
    const parts: CollisionPart[] = [{ shape: trimeshFromGeometry(tileGeometry) }];
    tileGeometry.dispose(); // only needed to build the collision shape

    // Four boxes around the tile: left & right full depth, front & back between them
    return parts.concat(
      Platform.boxes(
        [
          { x0: b.x0, x1: tile.x0, z0: b.z0, z1: b.z1 },
          { x0: tile.x1, x1: b.x1, z0: b.z0, z1: b.z1 },
          { x0: tile.x0, x1: tile.x1, z0: b.z0, z1: tile.z0 },
          { x0: tile.x0, x1: tile.x1, z0: tile.z1, z1: b.z1 },
        ],
        t,
      ),
    );
  }

  /** Boxes with the top at y = 0; empty rectangles are skipped. */
  private static boxes(rects: readonly Rect[], t: number): CollisionPart[] {
    return rects
      .filter((r) => r.x1 - r.x0 > 1e-6 && r.z1 - r.z0 > 1e-6)
      .map((r) => ({
        shape: new CANNON.Box(new CANNON.Vec3((r.x1 - r.x0) / 2, t / 2, (r.z1 - r.z0) / 2)),
        offset: new CANNON.Vec3((r.x0 + r.x1) / 2, -t / 2, (r.z0 + r.z1) / 2),
      }));
  }

  /** Flat rectangle at y = 0 with a round hole (no thickness). */
  private static topSurface(r: Rect, hole: LocalHole): THREE.BufferGeometry {
    const shape = new THREE.Shape().moveTo(r.x0, -r.z1).lineTo(r.x1, -r.z1).lineTo(r.x1, -r.z0).lineTo(r.x0, -r.z0).closePath();
    shape.holes.push(new THREE.Path().absarc(hole.x, -hole.z, hole.radius, 0, Math.PI * 2, true));
    return new THREE.ShapeGeometry(shape, 48).rotateX(-Math.PI / 2);
  }

  /** Extruded rectangle (optionally with a round hole), top face at y = 0. */
  private static slabGeometry(r: Rect, t: number, hole: LocalHole | null): THREE.BufferGeometry {
    // Shape is drawn in XY and rotated onto the ground: shape Y = world -Z
    const shape = new THREE.Shape()
      .moveTo(r.x0, -r.z1)
      .lineTo(r.x1, -r.z1)
      .lineTo(r.x1, -r.z0)
      .lineTo(r.x0, -r.z0)
      .closePath();
    if (hole) shape.holes.push(new THREE.Path().absarc(hole.x, -hole.z, hole.radius, 0, Math.PI * 2, true));

    const geometry = new THREE.ExtrudeGeometry(shape, { depth: t, bevelEnabled: false, curveSegments: 48 });
    geometry.rotateX(-Math.PI / 2); // extrusion goes up
    geometry.translate(0, -t, 0);
    return geometry;
  }

  /** Collision shapes go away with the level's body. */
  dispose(): void {
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
  }
}
