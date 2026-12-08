import * as CANNON from 'cannon-es';
import type { FixedUpdatable } from '../core/GameLoop';
import type { Vec3Like } from './RigidBodyLike';
import type { WaveSampler } from './WaveField';

export interface FloatConfig {
  readonly heaveFrequency: number; // rad/s — how quickly it follows the water up/down
  readonly tiltFrequency: number; // rad/s — how quickly it follows the water slope
  readonly damping: number; // 0..1 — 1 = no overshoot
  readonly tiltScale: number; // 0 = stays level, 1 = follows the averaged water slope
  readonly loadTilt: number; // rad per (kg·m) — how much a weight off-center tips it
  readonly loadHeave: number; // m per kg — how much a weight pushes it down
  readonly samples: number; // water samples per side over the footprint (≥ 2)
}

/** A weight resting on the floating thing (e.g. the ball). */
export interface PointLoad {
  readonly active: boolean;
  readonly position: Vec3Like;
  readonly weight: number; // kg
}

export interface Footprint {
  readonly minX: number;
  readonly maxX: number;
  readonly minZ: number;
  readonly maxZ: number;
}

/**
 * Makes a kinematic body float: heave, pitch and roll follow the water plane
 * under its footprint (least-squares fit of wave samples) through a
 * spring–damper (inertia), tipped by any loads on top. Drives the body through
 * velocities, so things resting on it are carried correctly by friction.
 */
export class FloatingMotion implements FixedUpdatable {
  private heave = 0;
  private heaveV = 0;
  private roll = 0; // about Z: +x side up
  private rollV = 0;
  private pitch = 0; // about X: −z side up
  private pitchV = 0;
  private tHeave = 0;
  private tRoll = 0;
  private tPitch = 0;

  private readonly cx: number;
  private readonly cz: number;
  private readonly offsets: { readonly x: number; readonly z: number }[] = [];
  private readonly sumXX: number;
  private readonly sumZZ: number;
  private readonly target = new CANNON.Quaternion();
  private readonly inverse = new CANNON.Quaternion();
  private readonly delta = new CANNON.Quaternion();

  constructor(
    private readonly body: CANNON.Body,
    private readonly water: WaveSampler,
    footprint: Footprint,
    private readonly cfg: FloatConfig,
    private readonly loads: readonly PointLoad[],
  ) {
    this.cx = (footprint.minX + footprint.maxX) / 2;
    this.cz = (footprint.minZ + footprint.maxZ) / 2;
    const n = Math.max(2, cfg.samples);
    const hw = (footprint.maxX - footprint.minX) / 2;
    const hd = (footprint.maxZ - footprint.minZ) / 2;
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        this.offsets.push({ x: -hw + (2 * hw * i) / (n - 1), z: -hd + (2 * hd * j) / (n - 1) });
      }
    }
    // Symmetric grid → slopes along x and z can be fitted independently
    this.sumXX = this.offsets.reduce((s, o) => s + o.x * o.x, 0);
    this.sumZZ = this.offsets.reduce((s, o) => s + o.z * o.z, 0);

    // Start already settled on the water (no jolt when a level loads)
    this.computeTarget();
    this.heave = this.tHeave;
    this.roll = this.tRoll;
    this.pitch = this.tPitch;
    body.position.set(body.position.x, this.heave, body.position.z);
    body.quaternion.setFromEuler(this.pitch, 0, this.roll, 'XYZ');
  }

  fixedUpdate(dt: number): void {
    this.computeTarget();
    const c = this.cfg;

    // Spring–damper toward the target (semi-implicit Euler)
    this.heaveV += this.spring(this.heave, this.heaveV, this.tHeave, c.heaveFrequency) * dt;
    this.rollV += this.spring(this.roll, this.rollV, this.tRoll, c.tiltFrequency) * dt;
    this.pitchV += this.spring(this.pitch, this.pitchV, this.tPitch, c.tiltFrequency) * dt;
    this.heave += this.heaveV * dt;
    this.roll += this.rollV * dt;
    this.pitch += this.pitchV * dt;

    // Drive the kinematic body there over this step
    const b = this.body;
    b.velocity.set(0, (this.heave - b.position.y) / dt, 0);
    this.target.setFromEuler(this.pitch, 0, this.roll, 'XYZ');
    b.quaternion.conjugate(this.inverse);
    this.target.mult(this.inverse, this.delta);
    const s = this.delta.w < 0 ? -2 / dt : 2 / dt; // shortest way round; small-angle ω ≈ 2·xyz/dt
    b.angularVelocity.set(this.delta.x * s, this.delta.y * s, this.delta.z * s);
  }

  /** Where it wants to be: on the water plane under it, tipped by loads. */
  private computeTarget(): void {
    let mean = 0;
    let gx = 0;
    let gz = 0;
    for (const o of this.offsets) {
      const h = this.water.heightAt(this.cx + o.x, this.cz + o.z) - this.water.level;
      mean += h;
      gx += o.x * h;
      gz += o.z * h;
    }
    mean /= this.offsets.length;
    gx /= this.sumXX;
    gz /= this.sumZZ;

    const c = this.cfg;
    this.tHeave = mean;
    this.tRoll = Math.atan(gx) * c.tiltScale;
    this.tPitch = -Math.atan(gz) * c.tiltScale;
    for (const l of this.loads) {
      if (!l.active) continue;
      this.tRoll -= c.loadTilt * l.weight * (l.position.x - this.cx);
      this.tPitch += c.loadTilt * l.weight * (l.position.z - this.cz);
      this.tHeave -= c.loadHeave * l.weight;
    }
  }

  private spring(x: number, v: number, target: number, w: number): number {
    return w * w * (target - x) - 2 * this.cfg.damping * w * v;
  }
}
