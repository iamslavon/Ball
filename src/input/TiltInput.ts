import type { Disposable } from '../core/Disposable';
import type { DirectionInput } from './InputTypes';

export interface TiltConfig {
  /** deg: tilt from the neutral pose that gives full direction. */
  readonly maxTilt: number;
  /** deg: tilt below this is ignored, so a hand's tremor doesn't roll the ball. */
  readonly deadZone: number;
}

/** iOS 13+ adds this; elsewhere it's undefined and no permission is needed. */
type OrientationEventWithPermission = typeof DeviceOrientationEvent & {
  requestPermission?: () => Promise<'granted' | 'denied'>;
};

/**
 * Direction from device tilt (DeviceOrientation). Tilt is measured from a
 * neutral pose — the way the device is held at `calibrate()` — so it works
 * whether the phone is held flat or at an angle. Analog: length 0..1.
 * Follows screen rotation (portrait / landscape).
 */
export class TiltInput implements DirectionInput, Disposable {
  private readonly dir = { x: 0, z: 0 };
  private neutralBeta = 0;
  private neutralGamma = 0;
  private needsCalibration = true;
  private listening = false;

  constructor(
    private readonly cfg: TiltConfig,
    private readonly target: Window = window,
  ) {}

  get direction(): { readonly x: number; readonly z: number } {
    return this.dir;
  }

  /** True on iOS, where `enable()` must be called from a tap. */
  static get needsPermission(): boolean {
    return typeof (DeviceOrientationEvent as OrientationEventWithPermission).requestPermission === 'function';
  }

  /** Starts listening. On iOS call it straight from a tap handler. Resolves false if access is denied. */
  async enable(): Promise<boolean> {
    const request = (DeviceOrientationEvent as OrientationEventWithPermission).requestPermission;
    if (request) {
      try {
        if ((await request.call(DeviceOrientationEvent)) !== 'granted') return false;
      } catch {
        return false;
      }
    }
    if (!this.listening) {
      this.target.addEventListener('deviceorientation', this.onOrientation);
      this.listening = true;
    }
    this.calibrate();
    return true;
  }

  /** The next reading becomes the neutral pose. */
  calibrate(): void {
    this.needsCalibration = true;
    this.dir.x = this.dir.z = 0;
  }

  dispose(): void {
    this.target.removeEventListener('deviceorientation', this.onOrientation);
    this.listening = false;
  }

  private readonly onOrientation = (e: DeviceOrientationEvent): void => {
    if (e.beta === null || e.gamma === null) return;
    if (this.needsCalibration) {
      this.neutralBeta = e.beta;
      this.neutralGamma = e.gamma;
      this.needsCalibration = false;
    }
    // Device axes: beta = front/back tilt (top toward the user is +), gamma = left/right tilt (right side down is +)
    const b = e.beta - this.neutralBeta;
    const g = e.gamma - this.neutralGamma;
    // Map to screen axes for the current rotation: x = right, z = toward the user
    let x: number;
    let z: number;
    switch (this.screenAngle()) {
      case 90: x = b; z = -g; break;
      case 180: x = -g; z = -b; break;
      case 270: x = -b; z = g; break;
      default: x = g; z = b;
    }
    this.setFromTilt(x, z);
  };

  /** 0 / 90 / 180 / 270. Older iOS Safari has only the legacy `window.orientation` (−90 for 270). */
  private screenAngle(): number {
    const legacy = (this.target as Window & { orientation?: number }).orientation;
    const angle = this.target.screen.orientation?.angle ?? legacy ?? 0;
    return ((angle % 360) + 360) % 360;
  }

  private setFromTilt(x: number, z: number): void {
    const { maxTilt, deadZone } = this.cfg;
    const tilt = Math.hypot(x, z);
    if (tilt <= deadZone) {
      this.dir.x = this.dir.z = 0;
      return;
    }
    const strength = Math.min(1, (tilt - deadZone) / (maxTilt - deadZone));
    this.dir.x = (x / tilt) * strength;
    this.dir.z = (z / tilt) * strength;
  }
}
