import * as CANNON from 'cannon-es';
import type { FixedUpdatable } from '../core/GameLoop';
import type { Vec3Like } from './RigidBodyLike';
import type { WaterSampler } from './WaveField';

export interface BuoyancyConfig {
  readonly density: number; // relative to water: < 1 floats; equals the submerged fraction at rest
  readonly drag: number; // 1/s, water resistance (scaled by how much is under water)
  readonly angularDrag: number; // 1/s, spin damping in water
  readonly splashMinSpeed: number; // m/s, slower entries don't splash
}

export interface SplashInfo {
  readonly x: number;
  readonly y: number; // water surface height at the entry point
  readonly z: number;
  readonly speed: number; // m/s at entry
}

/** A sphere-shaped body that can float. `CANNON.Body` satisfies it. */
export interface FloatingBody {
  readonly mass: number;
  readonly position: Vec3Like;
  readonly velocity: Vec3Like;
  readonly angularVelocity: CANNON.Vec3;
  applyForce(force: CANNON.Vec3): void;
}

/** How much of something is under water, 0..1. */
export interface SubmersionSensor {
  readonly submerged: number;
}

/**
 * Archimedes for a sphere: lift ∝ exact submerged volume (spherical cap),
 * drag toward the water's own motion (so it bobs and drifts with the waves),
 * spin damping, and a splash callback on entry.
 */
export class Buoyancy implements FixedUpdatable, SubmersionSensor {
  submerged = 0;
  private inWater = false;
  private readonly flow = new CANNON.Vec3();
  private readonly force = new CANNON.Vec3();

  constructor(
    private readonly body: FloatingBody,
    private readonly radius: number,
    private readonly water: WaterSampler,
    private readonly cfg: BuoyancyConfig,
    private readonly gravity: number, // magnitude, m/s²
    private readonly onSplash: (splash: SplashInfo) => void,
    /** Dry places below the water line (e.g. the cup under a hole): no water acts there. */
    private readonly isSheltered: (position: Vec3Like) => boolean = () => false,
  ) {}

  fixedUpdate(dt: number): void {
    const { body: b, radius: r } = this;
    const p = b.position;
    if (this.isSheltered(p)) {
      this.submerged = 0;
      return;
    }
    const surface = this.water.heightAt(p.x, p.z);
    const depth = Math.min(Math.max(surface - (p.y - r), 0), 2 * r); // how deep the lowest point is
    this.submerged = (depth * depth * (3 * r - depth)) / (4 * r * r * r); // cap volume / sphere volume

    if (this.submerged <= 0) {
      this.inWater = false;
      return;
    }

    const v = b.velocity;
    if (!this.inWater) {
      this.inWater = true;
      const speed = Math.hypot(v.x, v.y, v.z);
      if (speed >= this.cfg.splashMinSpeed) this.onSplash({ x: p.x, y: surface, z: p.z, speed });
    }

    const m = b.mass;
    const lift = (this.submerged * m * this.gravity) / this.cfg.density;
    const drag = this.cfg.drag * m * this.submerged;
    this.water.velocityAt(p.x, p.z, this.flow);
    this.force.set((this.flow.x - v.x) * drag, lift + (this.flow.y - v.y) * drag, (this.flow.z - v.z) * drag);
    b.applyForce(this.force);

    b.angularVelocity.scale(Math.max(0, 1 - this.cfg.angularDrag * this.submerged * dt), b.angularVelocity);
  }
}
