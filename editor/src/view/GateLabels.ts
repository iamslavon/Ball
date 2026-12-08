import * as THREE from 'three';
import type { GateDoc } from '../model/TrackDoc';

/** Pass-order numbers floating above the gates ("S" for start/finish). A label texture is made once per text and reused. */
export class GateLabels {
  private readonly group = new THREE.Group();
  private readonly materials = new Map<string, THREE.SpriteMaterial>();

  constructor(
    scene: THREE.Object3D,
    private readonly lift: number,
  ) {
    scene.add(this.group);
  }

  update(gates: readonly GateDoc[]): void {
    const sprites = this.group.children as THREE.Sprite[];
    while (sprites.length > gates.length) this.group.remove(sprites[sprites.length - 1]);
    gates.forEach((g, i) => {
      const material = this.material(i === 0 ? 'S' : String(i));
      let sprite = sprites[i];
      if (!sprite) this.group.add((sprite = new THREE.Sprite(material)));
      sprite.material = material;
      sprite.position.set(g.x, (g.y ?? 0) + this.lift, g.z);
      sprite.scale.set(0.9, 0.9, 1);
    });
  }

  private material(text: string): THREE.SpriteMaterial {
    let m = this.materials.get(text);
    if (m) return m;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 64;
    const c = canvas.getContext('2d')!;
    c.fillStyle = text === 'S' ? '#1d2230' : '#3b6ea5';
    c.beginPath();
    c.arc(32, 32, 30, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#fff';
    c.font = 'bold 34px system-ui, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(text, 32, 34);
    m = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(canvas), depthTest: false });
    this.materials.set(text, m);
    return m;
  }

  dispose(): void {
    this.group.removeFromParent();
    for (const m of this.materials.values()) {
      m.map?.dispose();
      m.dispose();
    }
  }
}
