import type { AudioOutput } from './AudioEngine';

/**
 * One-shot sound primitives. Each call builds a tiny node graph that plays
 * once and disconnects itself when done (Web Audio source nodes are single-use).
 */

export interface ToneOptions {
  readonly type?: OscillatorType;
  readonly from: number; // Hz at start
  readonly to?: number; // Hz at end (pitch glide); defaults to `from`
  readonly duration: number; // s
  readonly gain: number;
  readonly delay?: number; // s from now
}

export interface NoiseBurstOptions {
  readonly buffer: AudioBuffer;
  readonly filterFreq: number; // Hz, bandpass center
  readonly filterTo?: number; // Hz at the end (sweep); defaults to `filterFreq`
  readonly q?: number;
  readonly duration: number; // s
  readonly gain: number;
  readonly delay?: number; // s from now
}

export function playTone(out: AudioOutput, o: ToneOptions): void {
  const ctx = out.context;
  const at = ctx.currentTime + (o.delay ?? 0);
  const osc = new OscillatorNode(ctx, { type: o.type ?? 'sine', frequency: o.from });
  if (o.to !== undefined && o.to !== o.from) osc.frequency.exponentialRampToValueAtTime(o.to, at + o.duration);
  const env = envelope(ctx, at, o.duration, o.gain);
  osc.connect(env);
  osc.start(at);
  finish(osc, [osc, env], out, env, at, o.duration);
}

export function playNoiseBurst(out: AudioOutput, o: NoiseBurstOptions): void {
  const ctx = out.context;
  const at = ctx.currentTime + (o.delay ?? 0);
  const src = new AudioBufferSourceNode(ctx, { buffer: o.buffer });
  const filter = new BiquadFilterNode(ctx, { type: 'bandpass', frequency: o.filterFreq, Q: o.q ?? 1 });
  if (o.filterTo !== undefined && o.filterTo !== o.filterFreq) {
    filter.frequency.setValueAtTime(o.filterFreq, at);
    filter.frequency.exponentialRampToValueAtTime(o.filterTo, at + o.duration);
  }
  // Random offset so repeated bursts don't sound identical
  const offset = Math.random() * Math.max(o.buffer.duration - o.duration, 0);
  src.connect(filter);
  const env = envelope(ctx, at, o.duration, o.gain);
  filter.connect(env);
  src.start(at, offset);
  finish(src, [src, filter, env], out, env, at, o.duration);
}

/** Near-instant attack, exponential decay. */
function envelope(ctx: BaseAudioContext, at: number, duration: number, peak: number): GainNode {
  const g = new GainNode(ctx, { gain: 0 });
  g.gain.setValueAtTime(0, at);
  g.gain.linearRampToValueAtTime(peak, at + 0.004);
  g.gain.exponentialRampToValueAtTime(0.0001, at + duration);
  return g;
}

/** Route to output, schedule stop, free the nodes when done. */
function finish(
  src: AudioScheduledSourceNode,
  nodes: AudioNode[],
  out: AudioOutput,
  last: AudioNode,
  at: number,
  duration: number,
): void {
  last.connect(out.output);
  src.stop(at + duration + 0.02);
  src.onended = () => nodes.forEach((n) => n.disconnect());
}
