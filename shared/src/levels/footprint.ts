import type { BlockDef, BlockSide, LevelDef } from './LevelDef';

/** Axis-aligned footprint on the ground plane (level-local). */
export interface Bounds {
  readonly minX: number;
  readonly maxX: number;
  readonly minZ: number;
  readonly maxZ: number;
}

/** Yaw (radians, rotation about +y as three.js and cannon-es use it) for a rotation in track degrees. */
export function yawOf(rotationDeg: number | undefined): number {
  return -((rotationDeg ?? 0) * Math.PI) / 180;
}

/** Level-local point of a point given in an object's own frame (center cx, cz; rotation in track degrees). */
export function toLevel(cx: number, cz: number, rotationDeg: number | undefined, lx: number, lz: number): { x: number; z: number } {
  const a = yawOf(rotationDeg);
  const c = Math.cos(a);
  const s = Math.sin(a);
  return { x: cx + lx * c + lz * s, z: cz - lx * s + lz * c };
}

/** Outward direction of a block side in the block's own frame. */
export function sideNormal(side: BlockSide): { x: number; z: number } {
  switch (side) {
    case 'north': return { x: 0, z: -1 };
    case 'east': return { x: 1, z: 0 };
    case 'south': return { x: 0, z: 1 };
    case 'west': return { x: -1, z: 0 };
  }
}

/** Horizontal run of a block side's ramp (0 when it has none). */
export function rampRun(block: BlockDef, side: BlockSide, defaultRunPerHeight: number): number {
  const r = block.sides?.[side];
  if (!r || r.kind === 'none') return 0;
  return r.length ?? block.height * defaultRunPerHeight;
}

/** Footprint of everything in the level: platforms, walls, blocks with their ramps. */
export function levelBounds(def: LevelDef, defaultRampRunPerHeight: number): Bounds {
  const xs: number[] = [];
  const zs: number[] = [];
  const rect = (cx: number, cz: number, rot: number | undefined, x0: number, x1: number, z0: number, z1: number) => {
    for (const [lx, lz] of [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]) {
      const p = toLevel(cx, cz, rot, lx, lz);
      xs.push(p.x);
      zs.push(p.z);
    }
  };
  for (const p of def.platforms) rect(p.x, p.z, p.rotation, -p.w / 2, p.w / 2, -p.d / 2, p.d / 2);
  for (const w of def.walls ?? []) rect(w.x, w.z, w.rotation, -w.length / 2, w.length / 2, -0.1, 0.1);
  for (const b of def.blocks ?? []) {
    const run = (s: BlockSide) => rampRun(b, s, defaultRampRunPerHeight);
    rect(b.x, b.z, b.rotation, -b.w / 2 - run('west'), b.w / 2 + run('east'), -b.d / 2 - run('north'), b.d / 2 + run('south'));
  }
  if (!xs.length) return { minX: -1, maxX: 1, minZ: -1, maxZ: 1 };
  return { minX: Math.min(...xs), maxX: Math.max(...xs), minZ: Math.min(...zs), maxZ: Math.max(...zs) };
}
