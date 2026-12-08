import type { Disposable } from '../core/Disposable';

export interface LevelMenuHandlers {
  onPick(index: number): void;
  /** Open = game should pause; closed = resume. */
  onOpenChange(open: boolean): void;
}

/**
 * Modal level list. While open it owns the keyboard: it listens in the
 * capture phase and stops the event, so game input never sees those keys.
 *   mouse click · ↑/↓ + Enter · digits 1–9 · Esc or L or a click outside to close
 */
export class LevelMenu implements Disposable {
  private readonly list: HTMLOListElement;
  private readonly items: HTMLButtonElement[];
  private highlighted = 0;
  private open = false;

  constructor(
    private readonly root: HTMLElement,
    names: readonly string[],
    private readonly handlers: LevelMenuHandlers,
    private readonly closeKeys: readonly string[] = ['Escape', 'KeyL'],
  ) {
    const panel = root.appendChild(document.createElement('div'));
    panel.className = 'panel';
    panel.appendChild(document.createElement('h2')).textContent = 'Levels';
    this.list = panel.appendChild(document.createElement('ol'));
    this.items = names.map((name, i) => {
      const button = this.list.appendChild(document.createElement('li')).appendChild(document.createElement('button'));
      button.innerHTML = `<span class="num">${i + 1}</span>${name}`;
      button.addEventListener('click', () => this.pick(i));
      button.addEventListener('pointerenter', () => this.highlight(i));
      return button;
    });
    const hint = panel.appendChild(document.createElement('div'));
    hint.className = 'hint';
    hint.textContent = '↑↓ + Enter · 1–9 · Esc — close';

    window.addEventListener('keydown', this.onKey, { capture: true });
    root.addEventListener('click', this.onBackdropClick);
  }

  get isOpen(): boolean {
    return this.open;
  }

  show(current: number): void {
    if (this.open) return;
    this.open = true;
    this.items.forEach((b, i) => b.classList.toggle('current', i === current));
    this.highlight(current);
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

  private pick(index: number): void {
    this.hide();
    this.handlers.onPick(index);
  }

  private highlight(index: number): void {
    this.highlighted = (index + this.items.length) % this.items.length;
    this.items.forEach((b, i) => b.classList.toggle('highlighted', i === this.highlighted));
  }

  /** A tap outside the panel closes the menu (touch devices have no Esc). */
  private readonly onBackdropClick = (e: MouseEvent): void => {
    if (e.target === this.root) this.hide();
  };

  private readonly onKey = (e: KeyboardEvent): void => {
    if (!this.open) return;
    e.preventDefault();
    e.stopImmediatePropagation(); // the game doesn't get keys while the menu is open
    if (e.repeat && e.code !== 'ArrowUp' && e.code !== 'ArrowDown') return;

    if (this.closeKeys.includes(e.code)) this.hide();
    else if (e.code === 'ArrowUp') this.highlight(this.highlighted - 1);
    else if (e.code === 'ArrowDown') this.highlight(this.highlighted + 1);
    else if (e.code === 'Enter' || e.code === 'NumpadEnter') this.pick(this.highlighted);
    else {
      const digit = /^(?:Digit|Numpad)([1-9])$/.exec(e.code);
      if (digit && Number(digit[1]) <= this.items.length) this.pick(Number(digit[1]) - 1);
    }
  };
}
