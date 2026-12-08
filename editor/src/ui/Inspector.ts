import { BLOCK_SIDES, type BlockSide, type RampDef, type RampKind } from '@shared/levels/LevelDef';
import type { ObjectKind, Selection, TrackDoc } from '../model/TrackDoc';
import { h } from './dom';

export interface InspectorActions {
  onChange(selection: Selection, patch: Record<string, unknown>): void;
  onRotate(selection: Selection, degrees: number): void;
  onDuplicate(selection: Selection): void;
  onDelete(selection: Selection): void;
}

/** Defaults shown as placeholders for optional fields. */
export interface InspectorDefaults {
  readonly gateWidth: number;
  readonly wallHeight: number;
  readonly wallThickness: number;
  readonly rampRunPerHeight: number;
  readonly narrowWidth: number;
  readonly rotateStep: number;
}

interface Field {
  readonly key: string;
  readonly label: string;
  readonly step: number;
  /** Optional fields may be left empty (= default, shown as placeholder). */
  readonly optional?: (d: InspectorDefaults) => number;
  readonly min?: number;
}

const POS: readonly Field[] = [
  { key: 'x', label: 'X', step: 0.5 },
  { key: 'z', label: 'Z', step: 0.5 },
  { key: 'y', label: 'Surface height', step: 0.5, optional: () => 0 },
];
const ROT: Field = { key: 'rotation', label: 'Rotation, °', step: 15, optional: () => 0 };

const FIELDS: Readonly<Record<ObjectKind, readonly Field[]>> = {
  platform: [...POS, { key: 'w', label: 'Width', step: 0.5, min: 0.5 }, { key: 'd', label: 'Depth', step: 0.5, min: 0.5 }, ROT],
  block: [
    ...POS,
    { key: 'w', label: 'Width', step: 0.5, min: 0.5 },
    { key: 'd', label: 'Depth', step: 0.5, min: 0.5 },
    { key: 'height', label: 'Block height', step: 0.5, min: 0.5 },
    ROT,
  ],
  wall: [
    ...POS,
    { key: 'length', label: 'Length', step: 0.5, min: 0.5 },
    { key: 'height', label: 'Height', step: 0.1, min: 0.1, optional: (d) => d.wallHeight },
    { key: 'thickness', label: 'Thickness', step: 0.05, min: 0.05, optional: (d) => d.wallThickness },
    ROT,
  ],
  gate: [...POS, { key: 'heading', label: 'Heading, °', step: 15 }, { key: 'width', label: 'Opening width', step: 0.1, min: 1.2, optional: (d) => d.gateWidth }],
  spawn: POS,
};

const TITLES: Readonly<Record<ObjectKind, string>> = {
  platform: 'Platform',
  block: 'Block',
  wall: 'Wall',
  gate: 'Gate',
  spawn: 'Ball start',
};

const SIDE_LABELS: Readonly<Record<BlockSide, string>> = { north: '↑ North', east: '→ East', south: '↓ South', west: '← West' };
const RAMP_LABELS: Readonly<Record<RampKind, string>> = { none: 'Drop-off', ramp: 'Full-width ramp', narrow: 'Narrow ramp' };

/** Properties of the selected object; every edit is one undo step. */
export class Inspector {
  constructor(
    private readonly root: HTMLElement,
    private readonly defaults: InspectorDefaults,
    private readonly actions: InspectorActions,
  ) {}

  show(doc: Readonly<TrackDoc>, sel: Selection | null): void {
    const object = sel && this.objectOf(doc, sel);
    if (!sel || !object) {
      this.root.replaceChildren(h('p', { class: 'hint' }, 'Nothing selected. Pick an object, or a tool at the top.'));
      return;
    }
    const title = sel.kind === 'gate' && sel.index === 0 ? 'Start/finish' : sel.kind === 'gate' ? `Gate ${sel.index}` : TITLES[sel.kind];
    const form = h('div', { class: 'fields' });
    for (const f of FIELDS[sel.kind]) form.append(this.numberField(sel, object, f));
    if (sel.kind === 'block') form.append(this.sides(sel, object));

    const buttons = h('div', { class: 'buttons' });
    if (sel.kind !== 'spawn') {
      const step = this.defaults.rotateStep;
      buttons.append(
        this.button(`⟲ ${step}°`, 'Rotate (Shift+R)', () => this.actions.onRotate(sel, -step)),
        this.button(`⟳ ${step}°`, 'Rotate (R)', () => this.actions.onRotate(sel, step)),
        this.button('Duplicate', 'Ctrl+D', () => this.actions.onDuplicate(sel)),
        this.button('Delete', 'Delete', () => this.actions.onDelete(sel), 'danger'),
      );
    }
    this.root.replaceChildren(h('h3', {}, title), form, buttons);
  }

  private numberField(sel: Selection, object: Record<string, unknown>, f: Field): HTMLElement {
    const value = object[f.key];
    const input = h('input', { type: 'number', step: String(f.step) });
    if (f.min !== undefined) input.min = String(f.min);
    if (typeof value === 'number') input.value = String(value);
    if (f.optional) input.placeholder = String(f.optional(this.defaults));
    input.addEventListener('change', () => {
      const raw = input.value.trim();
      if (raw === '' && f.optional) return this.actions.onChange(sel, { [f.key]: undefined });
      const n = Number(raw);
      if (!Number.isFinite(n) || (f.min !== undefined && n < f.min)) {
        input.value = typeof value === 'number' ? String(value) : '';
        return;
      }
      this.actions.onChange(sel, { [f.key]: n });
    });
    return h('label', {}, h('span', {}, f.label), input);
  }

  private sides(sel: Selection, block: Record<string, unknown>): HTMLElement {
    const sides = (block.sides ?? {}) as Partial<Record<BlockSide, RampDef>>;
    const height = block.height as number;
    const box = h('div', { class: 'sides' }, h('h4', {}, 'Ramps'));
    for (const side of BLOCK_SIDES) {
      const ramp = sides[side] ?? { kind: 'none' as const };
      const set = (next: RampDef) => this.actions.onChange(sel, { sides: { ...sides, [side]: next } });

      const kind = h('select');
      for (const k of Object.keys(RAMP_LABELS) as RampKind[]) {
        const o = h('option', { value: k }, RAMP_LABELS[k]);
        if (k === ramp.kind) o.selected = true;
        kind.append(o);
      }
      kind.addEventListener('change', () => set({ ...ramp, kind: kind.value as RampKind }));
      const row = h('div', { class: 'side' }, h('span', {}, SIDE_LABELS[side]), kind);

      if (ramp.kind !== 'none') {
        const len = this.smallNumber(ramp.length, height * this.defaults.rampRunPerHeight, 'Length', 0.5, (v) => set({ ...ramp, length: v }));
        row.append(len);
        if (ramp.kind === 'narrow') row.append(this.smallNumber(ramp.width, this.defaults.narrowWidth, 'Width', 0.5, (v) => set({ ...ramp, width: v })));
      }
      box.append(row);
    }
    return box;
  }

  private smallNumber(value: number | undefined, placeholder: number, title: string, step: number, onSet: (v: number | undefined) => void): HTMLElement {
    const input = h('input', { type: 'number', step: String(step), min: String(step), title, placeholder: `${title} ${placeholder}` });
    if (value !== undefined) input.value = String(value);
    input.addEventListener('change', () => {
      const raw = input.value.trim();
      const n = Number(raw);
      if (raw === '') onSet(undefined);
      else if (Number.isFinite(n) && n > 0) onSet(n);
    });
    return input;
  }

  private button(text: string, title: string, onClick: () => void, cls = ''): HTMLButtonElement {
    const b = h('button', { title, class: cls }, text);
    b.addEventListener('click', onClick);
    return b;
  }

  private objectOf(doc: Readonly<TrackDoc>, sel: Selection): Record<string, unknown> | null {
    switch (sel.kind) {
      case 'spawn': return doc.start as Record<string, unknown>;
      case 'platform': return (doc.platforms[sel.index] as unknown as Record<string, unknown>) ?? null;
      case 'block': return (doc.blocks[sel.index] as unknown as Record<string, unknown>) ?? null;
      case 'wall': return (doc.walls[sel.index] as unknown as Record<string, unknown>) ?? null;
      case 'gate': return (doc.gates[sel.index] as unknown as Record<string, unknown>) ?? null;
    }
  }
}
