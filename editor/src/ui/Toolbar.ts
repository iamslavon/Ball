import type { Tool } from '../tools/PointerTools';
import { h } from './dom';

export interface ToolbarActions {
  onTool(tool: Tool): void;
  onGrid(step: number): void;
  onTopView(on: boolean): void;
  onUndo(): void;
  onRedo(): void;
  onPlay(): void;
}

const TOOLS: readonly { tool: Tool; label: string; key: string; title: string }[] = [
  { tool: 'select', label: 'Select', key: 'V', title: 'Click to select, drag to move' },
  { tool: 'platform', label: 'Platform', key: 'P', title: 'Drag a rectangle (click = default size)' },
  { tool: 'block', label: 'Block', key: 'B', title: 'Raised block with ramps; drag a rectangle' },
  { tool: 'wall', label: 'Wall', key: 'W', title: 'Drag a line' },
  { tool: 'gate', label: 'Gate', key: 'G', title: 'Click to place a gate' },
  { tool: 'start', label: 'Start/finish', key: 'S', title: 'Click to place the start/finish (the ball starts just before it)' },
];

/** Tools, grid, view and history buttons along the top. */
export class Toolbar {
  private readonly toolButtons = new Map<Tool, HTMLButtonElement>();
  private readonly undoButton: HTMLButtonElement;
  private readonly redoButton: HTMLButtonElement;
  private readonly topButton: HTMLButtonElement;
  private top = false;

  constructor(root: HTMLElement, grids: readonly number[], grid: number, actions: ToolbarActions) {
    const tools = h('div', { class: 'group' });
    for (const t of TOOLS) {
      const b = h('button', { title: `${t.title} (${t.key})` }, t.label, h('kbd', {}, t.key));
      b.addEventListener('click', () => actions.onTool(t.tool));
      this.toolButtons.set(t.tool, b);
      tools.append(b);
    }

    const gridSelect = h('select', { title: 'Grid step' });
    for (const g of grids) {
      const o = h('option', { value: String(g) }, `Grid ${g} m`);
      if (g === grid) o.selected = true;
      gridSelect.append(o);
    }
    gridSelect.addEventListener('change', () => actions.onGrid(Number(gridSelect.value)));

    this.topButton = h('button', { title: 'Top view (T)' }, 'Top view', h('kbd', {}, 'T'));
    this.topButton.addEventListener('click', () => actions.onTopView(!this.top));
    this.undoButton = h('button', { title: 'Undo (Ctrl+Z)' }, '↶');
    this.undoButton.addEventListener('click', () => actions.onUndo());
    this.redoButton = h('button', { title: 'Redo (Ctrl+Y)' }, '↷');
    this.redoButton.addEventListener('click', () => actions.onRedo());
    const play = h('button', { class: 'play', title: 'Test drive' }, '▶ Play');
    play.addEventListener('click', () => actions.onPlay());

    root.append(tools, h('div', { class: 'group' }, gridSelect, this.topButton), h('div', { class: 'group' }, this.undoButton, this.redoButton), play);
  }

  setTool(tool: Tool): void {
    for (const [t, b] of this.toolButtons) b.classList.toggle('active', t === tool);
  }

  setTopView(on: boolean): void {
    this.top = on;
    this.topButton.classList.toggle('active', on);
  }

  setHistory(canUndo: boolean, canRedo: boolean): void {
    this.undoButton.disabled = !canUndo;
    this.redoButton.disabled = !canRedo;
  }
}
