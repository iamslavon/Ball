import * as THREE from 'three';
import type { Disposable } from '../core/Disposable';
import { createCheckerTexture } from './createCheckerTexture';

/** Single source of shared materials. Objects reference these, never create their own. */
export class MaterialLibrary implements Disposable {
  readonly plateTop = new THREE.MeshLambertMaterial({ color: 0xe9dfc8 });
  readonly plateSide = new THREE.MeshLambertMaterial({ color: 0xb9a882 });
  readonly cupWall = new THREE.MeshLambertMaterial({ color: 0x2b3a4c, side: THREE.BackSide });
  readonly cupFloor = new THREE.MeshLambertMaterial({ color: 0x1a2330 });
  readonly depthMask = new THREE.MeshBasicMaterial({ colorWrite: false });
  readonly ball = new THREE.MeshLambertMaterial({
    map: createCheckerTexture({ cols: 8, rows: 4, colorA: '#ff6b3d', colorB: '#ffe2c9' }),
  });

  dispose(): void {
    this.ball.map?.dispose();
    for (const m of [this.plateTop, this.plateSide, this.cupWall, this.cupFloor, this.depthMask, this.ball]) m.dispose();
  }
}
