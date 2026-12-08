import * as THREE from 'three';
import type { Selection, TrackDoc } from '../model/TrackDoc';
import { allSelections, pickBoxes, type ObjectBox, type ObjectSizes } from './objectBox';

export interface Pick {
  readonly selection: Selection;
  readonly point: THREE.Vector3;
  /** True when the hit face looks up (a surface something can stand on). */
  readonly onTop: boolean;
}

/** Invisible boxes around every object, for clicking. One shared box geometry, scaled per object. */
export class PickProxies {
  private readonly group = new THREE.Group();
  private readonly geometry = new THREE.BoxGeometry(1, 1, 1);
  private readonly material = new THREE.MeshBasicMaterial({ visible: false });
  private readonly raycaster = new THREE.Raycaster();
  private readonly normal = new THREE.Vector3();

  constructor(
    scene: THREE.Object3D,
    private readonly sizes: ObjectSizes,
  ) {
    scene.add(this.group);
  }

  rebuild(doc: Readonly<TrackDoc>): void {
    const boxes: { sel: Selection; box: ObjectBox }[] = [];
    for (const sel of allSelections(doc)) for (const box of pickBoxes(doc, sel, this.sizes)) boxes.push({ sel, box });
    const meshes = this.group.children as THREE.Mesh[];
    while (meshes.length < boxes.length) this.group.add(new THREE.Mesh(this.geometry, this.material));
    while (meshes.length > boxes.length) this.group.remove(meshes[meshes.length - 1]);
    boxes.forEach(({ sel, box }, i) => {
      const m = meshes[i];
      m.position.set(box.x, box.y, box.z);
      m.scale.set(box.sx, box.sy, box.sz);
      m.rotation.set(0, box.yaw, box.tilt ?? 0); // XYZ order: tilt in the box's own frame, then yaw
      m.userData.selection = sel;
    });
    this.group.updateMatrixWorld(true);
  }

  /** The nearest object under the pointer (normalized device coordinates). */
  pick(ndc: THREE.Vector2, camera: THREE.Camera, exclude?: Selection | null): Pick | null {
    this.raycaster.setFromCamera(ndc, camera);
    for (const hit of this.raycaster.intersectObjects(this.group.children, false)) {
      const selection = hit.object.userData.selection as Selection;
      if (exclude && selection.kind === exclude.kind && selection.index === exclude.index) continue;
      this.normal.copy(hit.face!.normal).transformDirection(hit.object.matrixWorld);
      return { selection, point: hit.point.clone(), onTop: this.normal.y > 0.5 };
    }
    return null;
  }

  dispose(): void {
    this.group.removeFromParent();
    this.geometry.dispose();
    this.material.dispose();
  }
}
