import type { Disposable } from '../core/Disposable';

export interface ModalHandlers {
  /** Open = the game should pause; closed = resume. */
  onOpenChange(open: boolean): void;
  /** Keys while open, other than the close keys (already stopped from reaching the game). */
  onKey?(e: KeyboardEvent): void;
}

/**
 * A full-screen backdrop with a panel. While open it owns the keyboard: it listens in the capture phase and
 * stops the event, so game input never sees those keys. Closes on its close keys or a click outside the panel.
 */
export class Modal implements Disposable {
  readonly panel: HTMLDivElement;
  private open = false;

  constructor(
    private readonly root: HTMLElement,
    private readonly handlers: ModalHandlers,
    private readonly closeKeys: readonly string[],
  ) {
    root.classList.add('modal');
    this.panel = root.appendChild(document.createElement('div'));
    this.panel.className = 'panel';
    window.addEventListener('keydown', this.onKey, { capture: true });
    root.addEventListener('click', this.onBackdropClick);
  }

  get isOpen(): boolean {
    return this.open;
  }

  show(): void {
    if (this.open) return;
    this.open = true;
    this.root.classList.add('visible');
    this.handlers.onOpenChange(true);
  }

  hide(): void {
    if (!this.open) return;
    this.open = false;
    this.root.classList.remove('visible');
    this.handlers.onOpenChange(false);
  }

  dispose(): void {
    window.removeEventListener('keydown', this.onKey, { capture: true });
    this.root.removeEventListener('click', this.onBackdropClick);
    this.root.replaceChildren();
  }

  /** A tap outside the panel closes it (touch devices have no Esc). */
  private readonly onBackdropClick = (e: MouseEvent): void => {
    if (e.target === this.root) this.hide();
  };

  private readonly onKey = (e: KeyboardEvent): void => {
    if (!this.open) return;
    e.preventDefault();
    e.stopImmediatePropagation(); // the game doesn't get keys while a modal is open
    if (this.closeKeys.includes(e.code) && !e.repeat) this.hide();
    else this.handlers.onKey?.(e);
  };
}
