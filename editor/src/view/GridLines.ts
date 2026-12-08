import * as THREE from 'three';

/** The snap grid drawn over the water: one line per snap step, so what you see is where things land. */
export class GridLines {
  private helper: THREE.GridHelper | null = null;

  constructor(
    private readonly scene: THREE.Object3D,
    private readonly size: number,
    private readonly color: number,
  ) {}

  show(step: number): void {
    this.dispose();
    const helper = new THREE.GridHelper(this.size, Math.round(this.size / step), this.color, this.color);
    helper.position.y = -0.02; // just under the plates: visible over water, hidden by the track
    const material = helper.material as THREE.Material;
    material.transparent = true;
    material.opacity = step < 1 ? 0.25 : 0.4; // dense grids lighter
    this.scene.add(helper);
    this.helper = helper;
  }

  dispose(): void {
    if (!this.helper) return;
    this.helper.removeFromParent();
    this.helper.geometry.dispose();
    (this.helper.material as THREE.Material).dispose();
    this.helper = null;
  }
}
