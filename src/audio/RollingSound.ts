import type { Disposable } from '../core/Disposable';
import type { FrameUpdatable } from '../core/GameLoop';
import type { AudioOutput } from './AudioEngine';

/** Anything that rolls. Speed in m/s; `grounded` = touching a surface. */
export interface RollingSource {
  readonly rollingSpeed: number;
  readonly grounded: boolean;
}

export interface RollingSoundConfig {
  readonly fullSpeed: number; // m/s at which the sound is at full level/brightness
  readonly maxGain: number;
  readonly minFreq: number; // Hz, "texture" band at low speed
  readonly maxFreq: number; // Hz, at full speed
  readonly rumbleCutoff: number; // Hz, low body of the sound
  readonly textureGain: number; // texture (grit) level relative to rumble
  readonly revolutionWobble: number; // 0..1, loudness bump once per revolution
  readonly smoothing: number; // s, how fast parameters follow speed
}

/**
 * Synthesized rolling, two layers:
 *   rumble  — brown noise → lowpass                — the weight of the ball
 *   texture — white noise → bandpass (rises with speed) — surface grit
 * Both go through a gain that follows speed and is gently modulated once per
 * revolution of the ball. Silent while airborne.
 *
 *   brown ── lowpass ──────────────┐
 *   white ── bandpass ── tex gain ─┴─ level (gain) ── output
 *                                        ▲
 *                             lfo ── wobble depth
 */
export class RollingSound implements FrameUpdatable, Disposable {
  private readonly sources: AudioScheduledSourceNode[];
  private readonly lfo: OscillatorNode;
  private readonly texture: BiquadFilterNode;
  private readonly level: GainNode;
  private readonly wobble: GainNode;
  private readonly nodes: AudioNode[];

  constructor(
    private readonly out: AudioOutput,
    noise: { readonly brown: AudioBuffer; readonly white: AudioBuffer },
    private readonly source: RollingSource,
    private readonly cfg: RollingSoundConfig,
    private readonly radius: number,
  ) {
    const ctx = out.context;

    const brown = new AudioBufferSourceNode(ctx, { buffer: noise.brown, loop: true });
    const white = new AudioBufferSourceNode(ctx, { buffer: noise.white, loop: true });
    const textureGain = new GainNode(ctx, { gain: cfg.textureGain });
    const rumble = new BiquadFilterNode(ctx, { type: 'lowpass', frequency: cfg.rumbleCutoff, Q: 0.7 });
    this.texture = new BiquadFilterNode(ctx, { type: 'bandpass', frequency: cfg.minFreq, Q: 0.9 });
    this.level = new GainNode(ctx, { gain: 0 });
    this.lfo = new OscillatorNode(ctx, { type: 'sine', frequency: 1 });
    this.wobble = new GainNode(ctx, { gain: 0 });

    brown.connect(rumble).connect(this.level);
    white.connect(this.texture).connect(textureGain).connect(this.level);
    this.lfo.connect(this.wobble).connect(this.level.gain); // adds to the base gain
    this.level.connect(out.output);

    this.sources = [brown, white, this.lfo];
    this.nodes = [brown, white, rumble, this.texture, textureGain, this.level, this.lfo, this.wobble];
    for (const s of this.sources) s.start();
  }

  frameUpdate(): void {
    const ctx = this.out.context;
    if (ctx.state !== 'running') return; // muted / hidden / not unlocked → no work

    const { rollingSpeed: v, grounded } = this.source;
    const t = Math.min(v / this.cfg.fullSpeed, 1);
    const gain = grounded && t > 0.01 ? this.cfg.maxGain * Math.pow(t, 0.7) : 0;

    const now = ctx.currentTime;
    const tau = this.cfg.smoothing;
    this.level.gain.setTargetAtTime(gain, now, tau);
    this.wobble.gain.setTargetAtTime(gain * this.cfg.revolutionWobble, now, tau);
    this.texture.frequency.setTargetAtTime(this.cfg.minFreq + (this.cfg.maxFreq - this.cfg.minFreq) * t, now, tau);
    this.lfo.frequency.setTargetAtTime(Math.max(v / (2 * Math.PI * this.radius), 0.1), now, tau);
  }

  dispose(): void {
    for (const s of this.sources) s.stop();
    for (const n of this.nodes) n.disconnect();
  }
}
