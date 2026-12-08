import type { FrameUpdatable } from '../core/GameLoop';
import type { RaceTimes } from '../gameplay/RaceTimer';
import { formatTime } from './formatTime';

/** Level name, race progress, race times and live speed. Writes to the DOM only when a shown value changes. */
export class Hud implements FrameUpdatable {
  private readonly levelEl: HTMLDivElement;
  private readonly raceEl: HTMLDivElement;
  private readonly timeEl: HTMLDivElement;
  private readonly lapsEl: HTMLDivElement;
  private readonly speedEl: HTMLDivElement;
  private shownKmh = -1;
  private shownTime = '';
  private shownLaps = -1;
  private showTimes = false;

  constructor(
    root: HTMLElement,
    private readonly speed: () => number, // m/s
    private readonly times: RaceTimes,
    hint: string,
  ) {
    this.levelEl = root.appendChild(document.createElement('div'));
    this.raceEl = root.appendChild(document.createElement('div'));
    this.timeEl = root.appendChild(document.createElement('div'));
    this.lapsEl = root.appendChild(document.createElement('div'));
    this.speedEl = root.appendChild(document.createElement('div'));
    const hintEl = root.appendChild(document.createElement('div'));
    hintEl.className = 'hint';
    hintEl.textContent = hint;
  }

  setLevel(index: number, total: number, name: string): void {
    this.levelEl.textContent = `Level ${index + 1}/${total} — ${name}`;
  }

  setRace(lap: number, laps: number, nextGate: number, gates: number, finished: boolean): void {
    this.showTimes = true;
    this.raceEl.textContent = finished ? `Lap ${laps}/${laps} — finished` : `Lap ${lap}/${laps} · Gate ${nextGate + 1}/${gates}`;
  }

  clearRace(): void {
    this.showTimes = false;
    this.raceEl.textContent = this.timeEl.textContent = this.lapsEl.textContent = '';
    this.shownTime = '';
    this.shownLaps = -1;
  }

  frameUpdate(): void {
    if (this.showTimes) this.updateTimes();
    const kmh = Math.round(this.speed() * 3.6);
    if (kmh === this.shownKmh) return;
    this.shownKmh = kmh;
    this.speedEl.textContent = `Speed: ${kmh} km/h`;
  }

  private updateTimes(): void {
    const t = this.times;
    const text = `Time ${formatTime(t.total)} · Lap ${formatTime(t.running || !t.laps.length ? t.currentLap : t.laps[t.laps.length - 1])}`;
    if (text !== this.shownTime) {
      this.shownTime = text;
      this.timeEl.textContent = text;
    }
    if (t.laps.length !== this.shownLaps) {
      this.shownLaps = t.laps.length;
      this.lapsEl.textContent = t.laps.map((s, i) => `L${i + 1} ${formatTime(s)}`).join(' · ');
    }
  }
}
