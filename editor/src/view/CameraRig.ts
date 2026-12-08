import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type { FrameUpdatable } from '@game/core/GameLoop';

export interface CameraRigConfig {
  readonly start: readonly [number, number, number];
  readonly topHeight: number;
  readonly minDistance: number;
  readonly maxDistance: number;
}

/**
 * Orbit camera (left drag: turn, right drag: pan, wheel: zoom) with a top-down mode for precise placement.
 * Top-down keeps pan and zoom but locks the view straight down.
 */
export class CameraRig implements FrameUpdatable {
  readonly controls: OrbitControls;
  private _top = false;
  private saved: { position: THREE.Vector3; target: THREE.Vector3 } | null = null;

  constructor(
    private readonly camera: THREE.PerspectiveCamera,
    dom: HTMLElement,
    private readonly cfg: CameraRigConfig,
  ) {
    camera.position.set(...cfg.start);
    this.controls = new OrbitControls(camera, dom);
    this.controls.enableDamping = true;
    this.controls.minDistance = cfg.minDistance;
    this.controls.maxDistance = cfg.maxDistance;
    this.controls.maxPolarAngle = Math.PI * 0.48; // stay above the water
    this.controls.mouseButtons = { LEFT: THREE.MOUSE.ROTATE, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.PAN };
    this.controls.target.set(0, 0, 0);
    this.controls.update();
  }

  get top(): boolean {
    return this._top;
  }

  /** While false, the mouse doesn't move the camera (e.g. during a drag). */
  set enabled(on: boolean) {
    this.controls.enabled = on;
  }

  setTop(on: boolean): void {
    if (on === this._top) return;
    this._top = on;
    const c = this.controls;
    if (on) {
      this.saved = { position: this.camera.position.clone(), target: c.target.clone() };
      const t = c.target;
      this.camera.position.set(t.x, Math.max(this.camera.position.distanceTo(t), this.cfg.topHeight * 0.5), t.z + 0.001);
      c.minPolarAngle = c.maxPolarAngle = 0;
      c.enableRotate = false;
      c.mouseButtons = { LEFT: THREE.MOUSE.PAN, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.PAN };
      c.screenSpacePanning = true;
    } else {
      c.minPolarAngle = 0;
      c.maxPolarAngle = Math.PI * 0.48;
      c.enableRotate = true;
      c.mouseButtons = { LEFT: THREE.MOUSE.ROTATE, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.PAN };
      if (this.saved) {
        // Keep looking where the top view was panned to
        const shift = c.target.clone().sub(this.saved.target);
        this.camera.position.copy(this.saved.position.add(shift));
      }
    }
    c.update();
  }

  /** Look at a point from the current angle (e.g. after opening a track). */
  focus(x: number, z: number): void {
    const shift = new THREE.Vector3(x, 0, z).sub(this.controls.target);
    this.controls.target.add(shift);
    this.camera.position.add(shift);
    this.controls.update();
  }

  frameUpdate(): void {
    this.controls.update();
  }

  dispose(): void {
    this.controls.dispose();
  }
}
