import type { GateDoc, Selection } from '../model/TrackDoc';
import { h } from './dom';

export interface GateListActions {
  onSelect(index: number): void;
  /** Move a gate to another place in the order (never to or from 0, the start/finish). */
  onMove(from: number, to: number): void;
}

/** Gates in pass order. Drag a gate to change the order; the start/finish gate stays first. */
export class GateList {
  private dragFrom = -1;

  constructor(
    private readonly root: HTMLElement,
    private readonly actions: GateListActions,
  ) {}

  show(gates: readonly GateDoc[], selection: Selection | null): void {
    const list = h('ol', { class: 'gates' });
    gates.forEach((_, i) => {
      const selected = selection?.kind === 'gate' && selection.index === i;
      const item = h('li', { class: selected ? 'selected' : '' }, h('span', { class: 'num' }, i === 0 ? 'S' : String(i)), i === 0 ? 'Start/finish' : `Gate ${i}`);
      item.addEventListener('click', () => this.actions.onSelect(i));
      if (i > 0) {
        item.draggable = true;
        item.addEventListener('dragstart', (e) => {
          this.dragFrom = i;
          e.dataTransfer?.setData('text/plain', String(i));
        });
        item.addEventListener('dragover', (e) => {
          if (this.dragFrom < 1) return;
          e.preventDefault();
          item.classList.add('drop');
        });
        item.addEventListener('dragleave', () => item.classList.remove('drop'));
        item.addEventListener('drop', (e) => {
          e.preventDefault();
          this.actions.onMove(this.dragFrom, i);
          this.dragFrom = -1;
        });
      }
      list.append(item);
    });
    const hint = gates.length ? 'Drag to change the order' : 'Place a start/finish and gates';
    this.root.replaceChildren(h('h3', {}, `Gates (${gates.length})`), list, h('p', { class: 'hint' }, hint));
  }
}
