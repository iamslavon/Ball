import * as THREE from 'three';

/** The ball at its start position, so the spawn point can be seen and dragged. */
export class SpawnMarker {
  private readonly mesh: THREE.Mesh;

  constructor(scene: THREE.Object3D, material: THREE.Material, private readonly radius: number) {
    this.mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 24, 16), material);
    scene.add(this.mesh);
  }

  moveTo(x: number, surfaceY: number, z: number): void {
    this.mesh.position.set(x, surfaceY + this.radius, z);
  }

  dispose(): void {
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
  }
}
