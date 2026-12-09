import type { Disposable } from '../core/Disposable';
import { Modal } from './Modal';

/** One line of the controls list: the key(s) or gesture, and what it does. */
export interface ControlHint {
  readonly keys: readonly string[];
  readonly action: string;
}

/** Modal list of the controls, opened from the toolbar (or H); pauses the game like the track menu. */
export class ControlsDialog implements Disposable {
  private readonly modal: Modal;

  constructor(root: HTMLElement, hints: readonly ControlHint[], onOpenChange: (open: boolean) => void) {
    this.modal = new Modal(root, { onOpenChange }, ['Escape', 'KeyH']);
    const panel = this.modal.panel;
    panel.classList.add('controls');
    panel.appendChild(document.createElement('h2')).textContent = 'Controls';
    const list = panel.appendChild(document.createElement('dl'));
    for (const hint of hints) {
      const keys = list.appendChild(document.createElement('dt'));
      for (const key of hint.keys) keys.appendChild(document.createElement('kbd')).textContent = key;
      list.appendChild(document.createElement('dd')).textContent = hint.action;
    }
    const close = panel.appendChild(document.createElement('button'));
    close.className = 'primary';
    close.textContent = 'Got it';
    close.addEventListener('click', () => this.modal.hide());
  }

  toggle(): void {
    if (this.modal.isOpen) this.modal.hide();
    else this.modal.show();
  }

  dispose(): void {
    this.modal.dispose();
  }
}
