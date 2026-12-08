import * as THREE from 'three';
import type { Disposable } from '../core/Disposable';
import type { FrameUpdatable } from '../core/GameLoop';

export interface RenderConfig {
  readonly fov: number;
  readonly background: number;
  readonly maxPixelRatio: number;
  readonly shadowMapSize: number;
  readonly shadowExtent: number;
}

/** Renderer, scene, camera and flat lighting. Renders once per frame. Something else moves the camera and the sun (see FollowCamera). */
export class RenderContext implements FrameUpdatable, Disposable {
  readonly scene = new THREE.Scene();
  readonly camera: THREE.PerspectiveCamera;
  /** The shadow-casting light. */
  readonly sun: THREE.DirectionalLight;
  private readonly renderer: THREE.WebGLRenderer;

  constructor(container: HTMLElement, cfg: RenderConfig) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, cfg.maxPixelRatio));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    container.appendChild(this.renderer.domElement);

    this.scene.background = new THREE.Color(cfg.background);

    this.camera = new THREE.PerspectiveCamera(cfg.fov, window.innerWidth / window.innerHeight, 0.1, 200);

    this.scene.add(new THREE.HemisphereLight(0xffffff, 0x445066, 1.6));
    const sun = (this.sun = new THREE.DirectionalLight(0xffffff, 1.2));
    sun.castShadow = true;
    sun.shadow.mapSize.set(cfg.shadowMapSize, cfg.shadowMapSize);
    const e = cfg.shadowExtent;
    Object.assign(sun.shadow.camera, { left: -e, right: e, top: e, bottom: -e });
    this.scene.add(sun, sun.target); // the target must be in the scene to move with it

    window.addEventListener('resize', this.onResize);
  }

  frameUpdate(): void {
    this.renderer.render(this.scene, this.camera);
  }

  dispose(): void {
    window.removeEventListener('resize', this.onResize);
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }

  private readonly onResize = (): void => {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  };
}
