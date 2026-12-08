import type { GateSensor } from '../../entities/Gate';
import type { RigidBodyLike } from '../../physics/RigidBodyLike';
import type { LevelOutcome, LevelRule } from './LevelRule';

export interface RaceProgress {
  /** Current lap, 1-based (stays at `laps` once finished). */
  readonly lap: number;
  readonly laps: number;
  /** Index of the gate to pass next. */
  readonly nextGate: number;
  readonly gates: number;
  readonly finished: boolean;
}

export interface RaceListener {
  /** `passedGate` is the gate just passed, or null on (re)start. */
  onRaceProgress(progress: RaceProgress, passedGate: number | null, lapCompleted: boolean): void;
}

/**
 * Win after `laps` laps through the gates, in order (either way through).
 * gates[0] is start/finish: the first pass starts lap 1, each later pass
 * completes a lap. A gate counts when the body's center crosses its line
 * between the posts and below the bar, in either direction (passing under or over a raised gate doesn't count). Other gates are ignored.
 */
export class LapRaceRule implements LevelRule {
  private next = 0;
  private lapsDone = 0;
  private started = false;
  private finished = false;
  private prevAlong = NaN; // NaN → no previous reading yet
  private readonly progress = { lap: 1, laps: 0, nextGate: 0, gates: 0, finished: false };

  constructor(
    private readonly gates: readonly GateSensor[],
    private readonly body: RigidBodyLike,
    private readonly laps: number,
    private readonly listener: RaceListener,
  ) {
    this.progress.laps = laps;
    this.progress.gates = gates.length;
  }

  reset(): void {
    this.next = 0;
    this.lapsDone = 0;
    this.started = false;
    this.finished = false;
    this.prevAlong = NaN;
    this.notify(null, false);
  }

  evaluate(): LevelOutcome | null {
    if (this.finished || this.gates.length === 0) return null;

    const gate = this.gates[this.next];
    const r = gate.sense(this.body.position);
    const crossed =
      !Number.isNaN(this.prevAlong) &&
      this.prevAlong < 0 !== r.along < 0 &&
      Math.abs(r.lateral) < gate.halfWidth &&
      r.rise > 0 &&
      r.rise < gate.height;
    this.prevAlong = r.along;
    if (!crossed) return null;

    const passed = this.next;
    let lapCompleted = false;
    if (passed === 0) {
      if (this.started) {
        this.lapsDone++;
        lapCompleted = true;
      }
      this.started = true;
    }
    this.finished = this.lapsDone >= this.laps;
    if (!this.finished) {
      this.next = (this.next + 1) % this.gates.length;
      this.prevAlong = this.gates[this.next].sense(this.body.position).along;
    }
    this.notify(passed, lapCompleted);
    return this.finished ? 'won' : null;
  }

  private notify(passed: number | null, lapCompleted: boolean): void {
    const p = this.progress;
    p.lap = Math.min(this.lapsDone + 1, this.laps);
    p.nextGate = this.next;
    p.finished = this.finished;
    this.listener.onRaceProgress(p, passed, lapCompleted);
  }
}
