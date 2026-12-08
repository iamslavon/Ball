import type { AdminTrackSummary } from '../api/TracksApi';
import { h } from './dom';

export interface OpenChoice {
  readonly builtIn?: number;
  readonly stored?: number;
}

/** Modal list of tracks to open: built-in ones and the ones stored on the server. */
export class OpenDialog {
  constructor(private readonly root: HTMLElement) {}

  /** Shows the dialog; `stored` may still be loading (or fail with a message). */
  show(builtIn: readonly string[], stored: Promise<readonly AdminTrackSummary[]>, onPick: (choice: OpenChoice) => void): void {
    const close = () => this.root.classList.remove('visible');
    const pick = (c: OpenChoice) => {
      close();
      onPick(c);
    };
    const storedList = h('ul', {}, h('li', { class: 'hint' }, 'Loading…'));
    const builtInList = h('ul');
    builtIn.forEach((name, i) => {
      const b = h('button', {}, name);
      b.addEventListener('click', () => pick({ builtIn: i }));
      builtInList.append(h('li', {}, b));
    });
    const cancel = h('button', { class: 'secondary' }, 'Cancel');
    cancel.addEventListener('click', close);
    this.root.replaceChildren(
      h('div', { class: 'panel' }, h('h3', {}, 'Open track'), h('h4', {}, 'On the server'), storedList, h('h4', {}, 'Built-in (as a template)'), builtInList, cancel),
    );
    this.root.classList.add('visible');

    stored.then(
      (tracks) => {
        if (!tracks.length) return storedList.replaceChildren(h('li', { class: 'hint' }, 'No saved tracks yet'));
        storedList.replaceChildren(
          ...tracks.map((t) => {
            const b = h('button', {}, t.name, h('span', { class: t.isPublished ? 'badge published' : 'badge' }, t.isPublished ? 'published' : 'draft'));
            b.addEventListener('click', () => pick({ stored: t.id }));
            return h('li', {}, b);
          }),
        );
      },
      (e: Error) => storedList.replaceChildren(h('li', { class: 'hint error' }, e.message)),
    );
  }
}
