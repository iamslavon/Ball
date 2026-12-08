import type { Tool } from '../tools/PointerTools';

export interface ShortcutActions {
  onTool(tool: Tool): void;
  onEscape(): void;
  onUndo(): void;
  onRedo(): void;
  onDelete(): void;
  onDuplicate(): void;
  onRotate(direction: 1 | -1): void;
  onTopView(): void;
  onSave(): void;
}

const TOOL_KEYS: Readonly<Record<string, Tool>> = { v: 'select', p: 'platform', b: 'block', w: 'wall', g: 'gate', s: 'start' };

/** Keyboard shortcuts. Ignored while typing in a field. */
export class Shortcuts {
  constructor(private readonly actions: ShortcutActions, private readonly active: () => boolean) {
    window.addEventListener('keydown', this.onKey);
  }

  private readonly onKey = (e: KeyboardEvent): void => {
    if (!this.active()) return;
    const t = e.target as HTMLElement | null;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'SELECT' || t.tagName === 'TEXTAREA')) return;
    const a = this.actions;
    const key = e.key.toLowerCase();
    const mod = e.ctrlKey || e.metaKey;
    let handled = true;
    if (mod && key === 'z') (e.shiftKey ? a.onRedo : a.onUndo)();
    else if (mod && key === 'y') a.onRedo();
    else if (mod && key === 'd') a.onDuplicate();
    else if (mod && key === 's') a.onSave();
    else if (mod) handled = false;
    else if (key === 'delete' || key === 'backspace') a.onDelete();
    else if (key === 'escape') a.onEscape();
    else if (key === 'r') a.onRotate(e.shiftKey ? -1 : 1);
    else if (key === 't') a.onTopView();
    else if (TOOL_KEYS[key]) a.onTool(TOOL_KEYS[key]);
    else handled = false;
    if (handled) e.preventDefault();
  };
}
