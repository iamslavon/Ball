import type { FixedUpdatable } from '../core/GameLoop';

export interface WaveDef {
  readonly dirX: number;
  readonly dirZ: number;
  readonly wavelength: number; // m
  readonly steepness: number; // 0..1; amplitude = steepness / k. Keep the sum < 1.
}

export interface WaveFieldConfig {
  readonly level: number; // mean water height
  readonly waves: readonly WaveDef[];
}

/** A wave prepared for evaluation: normalized direction, wavenumber, phase speed, amplitude. */
export interface Wave {
  readonly dx: number;
  readonly dz: number;
  readonly k: number;
  readonly speed: number;
  readonly steepness: number;
  readonly amplitude: number;
}

/** Height of the water under a point. Implemented by `WaveField`. */
export interface WaveSampler {
  readonly level: number;
  heightAt(x: number, z: number): number;
}

/** Height plus how the water itself moves at a point (for things floating in it). */
export interface WaterSampler extends WaveSampler {
  velocityAt(x: number, z: number, out: { x: number; y: number; z: number }): void;
}

const G = 9.81;

export interface RippleSpec {
  readonly count: number;
  readonly minWavelength: number; // m
  readonly maxWavelength: number; // m
  readonly steepness: number;
}

/**
 * Many small waves with golden-angle directions and non-repeating lengths.
 * Crossing waves with "nice" ratios form a visible grid; these don't.
 */
export function generateRipples(spec: RippleSpec): WaveDef[] {
  const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));
  const n = Math.max(1, spec.count);
  const ratio = Math.pow(spec.minWavelength / spec.maxWavelength, 1 / Math.max(1, n - 1));
  return Array.from({ length: n }, (_, i) => {
    const angle = 0.4 + i * GOLDEN_ANGLE;
    const wobble = 1 + 0.17 * Math.sin(i * 12.9898); // break exact geometric spacing
    return {
      dirX: Math.cos(angle),
      dirZ: Math.sin(angle),
      wavelength: spec.maxWavelength * Math.pow(ratio, i) * wobble,
      steepness: spec.steepness * (0.7 + 0.3 * Math.cos(i * 4.1414)),
    };
  });
}

/** Turns wave settings into ready-to-evaluate waves (deep-water speed: c = √(g/k)). */
export function prepareWaves(defs: readonly WaveDef[]): Wave[] {
  return defs.map((w) => {
    const len = Math.hypot(w.dirX, w.dirZ) || 1;
    const k = (2 * Math.PI) / w.wavelength;
    return { dx: w.dirX / len, dz: w.dirZ / len, k, speed: Math.sqrt(G / k), steepness: w.steepness, amplitude: w.steepness / k };
  });
}

/**
 * Gerstner wave field + its clock. The single source of truth for the water:
 * the shader (visuals) and buoyancy (physics) evaluate the same waves at the
 * same `time`, so what floats moves with what you see.
 */
export class WaveField implements FixedUpdatable, WaterSampler {
  time = 0;
  readonly level: number;
  readonly waves: readonly Wave[];

  constructor(cfg: WaveFieldConfig) {
    this.level = cfg.level;
    this.waves = prepareWaves(cfg.waves);
  }

  fixedUpdate(dt: number): void {
    this.time += dt;
  }

  /** Surface height at (x, z). Ignores the small sideways Gerstner shift, which is fine for gentle waves. */
  heightAt(x: number, z: number): number {
    let h = this.level;
    for (const w of this.waves) h += w.amplitude * Math.sin(w.k * (w.dx * x + w.dz * z - w.speed * this.time));
    return h;
  }

  /** Orbital velocity of the water surface at (x, z): time derivative of the Gerstner displacement. */
  velocityAt(x: number, z: number, out: { x: number; y: number; z: number }): void {
    out.x = out.y = out.z = 0;
    for (const w of this.waves) {
      const f = w.k * (w.dx * x + w.dz * z - w.speed * this.time);
      const aw = w.amplitude * w.k * w.speed; // amplitude × angular frequency
      const s = aw * Math.sin(f);
      out.x += w.dx * s;
      out.z += w.dz * s;
      out.y -= aw * Math.cos(f);
    }
  }
}
