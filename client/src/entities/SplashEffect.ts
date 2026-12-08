import * as THREE from 'three';
import type { Disposable } from '../core/Disposable';
import type { FrameUpdatable } from '../core/GameLoop';

export interface SplashConfig {
  readonly droplets: number; // pool size; one splash uses all of them
  readonly lifeMs: number;
  readonly size: number; // m, largest droplet radius
  readonly spread: number; // 0..1, sideways share of the launch speed
  readonly launch: number; // launch speed as a fraction of impact speed
  readonly maxLaunch: number; // m/s cap
  readonly gravityScale: number; // × the gravity passed in
}

/**
 * Droplets thrown up by something hitting water: small lit spheres in one
 * draw call (InstancedMesh), simple ballistics on the CPU, shrinking as they
 * fly, hidden when idle. Replaying restarts it.
 */
export class SplashEffect implements FrameUpdatable, Disposable {
  private readonly mesh: THREE.InstancedMesh<THREE.IcosahedronGeometry, THREE.MeshLambertMaterial>;
  private readonly pos: Float32Array;
  private readonly vel: Float32Array;
  private readonly radius: Float32Array;
  private readonly m = new THREE.Matrix4();
  private age = -1; // s; < 0 → idle
  private floorY = 0;

  constructor(
    private readonly scene: THREE.Object3D,
    private readonly cfg: SplashConfig,
    private readonly gravity: number, // m/s², negative = down
    color = 0xe4f3f8,
  ) {
    const n = cfg.droplets;
    this.pos = new Float32Array(n * 3);
    this.vel = new Float32Array(n * 3);
    this.radius = new Float32Array(n);
    this.mesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshLambertMaterial({ color }), n);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
    scene.add(this.mesh);
  }

  /** (x, y, z) = entry point on the water surface; speed = impact speed in m/s. */
  play(x: number, y: number, z: number, speed: number): void {
    const c = this.cfg;
    const v0 = Math.min(speed * c.launch, c.maxLaunch);
    for (let i = 0; i < c.droplets; i++) {
      const a = Math.random() * Math.PI * 2;
      const side = v0 * c.spread * (0.3 + 0.7 * Math.random());
      const up = v0 * (0.4 + 0.6 * Math.random());
      const r = 0.25 + 0.3 * Math.random(); // start on a ring around the entry point
      this.pos.set([x + Math.cos(a) * r, y, z + Math.sin(a) * r], i * 3);
      this.vel.set([Math.cos(a) * side, up, Math.sin(a) * side], i * 3);
      this.radius[i] = c.size * (0.35 + 0.65 * Math.random() ** 2); // mostly small, a few big
    }
    this.floorY = y - 0.25;
    this.age = 0;
    this.mesh.visible = true;
  }

  frameUpdate(dt: number): void {
    if (this.age < 0) return;
    this.age += dt;
    const t = this.age / (this.cfg.lifeMs / 1000);
    if (t >= 1) {
      this.age = -1;
      this.mesh.visible = false;
      return;
    }
    const p = this.pos;
    const v = this.vel;
    const shrink = 1 - t * t;
    for (let i = 0; i < this.radius.length; i++) {
      const j = i * 3;
      let s = this.radius[i] * shrink;
      if (p[j + 1] < this.floorY) s = 0; // back in the water
      else {
        v[j + 1] += this.gravity * this.cfg.gravityScale * dt;
        p[j] += v[j] * dt;
        p[j + 1] += v[j + 1] * dt;
        p[j + 2] += v[j + 2] * dt;
      }
      this.m.makeScale(s, s, s).setPosition(p[j], p[j + 1], p[j + 2]);
      this.mesh.setMatrixAt(i, this.m);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  dispose(): void {
    this.scene.remove(this.mesh);
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}
