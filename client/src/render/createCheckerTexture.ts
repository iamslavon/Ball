import * as THREE from 'three';

export interface CheckerOptions {
  readonly cols: number;
  readonly rows: number;
  readonly colorA: string;
  readonly colorB: string;
  readonly width?: number;
  readonly height?: number;
}

/** Small procedural checker texture (no image files). */
export function createCheckerTexture(o: CheckerOptions): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = o.width ?? 256;
  canvas.height = o.height ?? 128;
  const g = canvas.getContext('2d')!;
  const cw = canvas.width / o.cols;
  const ch = canvas.height / o.rows;
  for (let i = 0; i < o.cols; i++) {
    for (let j = 0; j < o.rows; j++) {
      g.fillStyle = (i + j) % 2 ? o.colorA : o.colorB;
      g.fillRect(i * cw, j * ch, cw, ch);
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
