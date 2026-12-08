import { History } from './History';
import type { GateDoc, ObjectKind, Selection, TrackDoc } from './TrackDoc';

export interface EditorListener {
  /** The track changed. `transient`: in the middle of a drag (cheap updates only). */
  onTrackChanged(doc: TrackDoc, transient: boolean): void;
  onSelectionChanged(selection: Selection | null): void;
}

/** Anything placed on the track: a position, maybe a height and a rotation. */
export interface Placeable {
  x: number;
  z: number;
  y?: number;
}

type ListKind = Exclude<ObjectKind, 'spawn'>;
const LISTS: Readonly<Record<ListKind, 'platforms' | 'walls' | 'blocks' | 'gates'>> = {
  platform: 'platforms',
  wall: 'walls',
  block: 'blocks',
  gate: 'gates',
};

/**
 * The editing session: the track, what is selected, and undo/redo.
 * Every change goes through here, so each one is undoable and everyone is told about it.
 * Knows nothing about rendering or the DOM.
 */
export class TrackEditor {
  private _doc: TrackDoc;
  private _selection: Selection | null = null;
  private readonly history: History<string>;
  private gestureStart: string | null = null;
  private readonly listeners: EditorListener[] = [];

  constructor(doc: TrackDoc, historyLimit: number) {
    this._doc = doc;
    this.history = new History(historyLimit);
  }

  get doc(): Readonly<TrackDoc> {
    return this._doc;
  }

  get selection(): Selection | null {
    return this._selection;
  }

  get canUndo(): boolean {
    return this.history.canUndo;
  }

  get canRedo(): boolean {
    return this.history.canRedo;
  }

  listen(listener: EditorListener): void {
    this.listeners.push(listener);
  }

  /** Replace the whole track (open another one). Not undoable. */
  load(doc: TrackDoc): void {
    this._doc = doc;
    this.history.clear();
    this.select(null);
    this.changed(false);
  }

  select(selection: Selection | null): void {
    if (selection && !this.get(selection)) selection = null;
    this._selection = selection;
    for (const l of this.listeners) l.onSelectionChanged(selection);
  }

  /** The selected object (or spawn point), or null. */
  get(selection: Selection): Placeable | null {
    if (selection.kind === 'spawn') return this._doc.start;
    return (this._doc[LISTS[selection.kind]] as Placeable[])[selection.index] ?? null;
  }

  /** One undoable change. */
  edit(change: (doc: TrackDoc) => void): void {
    const before = JSON.stringify(this._doc);
    change(this._doc);
    if (JSON.stringify(this._doc) === before) return;
    this.history.record(before);
    this.changed(false);
  }

  /** Start of a drag: everything until `endGesture` is one undo step. */
  beginGesture(): void {
    this.gestureStart = JSON.stringify(this._doc);
  }

  /** A change during a drag. */
  gestureEdit(change: (doc: TrackDoc) => void): void {
    change(this._doc);
    this.changed(true);
  }

  endGesture(): void {
    if (this.gestureStart === null) return;
    if (JSON.stringify(this._doc) !== this.gestureStart) this.history.record(this.gestureStart);
    this.gestureStart = null;
    this.changed(false);
  }

  undo(): void {
    this.restore(this.history.undo(JSON.stringify(this._doc)));
  }

  redo(): void {
    this.restore(this.history.redo(JSON.stringify(this._doc)));
  }

  /** Adds an object and selects it. */
  add<K extends ListKind>(kind: K, object: TrackDoc[(typeof LISTS)[K]][number]): void {
    let index = 0;
    this.edit((d) => {
      const list = d[LISTS[kind]] as unknown[];
      index = list.push(structuredClone(object)) - 1;
    });
    this.select({ kind, index });
  }

  /** Places the start/finish gate (there is only one: gates[0]) and puts the ball just before it. */
  placeStartGate(gate: GateDoc, spawnDistance: number): void {
    this.edit((d) => {
      if (d.gates.length) d.gates[0] = { ...d.gates[0], ...gate };
      else d.gates.unshift(gate);
      const h = (gate.heading * Math.PI) / 180;
      // The gate faces (sin h, −cos h); start behind it, so the first pass starts lap 1
      d.start = { x: gate.x - Math.sin(h) * spawnDistance, z: gate.z + Math.cos(h) * spawnDistance, y: gate.y ?? 0 };
    });
    this.select({ kind: 'gate', index: 0 });
  }

  remove(selection: Selection): void {
    if (selection.kind === 'spawn') return; // the ball must start somewhere
    this.edit((d) => (d[LISTS[selection.kind as ListKind]] as unknown[]).splice(selection.index, 1));
    this.select(null);
  }

  /** Copies the object next to the original and selects the copy. Copying the start gate gives a normal gate. */
  duplicate(selection: Selection, offset: number): void {
    if (selection.kind === 'spawn') return;
    const kind = selection.kind;
    const original = this.get(selection);
    if (!original) return;
    const copy = { ...structuredClone(original), x: original.x + offset, z: original.z + offset };
    this.add(kind, copy as never);
  }

  /** Turns the object by `degrees` (gates: their heading). */
  rotate(selection: Selection, degrees: number): void {
    if (selection.kind === 'spawn') return;
    this.edit(() => {
      const o = this.get(selection) as Placeable & { heading?: number; rotation?: number };
      if (selection.kind === 'gate') o.heading = TrackEditor.wrap((o.heading ?? 0) + degrees);
      else o.rotation = TrackEditor.wrap((o.rotation ?? 0) + degrees);
    });
  }

  /** Changes some fields of the selected object. */
  update(selection: Selection, patch: Record<string, unknown>): void {
    this.edit(() => Object.assign(this.get(selection) as object, patch));
  }

  /** Moves a gate to another place in the pass order. The start/finish gate (0) stays first. */
  moveGate(from: number, to: number): void {
    const n = this._doc.gates.length;
    if (from < 1 || to < 1 || from >= n || to >= n || from === to) return;
    this.edit((d) => {
      const [g] = d.gates.splice(from, 1);
      d.gates.splice(to, 0, g);
    });
    this.select({ kind: 'gate', index: to });
  }

  private restore(json: string | null): void {
    if (json === null) return;
    this._doc = JSON.parse(json) as TrackDoc;
    this.select(this._selection); // drops it if the object is gone
    this.changed(false);
  }

  private changed(transient: boolean): void {
    for (const l of this.listeners) l.onTrackChanged(this._doc, transient);
  }

  private static wrap(deg: number): number {
    return ((Math.round(deg) % 360) + 360) % 360;
  }
}
