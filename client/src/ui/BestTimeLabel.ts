import type { BestTimeState } from '../results/BestTimeTracker';
import { formatTime } from './formatTime';

/** "Your best: 1:01.23" under the account panel; "New best!" right after beating it. */
export class BestTimeLabel {
  constructor(private readonly root: HTMLElement) {}

  show(state: BestTimeState): void {
    this.root.classList.toggle('new', state.kind === 'best' && state.isNew);
    this.root.textContent =
      state.kind === 'hidden' ? '' :
      state.kind === 'none' ? 'Your best: —' :
      `${state.isNew ? 'New best!' : 'Your best:'} ${formatTime(state.timeMs / 1000)}`;
  }
}
