import * as THREE from 'three';
import type { Disposable } from '../core/Disposable';
import type { FrameUpdatable } from '../core/GameLoop';
import { generateRipples, prepareWaves, type RippleSpec, type WaveField } from '../physics/WaveField';
import { createWaterMaterial, type FoamConfig, type WaterLook } from '../render/createWaterMaterial';

export interface WaterSurfaceConfig {
  readonly size: number; // m, square
  readonly segments: number; // per side; vertex spacing = size / segments
  readonly ripples: RippleSpec; // shading detail only, no displacement
  readonly look: WaterLook;
  readonly foam: FoamConfig;
}

/** The visible sea. Its waves come from `WaveField`, so it matches the physics. */
export class WaterSurface implements FrameUpdatable, Disposable {
  private readonly mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  private nextSplash = 0;

  constructor(
    private readonly scene: THREE.Object3D,
    private readonly field: WaveField,
    cfg: WaterSurfaceConfig,
  ) {
    const geometry = new THREE.PlaneGeometry(cfg.size, cfg.size, cfg.segments, cfg.segments).rotateX(-Math.PI / 2);
    const material = createWaterMaterial(field.level, field.waves, prepareWaves(generateRipples(cfg.ripples)), cfg.look, cfg.foam);
    this.mesh = new THREE.Mesh(geometry, material);
    this.mesh.renderOrder = 2; // after the cup depth masks
    this.mesh.frustumCulled = false; // vertices move in the shader
    scene.add(this.mesh);
  }

  /** Foam at (x, z); strength 0..1. Reuses the oldest slot when all are busy. */
  addSplash(x: number, z: number, strength: number): void {
    const slots = this.mesh.material.uniforms.uSplash.value as THREE.Vector4[];
    slots[this.nextSplash].set(x, z, this.field.time, Math.min(Math.max(strength, 0), 1));
    this.nextSplash = (this.nextSplash + 1) % slots.length;
  }

  frameUpdate(): void {
    this.mesh.material.uniforms.uTime.value = this.field.time;
  }

  dispose(): void {
    this.scene.remove(this.mesh);
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}
