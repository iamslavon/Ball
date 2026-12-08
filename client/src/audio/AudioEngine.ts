import type { Disposable } from '../core/Disposable';

/** What a sound needs to plug into the mix. */
export interface AudioOutput {
  readonly context: BaseAudioContext;
  readonly output: AudioNode;
}

export interface AudioEngineConfig {
  readonly masterVolume: number;
}

/**
 * Owns the AudioContext and master volume.
 * - Starts on the first key/pointer press (browser autoplay policy).
 * - Suspended while muted or while the tab is hidden, so audio costs no CPU then.
 */
export class AudioEngine implements AudioOutput, Disposable {
  readonly context = new AudioContext();
  readonly output: GainNode;
  private unlocked = false;
  private muted = false;
  private paused = false;

  constructor(cfg: AudioEngineConfig, private readonly target: Window = window) {
    this.output = this.context.createGain();
    this.output.gain.value = cfg.masterVolume;
    this.output.connect(this.context.destination);

    target.addEventListener('keydown', this.unlock);
    target.addEventListener('pointerdown', this.unlock);
    document.addEventListener('visibilitychange', this.applyState);
  }

  get isMuted(): boolean {
    return this.muted;
  }

  /** Silence while the game is paused (menus); independent of the player's mute. */
  setPaused(paused: boolean): void {
    this.paused = paused;
    this.applyState();
  }

  toggleMute(): boolean {
    this.muted = !this.muted;
    this.applyState();
    return this.muted;
  }

  dispose(): void {
    this.removeUnlockListeners();
    document.removeEventListener('visibilitychange', this.applyState);
    void this.context.close();
  }

  private readonly unlock = (): void => {
    this.unlocked = true;
    this.removeUnlockListeners();
    this.applyState();
  };

  private readonly applyState = (): void => {
    if (this.muted || this.paused || document.hidden) void this.context.suspend();
    else if (this.unlocked) void this.context.resume();
  };

  private removeUnlockListeners(): void {
    this.target.removeEventListener('keydown', this.unlock);
    this.target.removeEventListener('pointerdown', this.unlock);
  }
}
