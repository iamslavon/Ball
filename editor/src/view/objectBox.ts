import { BLOCK_SIDES, type BlockSide } from '@shared/levels/LevelDef';
import { rampRun, sideNormal, yawOf } from '@shared/levels/footprint';
import type { Selection, TrackDoc } from '../model/TrackDoc';

/** Game sizes the editor needs to outline objects (slices of the game's GameConfig). */
export interface ObjectSizes {
  readonly plateThickness: number;
  readonly gate: { readonly width: number; readonly height: number; readonly thickness: number };
  readonly wall: { readonly height: number; readonly thickness: number };
  readonly block: { readonly rampRunPerHeight: number; readonly narrowWidth: number };
  readonly ballRadius: number;
}

/** An oriented box around an object, in level coordinates: center, size, yaw. */
export interface ObjectBox {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly sx: number;
  readonly sy: number;
  readonly sz: number;
  readonly yaw: number;
  /** Tilt about the box's own x-axis direction after yaw (ramps); default 0. */
  readonly tilt?: number;
}

/** Rotation about y that turns +x into each block side's outward direction (as the game's Block builds ramps). */
const SIDE_YAW: Readonly<Record<BlockSide, number>> = { east: 0, north: Math.PI / 2, west: Math.PI, south: -Math.PI / 2 };

/**
 * Boxes to click an object by: like `objectBox`, except that a block is its body plus one slab per ramp,
 * so the empty space around a block's ramps doesn't grab clicks meant for what lies there.
 */
export function pickBoxes(doc: Readonly<TrackDoc>, sel: Selection, s: ObjectSizes): ObjectBox[] {
  const whole = objectBox(doc, sel, s);
  if (!whole) return [];
  if (sel.kind !== 'block') return [whole];
  const b = doc.blocks[sel.index];
  const base = b.y ?? 0;
  const yaw = yawOf(b.rotation);
  const c = Math.cos(yaw);
  const sn = Math.sin(yaw);
  const at = (lx: number, lz: number) => ({ x: b.x + lx * c + lz * sn, z: b.z - lx * sn + lz * c });
  const boxes: ObjectBox[] = [{ x: b.x, y: base + b.height / 2, z: b.z, sx: b.w, sy: b.height, sz: b.d, yaw }];
  for (const side of BLOCK_SIDES) {
    const L = rampRun(b, side, s.block.rampRunPerHeight);
    if (L <= 0) continue;
    const ramp = b.sides![side]!;
    const n = sideNormal(side);
    const full = n.x !== 0 ? b.d : b.w;
    const W = ramp.kind === 'narrow' ? Math.min(ramp.width ?? s.block.narrowWidth, full) : full;
    const edge = n.x !== 0 ? b.w / 2 : b.d / 2;
    const p = at(n.x * (edge + L / 2), n.z * (edge + L / 2));
    boxes.push({ x: p.x, y: base + b.height / 2, z: p.z, sx: Math.hypot(L, b.height), sy: 0.1, sz: W, yaw: yaw + SIDE_YAW[side], tilt: -Math.atan2(b.height, L) });
  }
  return boxes;
}

/** The box that outlines (and picks) an object. Null if there is no such object. */
export function objectBox(doc: Readonly<TrackDoc>, sel: Selection, s: ObjectSizes): ObjectBox | null {
  switch (sel.kind) {
    case 'platform': {
      const p = doc.platforms[sel.index];
      if (!p) return null;
      const t = s.plateThickness;
      return { x: p.x, y: (p.y ?? 0) - t / 2, z: p.z, sx: p.w, sy: t, sz: p.d, yaw: yawOf(p.rotation) };
    }
    case 'wall': {
      const w = doc.walls[sel.index];
      if (!w) return null;
      const h = w.height ?? s.wall.height;
      return { x: w.x, y: (w.y ?? 0) + h / 2, z: w.z, sx: w.length, sy: h, sz: w.thickness ?? s.wall.thickness, yaw: yawOf(w.rotation) };
    }
    case 'block': {
      const b = doc.blocks[sel.index];
      if (!b) return null;
      // The block with its ramps: the box is off-center when the ramps differ
      const run = (side: 'north' | 'east' | 'south' | 'west') => rampRun(b, side, s.block.rampRunPerHeight);
      const x0 = -b.w / 2 - run('west');
      const x1 = b.w / 2 + run('east');
      const z0 = -b.d / 2 - run('north');
      const z1 = b.d / 2 + run('south');
      const yaw = yawOf(b.rotation);
      const lx = (x0 + x1) / 2;
      const lz = (z0 + z1) / 2;
      const c = Math.cos(yaw);
      const sn = Math.sin(yaw);
      return { x: b.x + lx * c + lz * sn, y: (b.y ?? 0) + b.height / 2, z: b.z - lx * sn + lz * c, sx: x1 - x0, sy: b.height, sz: z1 - z0, yaw };
    }
    case 'gate': {
      const g = doc.gates[sel.index];
      if (!g) return null;
      const w = (g.width ?? s.gate.width) + 2 * s.gate.thickness;
      const h = s.gate.height + s.gate.thickness;
      return { x: g.x, y: (g.y ?? 0) + h / 2, z: g.z, sx: w, sy: h, sz: 0.6, yaw: yawOf(g.heading) };
    }
    case 'spawn': {
      const r = s.ballRadius;
      return { x: doc.start.x, y: (doc.start.y ?? 0) + r, z: doc.start.z, sx: 2 * r, sy: 2 * r, sz: 2 * r, yaw: 0 };
    }
  }
}

/** Every selectable thing in the track. */
export function allSelections(doc: Readonly<TrackDoc>): Selection[] {
  const out: Selection[] = [{ kind: 'spawn', index: 0 }];
  doc.platforms.forEach((_, index) => out.push({ kind: 'platform', index }));
  doc.blocks.forEach((_, index) => out.push({ kind: 'block', index }));
  doc.walls.forEach((_, index) => out.push({ kind: 'wall', index }));
  doc.gates.forEach((_, index) => out.push({ kind: 'gate', index }));
  return out;
}
