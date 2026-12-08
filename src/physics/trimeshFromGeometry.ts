import * as CANNON from 'cannon-es';
import type { BufferGeometry } from 'three';

/** Exact collision shape from a render geometry. Use only when primitives can't describe the shape. */
export function trimeshFromGeometry(geometry: BufferGeometry): CANNON.Trimesh {
  const vertices = Array.from(geometry.getAttribute('position').array);
  const indices = geometry.index
    ? Array.from(geometry.index.array)
    : Array.from({ length: vertices.length / 3 }, (_, i) => i);
  return new CANNON.Trimesh(vertices, indices);
}
