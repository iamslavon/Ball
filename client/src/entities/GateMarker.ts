import * as THREE from 'three';
import type { Disposable } from '../core/Disposable';
import type { FrameUpdatable } from '../core/GameLoop';
import type { GatePose } from './Gate';

export interface GateMarkerConfig {
  /** Ring size relative to the smaller half of the opening. */
  readonly fill: number;
  /** Ring line width, m. */
  readonly ringWidth: number;
  /** Gentle breathing: rad/s and relative scale. */
  readonly pulseSpeed: number;
  readonly pulseAmount: number;
}

/**
 * Marks the next gate with a ring in its opening. One instance, moved from
 * gate to gate (moves with its parent). Hidden when idle.
 */
export class GateMarker implements FrameUpdatable, Disposable {
  private readonly group = new THREE.Group();
  private readonly ring: THREE.Mesh;
  private readonly ringGeometry: THREE.RingGeometry;
  private radius = 1;
  private time = 0;

  constructor(
    material: THREE.Material,
    private readonly cfg: GateMarkerConfig,
  ) {
    this.ringGeometry = new THREE.RingGeometry(1 - cfg.ringWidth, 1, 48); // unit outer radius, scaled per gate
    this.ring = new THREE.Mesh(this.ringGeometry, material);

    this.group.add(this.ring);
    this.group.visible = false;
  }

  /** Shows the marker at `gate` on `parent` (parent-local coordinates). */
  showAt(parent: THREE.Object3D, gate: GatePose): void {
    if (this.group.parent !== parent) parent.add(this.group);
    this.group.position.set(gate.x, gate.y, gate.z);
    this.group.rotation.y = gate.yaw;
    const r = Math.min(gate.halfWidth, gate.height / 2) * this.cfg.fill;
    this.ring.position.y = gate.height / 2;
    this.radius = r;
    this.ring.scale.set(r, r, 1);
    this.group.visible = true;
  }

  hide(): void {
    this.group.visible = false;
  }

  frameUpdate(dt: number): void {
    if (!this.group.visible) return;
    this.time += dt;
    const s = this.radius * (1 + Math.sin(this.time * this.cfg.pulseSpeed) * this.cfg.pulseAmount);
    this.ring.scale.set(s, s, 1);
  }

  dispose(): void {
    this.group.removeFromParent();
    this.ringGeometry.dispose();
  }
}
