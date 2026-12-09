import type { Disposable } from '../core/Disposable';
import { EventBus } from '../core/EventBus';
import type { ActionInput, GameAction } from './InputTypes';

export interface ActionButton {
  /** Shown on the button (an icon character). */
  readonly icon: string;
  /** Tooltip and accessible name, e.g. "Restart (R)". */
  readonly title: string;
}

export type ActionButtonSet = Partial<Readonly<Record<GameAction, ActionButton>>>;

/** On-screen buttons for game actions: the toolbar on desktop, the only way to trigger them on phones. */
export class ActionButtons implements ActionInput, Disposable {
  private readonly actions = new EventBus<Record<GameAction, void>>();
  private readonly buttons = new Map<GameAction, HTMLButtonElement>();

  constructor(
    private readonly root: HTMLElement,
    set: ActionButtonSet,
  ) {
    for (const [action, { icon, title }] of Object.entries(set) as [GameAction, ActionButton][]) {
      const button = root.appendChild(document.createElement('button'));
      button.textContent = icon;
      button.title = title;
      button.setAttribute('aria-label', title);
      button.addEventListener('click', () => {
        button.blur(); // keep keyboard focus off the button so Space/Enter don't re-trigger it
        this.actions.emit(action, undefined);
      });
      this.buttons.set(action, button);
    }
    root.classList.add('visible');
  }

  onAction(action: GameAction, handler: () => void): () => void {
    return this.actions.on(action, handler);
  }

  /** Marks a toggle button as on/off (e.g. mute). */
  setPressed(action: GameAction, pressed: boolean): void {
    const button = this.buttons.get(action);
    button?.classList.toggle('off', pressed);
    button?.setAttribute('aria-pressed', String(pressed));
  }

  dispose(): void {
    this.actions.clear();
    this.root.replaceChildren();
    this.root.classList.remove('visible');
  }
}
