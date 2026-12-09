import type { Disposable } from '../core/Disposable';
import { formatTime } from './formatTime';
import { Modal } from './Modal';

export interface TrackMenuHandlers {
  onPick(index: number): void;
  /** Open = game should pause; closed = resume. */
  onOpenChange(open: boolean): void;
}

/**
 * Modal track list with the player's best time on each track.
 *   mouse click · ↑/↓ + Enter · digits 1–9 · Esc or L or a click outside to close
 */
export class TrackMenu implements Disposable {
  private readonly modal: Modal;
  private readonly items: HTMLButtonElement[];
  private readonly bestEls: HTMLSpanElement[];
  private highlighted = 0;

  constructor(
    root: HTMLElement,
    names: readonly string[],
    private readonly handlers: TrackMenuHandlers,
    private readonly bestOf: (index: number) => number | undefined,
    keyHint: boolean,
  ) {
    this.modal = new Modal(root, { onOpenChange: handlers.onOpenChange, onKey: this.onKey }, ['Escape', 'KeyL']);
    const panel = this.modal.panel;
    panel.classList.add('tracks');
    panel.appendChild(document.createElement('h2')).textContent = 'Choose a track';
    const list = panel.appendChild(document.createElement('ol'));
    this.bestEls = [];
    this.items = names.map((name, i) => {
      const button = list.appendChild(document.createElement('li')).appendChild(document.createElement('button'));
      const num = button.appendChild(document.createElement('span'));
      num.className = 'num';
      num.textContent = String(i + 1);
      const title = button.appendChild(document.createElement('span'));
      title.className = 'name';
      title.textContent = name;
      const best = button.appendChild(document.createElement('span'));
      best.className = 'best';
      this.bestEls.push(best);
      button.addEventListener('click', () => this.pick(i));
      button.addEventListener('pointerenter', () => this.highlight(i));
      return button;
    });
    if (keyHint) {
      const hint = panel.appendChild(document.createElement('div'));
      hint.className = 'hint';
      hint.textContent = '↑↓ + Enter · 1–9 · Esc — close';
    }
  }

  get isOpen(): boolean {
    return this.modal.isOpen;
  }

  show(current: number): void {
    if (this.modal.isOpen) return;
    this.items.forEach((b, i) => b.classList.toggle('current', i === current));
    this.bestEls.forEach((el, i) => {
      const best = this.bestOf(i);
      el.textContent = best === undefined ? '' : formatTime(best);
    });
    this.highlight(current);
    this.modal.show();
  }

  hide(): void {
    this.modal.hide();
  }

  dispose(): void {
    this.modal.dispose();
  }

  private pick(index: number): void {
    this.hide();
    this.handlers.onPick(index);
  }

  private highlight(index: number): void {
    this.highlighted = (index + this.items.length) % this.items.length;
    this.items.forEach((b, i) => b.classList.toggle('highlighted', i === this.highlighted));
  }

  private readonly onKey = (e: KeyboardEvent): void => {
    if (e.repeat && e.code !== 'ArrowUp' && e.code !== 'ArrowDown') return;
    if (e.code === 'ArrowUp') this.highlight(this.highlighted - 1);
    else if (e.code === 'ArrowDown') this.highlight(this.highlighted + 1);
    else if (e.code === 'Enter' || e.code === 'NumpadEnter') this.pick(this.highlighted);
    else {
      const digit = /^(?:Digit|Numpad)([1-9])$/.exec(e.code);
      if (digit && Number(digit[1]) <= this.items.length) this.pick(Number(digit[1]) - 1);
    }
  };
}
