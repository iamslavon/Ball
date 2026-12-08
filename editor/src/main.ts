/**
 * Composition root of the track editor — the only place that creates concrete classes and wires them.
 * The track is shown with the game's own classes (Level, water, materials), so it looks exactly like in the game.
 */
import './editor.css';
import { GameConfig as cfg } from '@game/config/GameConfig';
import { GameLoop } from '@game/core/GameLoop';
import { Level, type LevelConfig } from '@game/entities/Level';
import { WaterSurface } from '@game/entities/WaterSurface';
import { PhysicsWorld } from '@game/physics/PhysicsWorld';
import { WaveField } from '@game/physics/WaveField';
import { MaterialLibrary } from '@game/render/MaterialLibrary';
import { RenderContext } from '@game/render/RenderContext';
import { LEVELS } from '@shared/levels/levels';
import { TracksApi, type ApiError } from './api/TracksApi';
import { EditorConfig as ecfg } from './model/EditorConfig';
import { TrackEditor } from './model/TrackEditor';
import { emptyTrack, toLevelDef, type Selection, type TrackDoc } from './model/TrackDoc';
import { TrackSession } from './model/TrackSession';
import { PointerTools, type Tool } from './tools/PointerTools';
import { GateList } from './ui/GateList';
import { Inspector } from './ui/Inspector';
import { OpenDialog } from './ui/OpenDialog';
import { PlayOverlay } from './ui/PlayOverlay';
import { Shortcuts } from './ui/Shortcuts';
import { Toolbar } from './ui/Toolbar';
import { TrackPanel } from './ui/TrackPanel';
import { BoxOutline } from './view/BoxOutline';
import { CameraRig } from './view/CameraRig';
import { GateLabels } from './view/GateLabels';
import { GridLines } from './view/GridLines';
import { objectBox, type ObjectSizes } from './view/objectBox';
import { PickProxies } from './view/PickProxies';
import { ResizeHandles, type ResizableRect } from './view/ResizeHandles';
import { SpawnMarker } from './view/SpawnMarker';
import { TrackPreview } from './view/TrackPreview';

const el = (id: string) => document.getElementById(id)!;

// Scene: the game's renderer, materials and water
const render = new RenderContext(el('viewport'), cfg.render);
render.sun.position.set(...cfg.camera.sunOffset);
const physics = new PhysicsWorld(cfg.physics); // holds the preview's bodies; never stepped
const materials = new MaterialLibrary();
const waves = new WaveField(cfg.water);
const water = new WaterSurface(render.scene, waves, cfg.water);
const grid = new GridLines(render.scene, cfg.water.size, ecfg.colors.grid);
grid.show(ecfg.defaultGrid);

const levelConfig: LevelConfig = { platform: cfg.level, hole: cfg.hole, gate: cfg.gate, wall: cfg.wall, block: cfg.block, movable: false };
const preview = new TrackPreview((def, lc, player) => new Level({ scene: render.scene, physics }, materials, def, lc, player, cfg.ball.radius), levelConfig);
const sizes: ObjectSizes = { plateThickness: cfg.level.plateThickness, gate: cfg.gate, wall: cfg.wall, block: cfg.block, ballRadius: cfg.ball.radius };
const proxies = new PickProxies(render.scene, sizes);
const labels = new GateLabels(render.scene, cfg.gate.height + 0.8);
const spawn = new SpawnMarker(render.scene, materials.ball, cfg.ball.radius);
const selectionBox = new BoxOutline(render.scene, ecfg.colors.selection, 0);
const draftBox = new BoxOutline(render.scene, ecfg.colors.preview, 0.25);
const handles = new ResizeHandles(render.scene, ecfg.colors.selection, ecfg.handleSize);

// Model
const editor = new TrackEditor(emptyTrack('New track'), ecfg.historyLimit);
const api = new TracksApi('/api/admin/tracks'); // through the dev server's proxy to the backend
const session = new TrackSession(editor, api);

// Camera and mouse (tools register first, so they can lock the camera before it reacts)
const canvas = el('viewport').querySelector('canvas')!;
let rig: CameraRig | null = null;
const tools = new PointerTools(
  canvas,
  render.camera,
  editor,
  proxies,
  draftBox,
  handles,
  () => preview.visuals,
  (locked) => {
    if (rig) rig.enabled = !locked;
  },
  {
    heightStep: ecfg.heightStep,
    minDrawSize: ecfg.minDrawSize,
    spawnDistance: ecfg.spawnDistance,
    plateThickness: cfg.level.plateThickness,
    wallHeight: cfg.wall.height,
    defaults: ecfg.defaults,
  },
  ecfg.defaultGrid,
);
rig = new CameraRig(render.camera, canvas, ecfg.camera);
canvas.addEventListener('contextmenu', (e) => e.preventDefault());

// UI
const setTool = (tool: Tool) => {
  tools.tool = tool;
  toolbar.setTool(tool);
  canvas.classList.toggle('drawing', tool !== 'select');
};
const setTopView = (on: boolean) => {
  rig!.setTop(on);
  toolbar.setTopView(on);
};
const withSelection = (fn: (s: Selection) => void) => () => {
  if (editor.selection) fn(editor.selection);
};
const toolbar = new Toolbar(el('toolbar'), ecfg.grids, ecfg.defaultGrid, {
  onTool: setTool,
  onGrid: (step) => {
    tools.grid = step;
    grid.show(step);
  },
  onTopView: setTopView,
  onUndo: () => editor.undo(),
  onRedo: () => editor.redo(),
  onPlay: () => play(),
});
const inspector = new Inspector(
  el('inspector'),
  {
    gateWidth: cfg.gate.width,
    wallHeight: cfg.wall.height,
    wallThickness: cfg.wall.thickness,
    rampRunPerHeight: cfg.block.rampRunPerHeight,
    narrowWidth: cfg.block.narrowWidth,
    rotateStep: ecfg.rotateStep,
  },
  {
    onChange: (s, patch) => editor.update(s, patch),
    onRotate: (s, deg) => editor.rotate(s, deg),
    onDuplicate: (s) => editor.duplicate(s, tools.grid * 2),
    onDelete: (s) => editor.remove(s),
  },
);
const gateList = new GateList(el('gate-list'), {
  onSelect: (index) => editor.select({ kind: 'gate', index }),
  onMove: (from, to) => editor.moveGate(from, to),
});
const panel = new TrackPanel(el('track-panel'), {
  onRename: (name) => editor.edit((d) => (d.name = name)),
  onNew: () => confirmDiscard() && (session.createNew('New track'), panel.say('')),
  onOpen: () => {
    if (!confirmDiscard()) return;
    openDialog.show(
      LEVELS.map((l) => l.name),
      api.list(),
      (choice) => {
        if (choice.builtIn !== undefined) {
          session.openTemplate(LEVELS[choice.builtIn]);
          panel.say('Built-in track opened as a new one: save it under your own name.');
        } else if (choice.stored !== undefined) {
          void run(() => session.openStored(choice.stored!), 'Opened.');
        }
        focusTrack();
      },
    );
  },
  onSave: () => void run(() => session.save(), 'Saved.'),
  onPublish: () => void run(() => session.publish(), 'Published: players now get this version.'),
  onExport: () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([session.json()], { type: 'application/json' }));
    a.download = `${editor.doc.name || 'track'}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  },
  onImport: (file) =>
    void file.text().then((text) => {
      try {
        session.importJson(text);
        panel.say('Imported as a new track.');
        focusTrack();
      } catch (e) {
        panel.say(e instanceof SyntaxError ? 'The file is not valid JSON.' : (e as Error).message, true);
      }
    }),
});
const openDialog = new OpenDialog(el('dialog'));
const playOverlay = new PlayOverlay(el('play'), () => loop.start());

new Shortcuts(
  {
    onTool: setTool,
    onEscape: () => (tools.tool === 'select' ? editor.select(null) : setTool('select')),
    onUndo: () => editor.undo(),
    onRedo: () => editor.redo(),
    onDelete: withSelection((s) => editor.remove(s)),
    onDuplicate: withSelection((s) => editor.duplicate(s, tools.grid * 2)),
    onRotate: (dir) => withSelection((s) => editor.rotate(s, dir * ecfg.rotateStep))(),
    onTopView: () => setTopView(!rig!.top),
    onSave: () => void run(() => session.save(), 'Saved.'),
  },
  () => !playOverlay.open && !tools.busy,
);

async function run(action: () => Promise<void>, done: string): Promise<void> {
  panel.say('…');
  try {
    await action();
    panel.say(done);
  } catch (e) {
    panel.say((e as ApiError).message, true);
  }
  refreshPanel();
}

function confirmDiscard(): boolean {
  return !session.status.dirty || confirm('You have unsaved changes. Discard them?');
}

function focusTrack(): void {
  const s = editor.doc.start;
  rig!.focus(s.x, s.z);
}

function play(): void {
  const doc = editor.doc;
  if (!doc.platforms.length && !doc.blocks.length) return panel.say('Add a platform first: the ball needs something to stand on.', true);
  loop.stop(); // the editor sleeps while the game runs
  playOverlay.show(toLevelDef(doc as TrackDoc));
}

function refreshPanel(): void {
  panel.show(editor.doc.name, session.status);
  toolbar.setHistory(editor.canUndo, editor.canRedo);
}

function showSelection(): void {
  const box = editor.selection && objectBox(editor.doc, editor.selection, sizes);
  if (box) selectionBox.show(box);
  else selectionBox.hide();
  const rect = resizable(editor.selection);
  if (rect) handles.show(rect);
  else handles.hide();
}

/** Edge handles for the selection: platforms and blocks by all four edges, walls by their ends. */
function resizable(sel: Selection | null): ResizableRect | null {
  const d = editor.doc;
  if (sel?.kind === 'platform' && d.platforms[sel.index]) {
    const p = d.platforms[sel.index];
    return { ...p, top: p.y ?? 0 };
  }
  if (sel?.kind === 'block' && d.blocks[sel.index]) {
    const b = d.blocks[sel.index];
    return { ...b, top: (b.y ?? 0) + b.height };
  }
  if (sel?.kind === 'wall' && d.walls[sel.index]) {
    const w = d.walls[sel.index];
    const h = w.height ?? cfg.wall.height;
    return { x: w.x, z: w.z, w: w.length, d: w.thickness ?? cfg.wall.thickness, rotation: w.rotation, top: (w.y ?? 0) + h / 2, edges: ['east', 'west'] };
  }
  return null;
}

editor.listen({
  onTrackChanged(doc, transient) {
    preview.show(toLevelDef(doc));
    proxies.rebuild(doc);
    labels.update(doc.gates);
    spawn.moveTo(doc.start.x, doc.start.y ?? 0, doc.start.z);
    showSelection();
    if (transient) return;
    inspector.show(doc, editor.selection);
    gateList.show(doc.gates, editor.selection);
    refreshPanel();
  },
  onSelectionChanged(selection) {
    showSelection();
    inspector.show(editor.doc, selection);
    gateList.show(editor.doc.gates, selection);
  },
});
window.addEventListener('beforeunload', (e) => {
  if (session.status.dirty) e.preventDefault();
});

// Loop: water clock; then water, camera, render
const loop = new GameLoop(cfg.loop.fixedStep, cfg.loop.maxSubSteps).addFixed(waves).addFrame(water, rig, render);
editor.load(editor.doc as TrackDoc); // first draw
setTool('select');
loop.start();
