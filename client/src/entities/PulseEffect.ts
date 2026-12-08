import * as THREE from 'three';
import type { Disposable } from '../core/Disposable';
import type { FrameUpdatable } from '../core/GameLoop';

export interface PulseConfig {
  readonly pulseDurationMs: number;
  readonly pulseGrowth: number;
}

/** Ring that expands and fades on a surface. One instance, replayed anywhere (moves with its parent). Hidden when idle. */
export class PulseEffect implements FrameUpdatable, Disposable {
  private readonly mesh: THREE.Mesh<THREE.RingGeometry, THREE.MeshBasicMaterial>;
  private progress = -1; // < 0 → idle
  private baseScale = 1;

  constructor(
    private readonly cfg: PulseConfig,
    color = 0xffe2c9,
  ) {
    this.mesh = new THREE.Mesh(
      new THREE.RingGeometry(0.9, 1, 64),
      new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false }),
    );
    this.mesh.rotation.x = -Math.PI / 2;
    this.mesh.visible = false;
  }

  /** Plays on a surface at (x, y, z) of `parent` (parent-local coordinates). */
  play(parent: THREE.Object3D, x: number, y: number, z: number, radius: number): void {
    if (this.mesh.parent !== parent) parent.add(this.mesh);
    this.mesh.position.set(x, y + 0.01, z);
    this.baseScale = radius;
    this.progress = 0;
    this.mesh.visible = true;
  }

  stop(): void {
    this.progress = -1;
    this.mesh.visible = false;
  }

  frameUpdate(dt: number): void {
    if (this.progress < 0) return;
    this.progress += (dt * 1000) / this.cfg.pulseDurationMs;
    if (this.progress >= 1) return this.stop();

    const s = this.baseScale * (1 + this.progress * this.cfg.pulseGrowth);
    this.mesh.scale.set(s, s, 1);
    this.mesh.material.opacity = 0.8 * (1 - this.progress);
  }

  dispose(): void {
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}
