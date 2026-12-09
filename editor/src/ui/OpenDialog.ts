import type { AdminTrackSummary } from '../api/TracksApi';
import { h } from './dom';

/** Modal list of the tracks stored on the server. */
export class OpenDialog {
  constructor(private readonly root: HTMLElement) {}

  /** Shows the dialog; `stored` may still be loading (or fail with a message). `onPick` gets the chosen track's id. */
  show(stored: Promise<readonly AdminTrackSummary[]>, onPick: (id: number) => void): void {
    const close = () => this.root.classList.remove('visible');
    const pick = (id: number) => {
      close();
      onPick(id);
    };
    const storedList = h('ul', {}, h('li', { class: 'hint' }, 'Loading…'));
    const cancel = h('button', { class: 'secondary' }, 'Cancel');
    cancel.addEventListener('click', close);
    this.root.replaceChildren(h('div', { class: 'panel' }, h('h3', {}, 'Open track'), storedList, cancel));
    this.root.classList.add('visible');

    stored.then(
      (tracks) => {
        if (!tracks.length) return storedList.replaceChildren(h('li', { class: 'hint' }, 'No saved tracks yet'));
        storedList.replaceChildren(
          ...tracks.map((t) => {
            const b = h('button', {}, t.name, h('span', { class: t.isPublished ? 'badge published' : 'badge' }, t.isPublished ? 'published' : 'draft'));
            b.addEventListener('click', () => pick(t.id));
            return h('li', {}, b);
          }),
        );
      },
      (e: Error) => storedList.replaceChildren(h('li', { class: 'hint error' }, e.message)),
    );
  }
}
