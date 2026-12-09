import type { FrameUpdatable } from '../core/GameLoop';
import type { RaceTimes } from '../gameplay/RaceTimer';
import type { RaceProgress } from '../gameplay/rules/LapRaceRule';
import { FixedDigits } from './FixedDigits';
import { formatTime } from './formatTime';

/**
 * Race HUD, laid out like time-trial racers: track, lap and gate top-left, the race clock with the
 * current lap top-center, the speedometer bottom-left.
 * Writes to the DOM only when a shown value changes.
 */
export class Hud implements FrameUpdatable {
  private readonly trackEl: HTMLDivElement;
  private readonly lapEl: HTMLDivElement;
  private readonly gateEl: HTMLDivElement;
  private readonly clockEl: HTMLDivElement;
  private readonly total: FixedDigits;
  private readonly lapTime: FixedDigits;
  private readonly promptEl: HTMLDivElement;
  private readonly speedDigits: FixedDigits;
  private shownKmh = -1;
  private shownStarted = false;
  private showTimes = false;

  constructor(
    root: HTMLElement,
    private readonly speed: () => number, // m/s
    private readonly times: RaceTimes,
    startPrompt: string,
  ) {
    const add = <K extends keyof HTMLElementTagNameMap>(parent: HTMLElement, tag: K, className: string) => {
      const e = parent.appendChild(document.createElement(tag));
      e.className = className;
      return e;
    };
    const track = add(root, 'div', 'hud-track');
    this.trackEl = add(track, 'div', 'name');
    this.lapEl = add(track, 'div', 'lap');
    this.gateEl = add(track, 'div', 'gate');

    this.clockEl = add(root, 'div', 'hud-clock');
    this.total = new FixedDigits(add(this.clockEl, 'div', 'total'));
    const lapTime = add(this.clockEl, 'div', 'lap-time');
    add(lapTime, 'span', 'label').textContent = 'LAP';
    this.lapTime = new FixedDigits(add(lapTime, 'span', ''));
    this.promptEl = add(this.clockEl, 'div', 'prompt');
    this.promptEl.textContent = startPrompt;

    const speedo = add(root, 'div', 'hud-speed');
    this.speedDigits = new FixedDigits(add(speedo, 'b', ''));
    add(speedo, 'span', 'unit').textContent = 'km/h';
  }

  setTrack(name: string): void {
    this.trackEl.textContent = name;
  }

  setRace(p: RaceProgress): void {
    this.showTimes = true;
    this.clockEl.classList.add('visible');
    this.lapEl.innerHTML = `<small>LAP</small> ${p.lap}<small>/${p.laps}</small>`;
    this.gateEl.textContent = p.finished ? 'Finished' : `Gate ${p.nextGate + 1}/${p.gates}`;
  }

  clearRace(): void {
    this.showTimes = false;
    this.clockEl.classList.remove('visible');
    this.lapEl.textContent = this.gateEl.textContent = '';
  }

  frameUpdate(): void {
    if (this.showTimes) this.updateTimes();
    const kmh = Math.round(this.speed() * 3.6);
    if (kmh === this.shownKmh) return;
    this.shownKmh = kmh;
    this.speedDigits.set(String(kmh));
  }

  private updateTimes(): void {
    const t = this.times;
    this.total.set(formatTime(t.total)); // FixedDigits writes only what changed
    this.lapTime.set(formatTime(t.running || !t.laps.length ? t.currentLap : t.laps[t.laps.length - 1]));
    const started = t.running || t.laps.length > 0;
    if (started !== this.shownStarted) {
      this.shownStarted = started;
      this.clockEl.classList.toggle('started', started); // hides the "go through the start gate" prompt
    }
  }
}
