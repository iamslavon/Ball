import type { Disposable } from '../core/Disposable';
import { EventBus } from '../core/EventBus';
import type { ActionInput, GameAction } from './InputTypes';

export type TouchButtonLabels = Partial<Readonly<Record<GameAction, string>>>;

/** On-screen buttons for game actions, for devices without a keyboard. */
export class TouchButtons implements ActionInput, Disposable {
  private readonly actions = new EventBus<Record<GameAction, void>>();

  constructor(
    private readonly root: HTMLElement,
    labels: TouchButtonLabels,
  ) {
    for (const [action, label] of Object.entries(labels) as [GameAction, string][]) {
      const button = root.appendChild(document.createElement('button'));
      button.textContent = label;
      button.setAttribute('aria-label', action);
      button.addEventListener('click', () => this.actions.emit(action, undefined));
    }
    root.classList.add('visible');
  }

  onAction(action: GameAction, handler: () => void): () => void {
    return this.actions.on(action, handler);
  }

  dispose(): void {
    this.actions.clear();
    this.root.replaceChildren();
    this.root.classList.remove('visible');
  }
}
