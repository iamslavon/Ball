import { formatTime } from './formatTime';

export interface FinishResult {
  readonly track: string;
  /** Race time, seconds. */
  readonly time: number;
  /** Lap times, seconds. */
  readonly laps: readonly number[];
  /** The player's best on this track before this race, seconds; undefined = first finish. */
  readonly previousBest: number | undefined;
  readonly averageKmh: number;
}

export interface FinishPanelHandlers {
  onRestart(): void;
  onTracks(): void;
}

/** "Finish" card after a race: time, delta to the personal best, best lap, average speed, lap times; Restart and Tracks buttons. */
export class FinishPanel {
  private readonly card: HTMLDivElement;
  private readonly buttons: HTMLDivElement;
  private timer = 0;

  constructor(
    private readonly root: HTMLElement,
    handlers: FinishPanelHandlers,
    /** Key names shown on the buttons; null on devices without a keyboard. */
    keys: { readonly restart: string; readonly tracks: string } | null,
  ) {
    this.card = root.appendChild(document.createElement('div'));
    this.card.className = 'card';
    const buttons = (this.buttons = document.createElement('div'));
    buttons.className = 'buttons';
    const button = (label: string, key: string | undefined, primary: boolean, onClick: () => void) => {
      const b = buttons.appendChild(document.createElement('button'));
      b.className = primary ? 'primary' : '';
      b.textContent = label;
      if (key) b.appendChild(document.createElement('kbd')).textContent = key;
      b.addEventListener('click', () => {
        b.blur();
        onClick();
      });
    };
    button('Restart', keys?.restart, true, () => handlers.onRestart());
    button('Tracks', keys?.tracks, false, () => handlers.onTracks());
  }

  show(result: FinishResult, delayMs = 0): void {
    this.hide();
    const reveal = () => {
      this.render(result);
      this.root.classList.add('visible');
    };
    if (delayMs > 0) this.timer = window.setTimeout(reveal, delayMs);
    else reveal();
  }

  hide(): void {
    window.clearTimeout(this.timer);
    this.root.classList.remove('visible');
  }

  private render(r: FinishResult): void {
    const best = r.previousBest === undefined ? r.time : Math.min(r.previousBest, r.time);
    const bestLap = r.laps.length ? Math.min(...r.laps) : undefined;
    const delta = r.previousBest === undefined ? null : r.time - r.previousBest;

    const el = (tag: string, className: string, text = '') => {
      const e = document.createElement(tag);
      e.className = className;
      e.textContent = text;
      return e;
    };
    const parts: HTMLElement[] = [el('div', 'label', 'Finish'), el('div', 'track', r.track), el('div', 'time', formatTime(r.time))];

    if (delta === null) parts.push(el('div', 'delta new', 'First finish on this track'));
    else if (delta < 0) parts.push(el('div', 'delta new', `−${formatGap(-delta)} · New personal best!`));
    else if (delta === 0) parts.push(el('div', 'delta', 'Equals your best'));
    else parts.push(el('div', 'delta worse', `+${formatGap(delta)} vs your best`));

    const stats = el('dl', 'stats');
    const stat = (name: string, value: string) => {
      const box = stats.appendChild(document.createElement('div'));
      box.appendChild(document.createElement('dt')).textContent = name;
      box.appendChild(document.createElement('dd')).textContent = value;
    };
    stat('Best lap', bestLap === undefined ? '—' : formatTime(bestLap));
    stat('Your best', formatTime(best));
    stat('Avg speed', `${Math.round(r.averageKmh)} km/h`);
    parts.push(stats);

    if (r.laps.length > 1) {
      const laps = el('ol', 'laps');
      r.laps.forEach((s, i) => {
        const li = laps.appendChild(document.createElement('li'));
        li.innerHTML = `<span>Lap ${i + 1}</span>${formatTime(s)}`;
        if (s === bestLap) li.className = 'best';
      });
      parts.push(laps);
    }
    this.card.replaceChildren(...parts, this.buttons);
  }
}

/** A time difference: "0.53" under a minute, "1:02.10" above. */
function formatGap(seconds: number): string {
  return seconds < 60 ? (Math.floor(seconds * 100) / 100).toFixed(2) : formatTime(seconds);
}
