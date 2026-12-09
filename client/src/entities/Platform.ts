import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import type { Disposable } from '../core/Disposable';
import type { PlatformDef } from '@shared/levels/LevelDef';
import { yawOf } from '@shared/levels/footprint';
import type { LevelBuild } from './LevelRoot';

export interface PlatformMaterials {
  readonly plateTop: THREE.Material;
  readonly plateSide: THREE.Material;
}

export interface PlatformConfig {
  readonly plateThickness: number;
}

/**
 * A rectangular plate (top at its `y`, optionally rotated).
 * Visual: one extruded mesh (one draw call). Collision: one box.
 */
export class Platform implements Disposable {
  private readonly mesh: THREE.Mesh;

  constructor(build: LevelBuild, materials: PlatformMaterials, def: PlatformDef, cfg: PlatformConfig) {
    const t = cfg.plateThickness;
    const y = def.y ?? 0;
    const yaw = yawOf(def.rotation);

    this.mesh = new THREE.Mesh(Platform.slabGeometry(def.w, def.d, t), [materials.plateTop, materials.plateSide]);
    this.mesh.position.set(def.x, y, def.z);
    this.mesh.rotation.y = yaw;
    this.mesh.receiveShadow = true;
    build.visuals.add(this.mesh);

    const orientation = new CANNON.Quaternion().setFromAxisAngle(new CANNON.Vec3(0, 1, 0), yaw);
    build.addCollision([
      {
        shape: new CANNON.Box(new CANNON.Vec3(def.w / 2, t / 2, def.d / 2)),
        offset: new CANNON.Vec3(def.x, y - t / 2, def.z), // top face at y
        orientation,
      },
    ]);
  }

  /** Extruded w × d rectangle centered on the origin, top face at y = 0. */
  private static slabGeometry(w: number, d: number, t: number): THREE.BufferGeometry {
    // Shape is drawn in XY and rotated onto the ground: shape Y = world -Z
    const shape = new THREE.Shape()
      .moveTo(-w / 2, -d / 2)
      .lineTo(w / 2, -d / 2)
      .lineTo(w / 2, d / 2)
      .lineTo(-w / 2, d / 2)
      .closePath();
    const geometry = new THREE.ExtrudeGeometry(shape, { depth: t, bevelEnabled: false });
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
