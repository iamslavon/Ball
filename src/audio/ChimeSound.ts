import type { AudioOutput } from './AudioEngine';
import { playTone } from './synth';

export interface ChimeSoundConfig {
  readonly gain: number;
  readonly notes: readonly number[]; // Hz, played in sequence
  readonly spacing: number; // s between notes
}

/** A few short notes in a row (gate passed, lap done, race won). */
export class ChimeSound {
  constructor(
    private readonly out: AudioOutput,
    private readonly cfg: ChimeSoundConfig,
  ) {}

  play(): void {
    if (this.out.context.state !== 'running' || this.cfg.gain <= 0) return;
    this.cfg.notes.forEach((freq, i) =>
      playTone(this.out, { from: freq, duration: 0.22, gain: this.cfg.gain, delay: i * this.cfg.spacing }),
    );
  }
}
