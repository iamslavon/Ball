import * as THREE from 'three';
import type { TrackEditor } from '../model/TrackEditor';
import type { BlockDoc, Selection } from '../model/TrackDoc';
import type { BoxOutline } from '../view/BoxOutline';
import type { ObjectBox } from '../view/objectBox';
import type { PickProxies } from '../view/PickProxies';
import type { ResizeHandles } from '../view/ResizeHandles';
import type { BlockSide } from '@shared/levels/LevelDef';
import { sideNormal, yawOf } from '@shared/levels/footprint';

/** Millimetre rounding: keeps float noise (0.30000000000000004) out of the track file. */
const TrackMath = { round: (v: number) => Math.round(v * 1000) / 1000 };

export type Tool = 'select' | 'platform' | 'block' | 'wall' | 'gate' | 'start';

export interface PointerToolsConfig {
  readonly heightStep: number;
  readonly minDrawSize: number;
  readonly spawnDistance: number;
  readonly plateThickness: number;
  readonly wallHeight: number;
  readonly defaults: {
    readonly platform: { readonly w: number; readonly d: number };
    readonly block: { readonly w: number; readonly d: number; readonly height: number };
    readonly wall: { readonly length: number };
  };
}

interface Drag {
  readonly selection: Selection;
  readonly planeY: number;
  /** Where the object and the pointer were when the drag started. */
  readonly x0: number;
  readonly z0: number;
  readonly px: number;
  readonly pz: number;
}

/** Dragging one edge of a platform or block: the opposite edge stays put. */
interface Resize {
  readonly selection: Selection;
  readonly edge: BlockSide;
  readonly planeY: number;
  readonly px: number;
  readonly pz: number;
  /** The object as it was when the drag started. */
  readonly x: number;
  readonly z: number;
  readonly w: number;
  readonly d: number;
  /** Field holding the size along x: `w`, or `length` for walls. */
  readonly lengthKey: 'w' | 'length';
  /** Edge's outward direction in level coordinates. */
  readonly nx: number;
  readonly nz: number;
}

interface Draw {
  readonly x: number;
  readonly z: number;
  /** Height of the surface the drawing started on. */
  readonly y: number;
  ex: number;
  ez: number;
}

/**
 * What the left mouse button does on the track:
 * select tool — click picks an object, dragging moves it, dragging an edge handle resizes a platform/block/wall (empty space turns the camera);
 * platform/block — drag a rectangle (click = default size); wall — drag a line; gates — click.
 * New things stand on whatever surface was clicked (so blocks and platforms can stack).
 * Grid: drawn corners and wall ends land on grid points, default-size shapes get their edges on grid lines,
 * and dragging moves by whole grid steps (so an object that is on the grid stays on it).
 */
export class PointerTools {
  tool: Tool = 'select';
  /** Snap step, m. */
  grid: number;
  private drag: Drag | null = null;
  private resize: Resize | null = null;
  private draw: Draw | null = null;
  private readonly ndc = new THREE.Vector2();
  private readonly raycaster = new THREE.Raycaster();
  private readonly plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  private readonly hit = new THREE.Vector3();

  constructor(
    private readonly dom: HTMLElement,
    private readonly camera: THREE.Camera,
    private readonly editor: TrackEditor,
    private readonly proxies: PickProxies,
    private readonly draft: BoxOutline,
    private readonly handles: ResizeHandles,
    private readonly surfaces: () => THREE.Object3D | null,
    private readonly lockCamera: (locked: boolean) => void,
    private readonly cfg: PointerToolsConfig,
    grid: number,
  ) {
    this.grid = grid;
    // Capture on window: runs before the orbit camera sees the press, so it can be locked first
    window.addEventListener('pointerdown', this.onDown, { capture: true });
    window.addEventListener('pointermove', this.onMove);
    window.addEventListener('pointerup', this.onUp);
  }

  get busy(): boolean {
    return this.drag !== null || this.draw !== null || this.resize !== null;
  }

  private readonly onDown = (e: PointerEvent): void => {
    if (e.button !== 0 || e.target !== this.dom) return;
    this.setNdc(e);
    if (this.tool === 'select' && this.beginResize()) {
      // handles go first: they sit on top of the object
    } else if (this.tool === 'select') {
      const pick = this.proxies.pick(this.ndc, this.camera);
      if (!pick) return this.editor.select(null); // empty space: the camera turns
      this.editor.select(pick.selection);
      const o = this.editor.get(pick.selection)!;
      this.drag = { selection: pick.selection, planeY: pick.point.y, x0: o.x, z0: o.z, px: pick.point.x, pz: pick.point.z };
      this.editor.beginGesture();
    } else {
      const s = this.surfaceAt();
      const x = this.snap(s.x);
      const z = this.snap(s.z);
      this.draw = { x, z, y: s.y, ex: x, ez: z };
      this.showDraft();
    }
    this.lockCamera(true);
  };

  private readonly onMove = (e: PointerEvent): void => {
    if (!this.drag && !this.draw && !this.resize) return;
    this.setNdc(e);
    if (this.resize) {
      this.moveResize(this.resize);
    } else if (this.drag) {
      const { selection, planeY, x0, z0, px, pz } = this.drag;
      if (!this.onPlane(planeY)) return;
      const x = TrackMath.round(x0 + this.snap(this.hit.x - px));
      const z = TrackMath.round(z0 + this.snap(this.hit.z - pz));
      const o = this.editor.get(selection);
      if (o && (o.x !== x || o.z !== z)) this.editor.gestureEdit(() => Object.assign(o, { x, z }));
    } else if (this.draw && this.onPlane(this.draw.y)) {
      this.draw.ex = this.snap(this.hit.x);
      this.draw.ez = this.snap(this.hit.z);
      this.showDraft();
    }
  };

  private readonly onUp = (e: PointerEvent): void => {
    if (e.button !== 0) return;
    if (this.drag || this.resize) {
      this.drag = null;
      this.resize = null;
      this.editor.endGesture();
    } else if (this.draw) {
      const d = this.draw;
      this.draw = null;
      this.draft.hide();
      this.place(d);
    } else return;
    this.lockCamera(false);
  };

  private place(d: Draw): void {
    const c = this.cfg;
    const y = d.y > 0 ? { y: d.y } : {};
    const r = this.rect(d);
    switch (this.tool) {
      case 'platform': {
        const s = r ?? this.defaultRect(d, c.defaults.platform);
        return this.editor.add('platform', { x: s.x, z: s.z, w: s.w, d: s.d, ...y });
      }
      case 'block': {
        const s = r ?? this.defaultRect(d, c.defaults.block);
        const ramp = { kind: 'ramp' as const };
        const block: BlockDoc = { x: s.x, z: s.z, w: s.w, d: s.d, height: c.defaults.block.height, ...y, sides: { north: ramp, east: ramp, south: ramp, west: ramp } };
        return this.editor.add('block', block);
      }
      case 'wall': {
        const dx = d.ex - d.x;
        const dz = d.ez - d.z;
        const len = Math.hypot(dx, dz);
        if (len < c.minDrawSize) return this.editor.add('wall', { x: this.alignEdge(d.x, c.defaults.wall.length), z: d.z, length: c.defaults.wall.length, ...y });
        const rotation = Math.round((Math.atan2(dz, dx) * 180) / Math.PI);
        return this.editor.add('wall', { x: (d.x + d.ex) / 2, z: (d.z + d.ez) / 2, length: len, rotation: ((rotation % 360) + 360) % 360, ...y });
      }
      case 'gate':
        return this.editor.add('gate', { x: d.x, z: d.z, heading: 0, ...y });
      case 'start': {
        const heading = this.editor.doc.gates[0]?.heading ?? 0;
        return this.editor.placeStartGate({ x: d.x, z: d.z, heading, ...y }, c.spawnDistance);
      }
      case 'select':
        return;
    }
  }

  /** The dragged rectangle, or null if it is too small (a click). */
  private rect(d: Draw): { x: number; z: number; w: number; d: number } | null {
    const w = Math.abs(d.ex - d.x);
    const dd = Math.abs(d.ez - d.z);
    if (w < this.cfg.minDrawSize || dd < this.cfg.minDrawSize) return null;
    return { x: (d.x + d.ex) / 2, z: (d.z + d.ez) / 2, w, d: dd };
  }

  private beginResize(): boolean {
    const edge = this.handles.pick(this.ndc, this.camera);
    const sel = this.editor.selection;
    if (!edge || !sel || (sel.kind !== 'platform' && sel.kind !== 'block' && sel.kind !== 'wall')) return false;
    const o = this.editor.get(sel) as { x: number; z: number; w: number; d: number; length: number; y?: number; height?: number; rotation?: number };
    // Drag on the surface the object stands on (walls: their base), so the pointer and the edge move together
    const top = (o.y ?? 0) + (sel.kind === 'block' ? (o.height ?? 0) : 0);
    if (!this.onPlane(top)) return false;
    const n = sideNormal(edge);
    const yaw = yawOf(o.rotation);
    const c = Math.cos(yaw);
    const s = Math.sin(yaw);
    this.resize = {
      selection: sel, edge, planeY: top, px: this.hit.x, pz: this.hit.z,
      x: o.x, z: o.z, w: sel.kind === 'wall' ? o.length : o.w, d: o.d ?? 0, lengthKey: sel.kind === 'wall' ? 'length' : 'w',
      nx: n.x * c + n.z * s, nz: -n.x * s + n.z * c,
    };
    this.editor.beginGesture();
    return true;
  }

  private moveResize(r: Resize): void {
    if (!this.onPlane(r.planeY)) return;
    const along = (this.hit.x - r.px) * r.nx + (this.hit.z - r.pz) * r.nz;
    const alongX = r.edge === 'east' || r.edge === 'west';
    const size = alongX ? r.w : r.d;
    const next = Math.max(this.grid, TrackMath.round(size + this.snap(along)));
    const grow = next - size; // the far edge stays, so the center moves half of it
    const patch = {
      [alongX ? r.lengthKey : 'd']: next,
      x: TrackMath.round(r.x + (r.nx * grow) / 2),
      z: TrackMath.round(r.z + (r.nz * grow) / 2),
    };
    const o = this.editor.get(r.selection);
    if (o) this.editor.gestureEdit(() => Object.assign(o, patch));
  }

  /** A default-size rectangle at the click, with its edges on grid lines. */
  private defaultRect(d: Draw, size: { readonly w: number; readonly d: number }): { x: number; z: number; w: number; d: number } {
    return { x: this.alignEdge(d.x, size.w), z: this.alignEdge(d.z, size.d), w: size.w, d: size.d };
  }

  /** Center for a size, near `center`, that puts both edges on grid lines when the size is a whole number of steps. */
  private alignEdge(center: number, size: number): number {
    return TrackMath.round(this.snap(center - size / 2) + size / 2);
  }

  private showDraft(): void {
    const d = this.draw!;
    const c = this.cfg;
    let box: ObjectBox | null = null;
    if (this.tool === 'platform' || this.tool === 'block') {
      const r = this.rect(d) ?? this.defaultRect(d, this.tool === 'platform' ? c.defaults.platform : c.defaults.block);
      box = this.tool === 'platform'
        ? { x: r.x, y: d.y - c.plateThickness / 2, z: r.z, sx: r.w, sy: c.plateThickness, sz: r.d, yaw: 0 }
        : { x: r.x, y: d.y + c.defaults.block.height / 2, z: r.z, sx: r.w, sy: c.defaults.block.height, sz: r.d, yaw: 0 };
    } else if (this.tool === 'wall') {
      const dx = d.ex - d.x;
      const dz = d.ez - d.z;
      const len = Math.hypot(dx, dz);
      box = len < c.minDrawSize
        ? { x: this.alignEdge(d.x, c.defaults.wall.length), y: d.y + c.wallHeight / 2, z: d.z, sx: c.defaults.wall.length, sy: c.wallHeight, sz: 0.3, yaw: 0 }
        : { x: (d.x + d.ex) / 2, y: d.y + c.wallHeight / 2, z: (d.z + d.ez) / 2, sx: len, sy: c.wallHeight, sz: 0.3, yaw: -Math.atan2(dz, dx) };
    } else {
      box = { x: d.x, y: d.y + 0.8, z: d.z, sx: 2.4, sy: 1.6, sz: 0.3, yaw: 0 };
    }
    this.draft.show(box);
  }

  /** Where a new object would stand: the track surface under the pointer (as the game draws it), else the water plane (y = 0). */
  private surfaceAt(): { x: number; y: number; z: number } {
    const root = this.surfaces();
    this.raycaster.setFromCamera(this.ndc, this.camera);
    const hit = root ? this.raycaster.intersectObject(root, true).find((h) => h.face && h.face.normal.y > 0.5) : undefined;
    if (hit) {
      const y = Math.max(0, Math.round(hit.point.y / this.cfg.heightStep) * this.cfg.heightStep);
      return { x: hit.point.x, y, z: hit.point.z };
    }
    this.onPlane(0);
    return { x: this.hit.x, y: 0, z: this.hit.z };
  }

  private onPlane(y: number): boolean {
    this.plane.constant = -y;
    this.raycaster.setFromCamera(this.ndc, this.camera);
    return this.raycaster.ray.intersectPlane(this.plane, this.hit) !== null;
  }

  private setNdc(e: PointerEvent): void {
    const r = this.dom.getBoundingClientRect();
    this.ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  }

  private snap(v: number): number {
    return TrackMath.round(Math.round(v / this.grid) * this.grid);
  }

  dispose(): void {
    window.removeEventListener('pointerdown', this.onDown, { capture: true });
    window.removeEventListener('pointermove', this.onMove);
    window.removeEventListener('pointerup', this.onUp);
  }
}
