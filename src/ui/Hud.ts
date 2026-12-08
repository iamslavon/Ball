import type { FrameUpdatable } from '../core/GameLoop';

/** Level name + live speed. Writes to the DOM only when a shown value changes. */
export class Hud implements FrameUpdatable {
  private readonly levelEl: HTMLDivElement;
  private readonly speedEl: HTMLDivElement;
  private shownKmh = -1;

  constructor(
    root: HTMLElement,
    private readonly speed: () => number, // m/s
    hint: string,
  ) {
    this.levelEl = root.appendChild(document.createElement('div'));
    this.speedEl = root.appendChild(document.createElement('div'));
    const hintEl = root.appendChild(document.createElement('div'));
    hintEl.className = 'hint';
    hintEl.textContent = hint;
  }

  setLevel(index: number, total: number, name: string): void {
    this.levelEl.textContent = `Level ${index + 1}/${total} — ${name}`;
  }

  frameUpdate(): void {
    const kmh = Math.round(this.speed() * 3.6);
    if (kmh === this.shownKmh) return;
    this.shownKmh = kmh;
    this.speedEl.textContent = `Speed: ${kmh} km/h`;
  }
}
