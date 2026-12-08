import type { LevelDef } from '@shared/levels/LevelDef';

/** Shows the tracks the editor can open. Placeholder until the editor canvas exists. */
export class TrackList {
  constructor(private readonly root: HTMLElement) {}

  show(tracks: readonly LevelDef[]): void {
    const list = document.createElement('ul');
    for (const track of tracks) {
      const item = document.createElement('li');
      item.textContent = `${track.name}: ${track.gates.length} gates, ${track.platforms.length} platforms`;
      list.append(item);
    }
    this.root.replaceChildren(list);
  }
}
