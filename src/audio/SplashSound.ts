import type { AudioOutput } from './AudioEngine';
import { playNoiseBurst, playTone } from './synth';

export interface SplashSoundConfig {
  readonly gain: number;
  readonly fullSpeed: number; // m/s impact at which the splash is at full volume and size
  readonly bubbles: number; // bubble count at full speed (fewer for soft entries)
  readonly bubbleFreq: readonly [number, number]; // Hz range; big splashes lean low
  readonly bubbleSpread: number; // s, how long bubbles keep coming at full speed
}

/**
 * Procedural water splash:
 *   slap    — very short low-passed noise: the impact
 *   wash    — noise sweeping down: water thrown around
 *   bubbles — many tiny sine "bloops" that rise in pitch (Minnaert resonance
 *             of air pockets) — this is what makes it sound like water
 */
export class SplashSound {
  constructor(
    private readonly out: AudioOutput,
    private readonly noise: AudioBuffer,
    private readonly cfg: SplashSoundConfig,
  ) {}

  play(impactSpeed: number): void {
    if (this.out.context.state !== 'running') return;
    const c = this.cfg;
    const k = Math.min(impactSpeed / c.fullSpeed, 1);
    const g = c.gain * (0.35 + 0.65 * k);

    playNoiseBurst(this.out, { buffer: this.noise, filterFreq: 900, q: 0.7, duration: 0.05, gain: g * 0.9 });
    playNoiseBurst(this.out, {
      buffer: this.noise,
      filterFreq: 2600,
      filterTo: 500,
      q: 0.5,
      duration: 0.22 + 0.25 * k,
      gain: g * 0.45,
      delay: 0.01,
    });

    const [fMin, fMax] = c.bubbleFreq;
    const n = Math.round(c.bubbles * (0.35 + 0.65 * k));
    const spread = c.bubbleSpread * (0.5 + 0.5 * k);
    for (let i = 0; i < n; i++) {
      const t = 0.01 + Math.random() ** 2 * spread; // most bubbles right after impact
      const size = Math.random() ** (1 + k); // big splash → more big (low) bubbles
      const f = fMax - (fMax - fMin) * size;
      playTone(this.out, {
        from: f,
        to: f * (1.25 + 0.5 * Math.random()), // bubbles chirp upward
        duration: 0.02 + 0.07 * Math.random(),
        gain: g * (0.06 + 0.14 * Math.random()) * (1 - (t / (spread + 0.05)) * 0.6),
        delay: t,
      });
    }
  }
}
