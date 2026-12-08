import * as THREE from 'three';
import type { FrameUpdatable } from '../core/GameLoop';
import type { Vec3Like } from '../physics/RigidBodyLike';

export interface FollowCameraConfig {
  /** Camera position relative to the point it looks at (keeps the viewing angle fixed). */
  readonly offset: readonly [number, number, number];
  /** Sun position relative to that point, so shadows follow along. */
  readonly sunOffset: readonly [number, number, number];
  /** m: the target can move this far from the focus before the camera reacts. */
  readonly deadZone: number;
  /** s: look this far ahead along the target's velocity. */
  readonly lookAhead: number;
  /** m: cap on the look-ahead distance. */
  readonly maxLead: number;
  /** 1/s: how fast the camera catches up; higher = tighter. */
  readonly smoothing: number;
  /** m/s: the speed at which the zoom-out terms below reach their full value. */
  readonly fullSpeed: number;
  /** Extra distance at full speed, as a share of `offset` (0.25 = 25 % farther). */
  readonly zoomOutAtSpeed: number;
  /** Extra distance at full speed toward the camera, where less of the track ahead is visible. */
  readonly zoomOutBackward: number;
  /** 1/s: how fast the zoom follows; lower = calmer. */
  readonly zoomSmoothing: number;
}

/** What the camera follows. */
export interface FollowTarget {
  readonly position: Vec3Like;
  readonly velocity: Vec3Like;
}

/**
 * Smooth follow at a fixed angle, on the ground plane only (no bobbing with
 * waves or jumps): a small dead zone around the focus, a lead in the direction
 * of travel, exponential catch-up. Pulls back with speed, more so when the
 * target heads toward the camera. Moves the shadow-casting sun along too.
 */
export class FollowCamera implements FrameUpdatable {
  private readonly focus = new THREE.Vector3();
  private zoom = 1; // offset multiplier

  constructor(
    private readonly camera: THREE.Camera,
    private readonly sun: THREE.DirectionalLight,
    private readonly target: FollowTarget,
    private readonly cfg: FollowCameraConfig,
  ) {}

  /** Jump straight to the target (level start, restart). */
  snap(): void {
    this.focus.set(this.target.position.x, 0, this.target.position.z);
    this.zoom = this.targetZoom();
    this.apply();
  }

  frameUpdate(dt: number): void {
    const { position: p, velocity: v } = this.target;
    const c = this.cfg;

    // Where we'd like to look: the target plus a capped lead along its velocity
    let leadX = v.x * c.lookAhead;
    let leadZ = v.z * c.lookAhead;
    const lead = Math.hypot(leadX, leadZ);
    if (lead > c.maxLead) {
      leadX *= c.maxLead / lead;
      leadZ *= c.maxLead / lead;
    }
    let dx = p.x + leadX - this.focus.x;
    let dz = p.z + leadZ - this.focus.z;

    // Only the part beyond the dead zone pulls the camera
    const d = Math.hypot(dx, dz);
    if (d > c.deadZone) {
      const k = ((d - c.deadZone) / d) * (1 - Math.exp(-c.smoothing * dt));
      this.focus.x += dx * k;
      this.focus.z += dz * k;
    }

    this.zoom += (this.targetZoom() - this.zoom) * (1 - Math.exp(-c.zoomSmoothing * dt));
    this.apply();
  }

  private targetZoom(): number {
    const { velocity: v } = this.target;
    const c = this.cfg;
    const speed = Math.min(Math.hypot(v.x, v.z) / c.fullSpeed, 1);
    const backward = Math.min(Math.max(v.z, 0) / c.fullSpeed, 1); // +z = toward the camera
    return 1 + c.zoomOutAtSpeed * speed + c.zoomOutBackward * backward;
  }

  private apply(): void {
    const f = this.focus;
    const [ox, oy, oz] = this.cfg.offset;
    const [sx, sy, sz] = this.cfg.sunOffset;
    const z = this.zoom;
    this.camera.position.set(f.x + ox * z, f.y + oy * z, f.z + oz * z);
    this.camera.lookAt(f);
    this.sun.position.set(f.x + sx, f.y + sy, f.z + sz);
    this.sun.target.position.copy(f);
  }
}
