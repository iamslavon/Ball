import type { LevelDef } from '@shared/levels/LevelDef';
import { h } from './dom';

/** Where play.html picks up the track to drive. */
export const PLAY_TRACK_KEY = 'ball-editor:play-track';

/** Test drive: the game page (play.html, the game's own code) in a full-screen frame over the editor. */
export class PlayOverlay {
  private frame: HTMLIFrameElement | null = null;

  constructor(
    private readonly root: HTMLElement,
    private readonly onClose: () => void,
  ) {
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.frame) this.close();
    });
  }

  get open(): boolean {
    return this.frame !== null;
  }

  show(def: LevelDef): void {
    sessionStorage.setItem(PLAY_TRACK_KEY, JSON.stringify(def));
    this.frame = h('iframe', { src: `${import.meta.env.BASE_URL}play.html`, title: 'Test drive' });
    const close = h('button', { class: 'close', title: 'Back to the editor (Esc)' }, '✕ Editor');
    close.addEventListener('click', () => this.close());
    this.root.replaceChildren(this.frame, close);
    this.root.classList.add('visible');
    this.frame.addEventListener('load', () => this.frame?.contentWindow?.focus());
    this.frame.focus();
  }

  close(): void {
    if (!this.frame) return;
    this.root.replaceChildren(); // removing the frame stops the game and frees everything
    this.root.classList.remove('visible');
    this.frame = null;
    this.onClose();
  }
}
