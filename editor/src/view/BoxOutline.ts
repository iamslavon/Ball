import * as THREE from 'three';
import type { ObjectBox } from './objectBox';

/** A box drawn on top of everything: the selection outline, or the shape being drawn. Hidden when idle. */
export class BoxOutline {
  private readonly group = new THREE.Group();
  private readonly edges: THREE.EdgesGeometry;
  private readonly box = new THREE.BoxGeometry(1, 1, 1);
  private readonly lineMaterial: THREE.LineBasicMaterial;
  private readonly fillMaterial: THREE.MeshBasicMaterial;

  constructor(scene: THREE.Object3D, color: number, fillOpacity: number) {
    this.edges = new THREE.EdgesGeometry(this.box);
    this.lineMaterial = new THREE.LineBasicMaterial({ color, depthTest: false, transparent: true });
    this.fillMaterial = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: fillOpacity, depthWrite: false });
    const lines = new THREE.LineSegments(this.edges, this.lineMaterial);
    lines.renderOrder = 10;
    this.group.add(lines);
    if (fillOpacity > 0) this.group.add(new THREE.Mesh(this.box, this.fillMaterial));
    this.group.visible = false;
    scene.add(this.group);
  }

  show(b: ObjectBox, pad = 0.04): void {
    this.group.position.set(b.x, b.y, b.z);
    this.group.rotation.set(0, b.yaw, 0);
    this.group.scale.set(b.sx + pad, Math.max(b.sy, 0.02) + pad, b.sz + pad);
    this.group.visible = true;
  }

  hide(): void {
    this.group.visible = false;
  }

  dispose(): void {
    this.group.removeFromParent();
    this.edges.dispose();
    this.box.dispose();
    this.lineMaterial.dispose();
    this.fillMaterial.dispose();
  }
}
