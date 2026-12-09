import type { Disposable } from '../core/Disposable';
import { EventBus } from '../core/EventBus';
import type { ActionInput, DirectionInput, GameAction } from './InputTypes';

export interface KeyBindings {
  readonly up: readonly string[];
  readonly down: readonly string[];
  readonly left: readonly string[];
  readonly right: readonly string[];
  readonly actions: Readonly<Record<GameAction, readonly string[]>>;
}

/** `KeyboardEvent.code` values, so layouts don't matter. */
export const DEFAULT_BINDINGS: KeyBindings = {
  up: ['ArrowUp'],
  down: ['ArrowDown'],
  left: ['ArrowLeft'],
  right: ['ArrowRight'],
  actions: { restart: ['KeyR'], confirm: ['Enter', 'NumpadEnter'], mute: ['KeyM'], menu: ['KeyL', 'Escape'] },
};

export class KeyboardInput implements DirectionInput, ActionInput, Disposable {
  private readonly pressed = new Set<string>();
  private readonly actions = new EventBus<Record<GameAction, void>>();
  private readonly dir = { x: 0, z: 0 };
  private readonly movementKeys: ReadonlySet<string>;

  constructor(
    private readonly bindings: KeyBindings = DEFAULT_BINDINGS,
    private readonly target: Window = window,
  ) {
    this.movementKeys = new Set([...bindings.up, ...bindings.down, ...bindings.left, ...bindings.right]);
    target.addEventListener('keydown', this.onKeyDown);
    target.addEventListener('keyup', this.onKeyUp);
    target.addEventListener('blur', this.onBlur);
  }

  get direction(): { readonly x: number; readonly z: number } {
    return this.dir;
  }

  onAction(action: GameAction, handler: () => void): () => void {
    return this.actions.on(action, handler);
  }

  dispose(): void {
    this.target.removeEventListener('keydown', this.onKeyDown);
    this.target.removeEventListener('keyup', this.onKeyUp);
    this.target.removeEventListener('blur', this.onBlur);
    this.actions.clear();
  }

  private readonly onKeyDown = (e: KeyboardEvent): void => {
    if (isTyping(e)) return; // keys typed into a text field (e.g. the nickname) are not game input
    if (this.movementKeys.has(e.code)) {
      e.preventDefault();
      this.pressed.add(e.code);
      this.recompute();
      return;
    }
    if (e.repeat) return;
    for (const [action, codes] of Object.entries(this.bindings.actions) as [GameAction, readonly string[]][]) {
      if (codes.includes(e.code)) this.actions.emit(action, undefined);
    }
  };

  private readonly onKeyUp = (e: KeyboardEvent): void => {
    if (this.pressed.delete(e.code)) this.recompute();
  };

  /** Avoid stuck keys when the window loses focus. */
  private readonly onBlur = (): void => {
    this.pressed.clear();
    this.recompute();
  };

  /** Runs only on key change, not per frame. */
  private recompute(): void {
    const any = (codes: readonly string[]) => codes.some((c) => this.pressed.has(c));
    const b = this.bindings;
    const x = (any(b.right) ? 1 : 0) - (any(b.left) ? 1 : 0);
    const z = (any(b.down) ? 1 : 0) - (any(b.up) ? 1 : 0);
    const len = Math.hypot(x, z) || 1;
    this.dir.x = x / len;
    this.dir.z = z / len;
  }
}

function isTyping(e: KeyboardEvent): boolean {
  const t = e.target;
  return t instanceof HTMLInputElement || t instanceof HTMLTextAreaElement || (t instanceof HTMLElement && t.isContentEditable);
}
