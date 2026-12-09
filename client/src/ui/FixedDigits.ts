/**
 * Text whose characters sit in fixed-width cells, so fast-changing numbers (a running clock) don't jitter
 * even in fonts whose digits differ in width. Rewrites only the cells whose character changed.
 */
export class FixedDigits {
  private readonly cells: HTMLSpanElement[] = [];
  private shown = '';

  constructor(private readonly root: HTMLElement) {
    root.classList.add('fixed-digits');
  }

  set(text: string): void {
    if (text === this.shown) return;
    while (this.cells.length < text.length) this.cells.push(this.root.appendChild(document.createElement('span')));
    while (this.cells.length > text.length) this.cells.pop()!.remove();
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (c === this.shown[i]) continue;
      const cell = this.cells[i];
      cell.textContent = c;
      cell.className = c >= '0' && c <= '9' ? 'd' : 's'; // digit or separator (":", ".")
    }
    this.shown = text;
  }
}
