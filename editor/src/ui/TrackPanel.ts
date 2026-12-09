import type { TrackStatus } from '../model/TrackSession';
import { h } from './dom';

export interface TrackPanelActions {
  onRename(name: string): void;
  onNew(): void;
  onOpen(): void;
  onSave(): void;
  onPublish(): void;
  onExport(): void;
  onImport(file: File): void;
}

/** Track name, file actions and a status line. */
export class TrackPanel {
  private readonly name: HTMLInputElement;
  private readonly state: HTMLElement;
  private readonly message: HTMLElement;

  constructor(root: HTMLElement, actions: TrackPanelActions) {
    this.name = h('input', { type: 'text', maxlength: '100', placeholder: 'Track name' });
    this.name.addEventListener('change', () => {
      const v = this.name.value.trim();
      if (v) actions.onRename(v);
    });
    const button = (text: string, title: string, onClick: () => void, cls = '') => {
      const b = h('button', { title, class: cls }, text);
      b.addEventListener('click', onClick);
      return b;
    };
    const file = h('input', { type: 'file', accept: '.json,application/json', hidden: '' });
    file.addEventListener('change', () => {
      if (file.files?.[0]) actions.onImport(file.files[0]);
      file.value = '';
    });
    this.state = h('div', { class: 'state' });
    this.message = h('div', { class: 'message' });
    root.append(
      h('h3', {}, 'Track'),
      this.name,
      h(
        'div',
        { class: 'buttons' },
        button('New', 'Start from open water', actions.onNew),
        button('Open', 'Open a track saved on the server', actions.onOpen),
        button('Save', 'Ctrl+S', actions.onSave, 'primary'),
        button('Publish', 'Save and make this version the one players get', actions.onPublish),
        button('Export', 'Download as a JSON file', actions.onExport, 'secondary'),
        button('Import', 'Open a JSON file', () => file.click(), 'secondary'),
      ),
      file,
      this.state,
      this.message,
    );
  }

  show(name: string, s: TrackStatus): void {
    if (document.activeElement !== this.name) this.name.value = name;
    const where = s.id === null ? 'not saved' : s.published ? 'on the server, published' : 'on the server, draft';
    this.state.textContent = `${where}${s.dirty ? ' · unsaved changes' : ''}`;
    this.state.classList.toggle('dirty', s.dirty);
  }

  /** A short note under the buttons (result of the last action). */
  say(text: string, error = false): void {
    this.message.textContent = text;
    this.message.classList.toggle('error', error);
  }
}
