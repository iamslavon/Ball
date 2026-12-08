import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import type { Disposable } from '../core/Disposable';
import type { WallDef } from '@shared/levels/LevelDef';
import { yawOf } from '@shared/levels/footprint';
import type { LevelBuild } from './LevelRoot';

export interface WallMaterials {
  readonly wall: THREE.Material;
}

export interface WallConfig {
  /** Default height above the surface it stands on. */
  readonly height: number;
  /** Default thickness. */
  readonly thickness: number;
}

/** A straight wall: one box, visual and collision alike. */
export class Wall implements Disposable {
  private readonly mesh: THREE.Mesh;

  constructor(build: LevelBuild, materials: WallMaterials, def: WallDef, cfg: WallConfig) {
    const h = def.height ?? cfg.height;
    const t = def.thickness ?? cfg.thickness;
    const y = (def.y ?? 0) + h / 2;
    const yaw = yawOf(def.rotation);

    this.mesh = new THREE.Mesh(new THREE.BoxGeometry(def.length, h, t), materials.wall);
    this.mesh.position.set(def.x, y, def.z);
    this.mesh.rotation.y = yaw;
    this.mesh.receiveShadow = true;
    build.visuals.add(this.mesh);

    build.addCollision([
      {
        shape: new CANNON.Box(new CANNON.Vec3(def.length / 2, h / 2, t / 2)),
        offset: new CANNON.Vec3(def.x, y, def.z),
        orientation: new CANNON.Quaternion().setFromAxisAngle(new CANNON.Vec3(0, 1, 0), yaw),
      },
    ]);
  }

  /** Collision shapes go away with the level's body. */
  dispose(): void {
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
  }
}
