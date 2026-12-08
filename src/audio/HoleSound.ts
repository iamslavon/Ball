import type { AudioOutput } from './AudioEngine';
import { playNoiseBurst, playTone } from './synth';

export interface HoleSoundConfig {
  readonly clunkGain: number; // low thump + knock of the ball hitting the cup
  readonly ringGain: number; // short hollow ring of the cup
  readonly chimeGain: number; // reward notes; 0 = off
  readonly chimeNotes: readonly number[]; // Hz, played in sequence
  readonly chimeDelay: number; // s after the clunk
  readonly chimeSpacing: number; // s between notes
}

/** Ball drops into the cup: hollow clunk, then a short chime. */
export class HoleSound {
  constructor(
    private readonly out: AudioOutput,
    private readonly noise: AudioBuffer,
    private readonly cfg: HoleSoundConfig,
  ) {}

  play(): void {
    if (this.out.context.state !== 'running') return;
    const c = this.cfg;

    // Clunk: body thump (pitch drop) + contact knock + cup ring
    playTone(this.out, { from: 170, to: 55, duration: 0.18, gain: c.clunkGain });
    playNoiseBurst(this.out, { buffer: this.noise, filterFreq: 900, q: 3, duration: 0.06, gain: c.clunkGain * 0.6 });
    playTone(this.out, { type: 'triangle', from: 540, to: 500, duration: 0.25, gain: c.ringGain });

    if (c.chimeGain <= 0) return;
    c.chimeNotes.forEach((freq, i) =>
      playTone(this.out, {
        from: freq,
        duration: 0.22,
        gain: c.chimeGain,
        delay: c.chimeDelay + i * c.chimeSpacing,
      }),
    );
  }
}
