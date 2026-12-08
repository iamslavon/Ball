import * as THREE from 'three';
import type { BlockSide } from '@shared/levels/LevelDef';
import { sideNormal, yawOf } from '@shared/levels/footprint';

/** A rectangle that can be resized by its edges (a platform, a block top, a wall's ends), in level coordinates. */
export interface ResizableRect {
  readonly x: number;
  readonly z: number;
  readonly w: number;
  readonly d: number;
  readonly rotation?: number;
  /** Height where the handles sit (top surface, or the middle of a wall). */
  readonly top: number;
  /** Edges that can be dragged; default all four. */
  readonly edges?: readonly BlockSide[];
}

const EDGES: readonly BlockSide[] = ['north', 'east', 'south', 'west'];

/** Grab handles in the middle of each edge of the selected rectangle. Drawn on top of everything. */
export class ResizeHandles {
  private readonly group = new THREE.Group();
  private readonly geometry: THREE.BoxGeometry;
  private readonly material: THREE.MeshBasicMaterial;
  private readonly raycaster = new THREE.Raycaster();

  constructor(scene: THREE.Object3D, color: number, size: number) {
    this.geometry = new THREE.BoxGeometry(size, size, size);
    this.material = new THREE.MeshBasicMaterial({ color, depthTest: false, transparent: true });
    for (const edge of EDGES) {
      const m = new THREE.Mesh(this.geometry, this.material);
      m.renderOrder = 11;
      m.userData.edge = edge;
      this.group.add(m);
    }
    this.group.visible = false;
    scene.add(this.group);
  }

  show(r: ResizableRect): void {
    const yaw = yawOf(r.rotation);
    const c = Math.cos(yaw);
    const s = Math.sin(yaw);
    for (const m of this.group.children) {
      m.visible = (r.edges ?? EDGES).includes(m.userData.edge as BlockSide);
      const n = sideNormal(m.userData.edge as BlockSide);
      const lx = (n.x * r.w) / 2;
      const lz = (n.z * r.d) / 2;
      m.position.set(r.x + lx * c + lz * s, r.top + 0.05, r.z - lx * s + lz * c);
      m.rotation.y = yaw;
    }
    this.group.updateMatrixWorld(true);
    this.group.visible = true;
  }

  hide(): void {
    this.group.visible = false;
  }

  /** The edge whose handle is under the pointer, if handles are shown. */
  pick(ndc: THREE.Vector2, camera: THREE.Camera): BlockSide | null {
    if (!this.group.visible) return null;
    this.raycaster.setFromCamera(ndc, camera);
    const hit = this.raycaster.intersectObjects(this.group.children.filter((m) => m.visible), false)[0];
    return hit ? (hit.object.userData.edge as BlockSide) : null;
  }

  dispose(): void {
    this.group.removeFromParent();
    this.geometry.dispose();
    this.material.dispose();
  }
}
