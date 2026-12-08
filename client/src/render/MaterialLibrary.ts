import * as THREE from 'three';
import type { Disposable } from '../core/Disposable';
import { createCheckerTexture } from './createCheckerTexture';

/** Single source of shared materials. Objects reference these, never create their own. */
export class MaterialLibrary implements Disposable {
  readonly plateTop = new THREE.MeshLambertMaterial({ color: 0xe9dfc8 });
  readonly plateSide = new THREE.MeshLambertMaterial({ color: 0xb9a882 });
  /** Ramp slopes: darker than flat tops, so slopes stand out (lighting alone barely shows a gentle slope). */
  readonly rampTop = new THREE.MeshLambertMaterial({ color: 0xcdbb94 });
  readonly wall = new THREE.MeshLambertMaterial({ color: 0x8a7a5c });
  readonly cupWall = new THREE.MeshLambertMaterial({ color: 0x2b3a4c, side: THREE.BackSide });
  readonly cupFloor = new THREE.MeshLambertMaterial({ color: 0x1a2330 });
  readonly depthMask = new THREE.MeshBasicMaterial({ colorWrite: false });
  readonly gateFrame = new THREE.MeshLambertMaterial({ color: 0x3b6ea5 });
  readonly gateStart = new THREE.MeshLambertMaterial({
    map: createCheckerTexture({ cols: 4, rows: 4, colorA: '#1d2230', colorB: '#f4f4f4', width: 64, height: 64 }),
  });
  /** Next-gate marker: unlit, see-through, visible from both sides. */
  readonly gateMarker = new THREE.MeshBasicMaterial({
    color: 0x2ee66b,
    transparent: true,
    opacity: 0.9,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  readonly ball = new THREE.MeshLambertMaterial({
    map: createCheckerTexture({ cols: 8, rows: 4, colorA: '#ff6b3d', colorB: '#ffe2c9' }),
  });

  dispose(): void {
    this.ball.map?.dispose();
    this.gateStart.map?.dispose();
    for (const m of [
      this.plateTop,
      this.plateSide,
      this.rampTop,
      this.wall,
      this.cupWall,
      this.cupFloor,
      this.depthMask,
      this.gateFrame,
      this.gateStart,
      this.gateMarker,
      this.ball,
    ])
      m.dispose();
  }
}
