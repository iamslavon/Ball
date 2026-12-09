import type { BlockDef, GateDef, LevelDef, PlatformDef, WallDef } from '@shared/levels/LevelDef';

type Mutable<T> = { -readonly [K in keyof T]: T[K] extends ReadonlyArray<infer U> ? Mutable<U>[] : T[K] extends object ? Mutable<T[K]> : T[K] };

/** The track being edited: a LevelDef the editor may change in place. gates[0] is the start/finish gate. */
export type TrackDoc = Mutable<Required<Pick<LevelDef, 'name' | 'start' | 'gates' | 'platforms' | 'walls' | 'blocks'>>> &
  Mutable<Pick<LevelDef, 'hole'>>;
export type PlatformDoc = Mutable<PlatformDef>;
export type WallDoc = Mutable<WallDef>;
export type BlockDoc = Mutable<BlockDef>;
export type GateDoc = Mutable<GateDef>;

/** Kinds of things that can be selected. `spawn` is where the ball starts. */
export type ObjectKind = 'platform' | 'wall' | 'block' | 'gate' | 'spawn';

export interface Selection {
  readonly kind: ObjectKind;
  /** Index in its list (0 for spawn). */
  readonly index: number;
}

/** A fresh track: open water, nothing placed yet. */
export function emptyTrack(name: string): TrackDoc {
  return { name, start: { x: 0, z: 0 }, gates: [], platforms: [], walls: [], blocks: [] };
}

/** Editable copy of any track (loaded or imported); fills in the optional lists. */
export function toDoc(def: LevelDef): TrackDoc {
  const copy = structuredClone(def) as Partial<TrackDoc> & LevelDef;
  return { ...emptyTrack(def.name), ...copy, walls: copy.walls ?? [], blocks: copy.blocks ?? [] } as TrackDoc;
}

/** The track as saved and played: empty optional lists are left out. */
export function toLevelDef(doc: TrackDoc): LevelDef {
  const def: TrackDoc = structuredClone(doc);
  const out: Partial<TrackDoc> = { ...def };
  if (!def.walls.length) delete out.walls;
  if (!def.blocks.length) delete out.blocks;
  return out as LevelDef;
}
