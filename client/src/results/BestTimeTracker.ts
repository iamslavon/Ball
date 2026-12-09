import type { Account } from '../account/Account';
import { EventBus } from '../core/EventBus';
import type { GameEvents } from '../gameplay/GameSession';
import type { BestTimesApi } from './BestTimesApi';

/** What to show for the current track. */
export type BestTimeState =
  | { readonly kind: 'hidden' } // anonymous, or the best time could not be loaded
  | { readonly kind: 'none' } // signed in, no finish yet
  | { readonly kind: 'best'; readonly timeMs: number; readonly isNew: boolean };

/** The parts of the account this needs. */
export type SignedInPlayer = Pick<Account, 'accessToken' | 'events'>;

/**
 * The signed-in player's best time on the track being played: loads it when a track starts and
 * reports each finished race to the backend, which keeps only the best.
 */
export class BestTimeTracker {
  readonly events = new EventBus<{ changed: BestTimeState }>();
  private levelIndex = -1;
  private request = 0; // answers for an earlier track or player are dropped

  constructor(
    private readonly api: BestTimesApi,
    private readonly player: SignedInPlayer,
    /** Backend track id of the level at an index. */
    private readonly trackIdAt: (levelIndex: number) => number,
    game: { readonly levelIndex: number; readonly events: Pick<EventBus<GameEvents>, 'on'> },
  ) {
    this.levelIndex = game.levelIndex; // the first level started before this existed
    game.events.on('levelStarted', ({ index }) => {
      this.levelIndex = index;
      void this.load();
    });
    game.events.on('raceFinished', ({ index, time }) => void this.submit(index, time));
    player.events.on('changed', () => void this.load());
    void this.load();
  }

  private async load(): Promise<void> {
    const request = ++this.request;
    const trackId = this.trackIdAt(this.levelIndex);
    const token = this.player.accessToken;
    if (!token) return this.show(request, { kind: 'hidden' });
    try {
      const best = await this.api.get(token, trackId);
      this.show(request, best ? { kind: 'best', timeMs: best.timeMs, isNew: false } : { kind: 'none' });
    } catch (e) {
      console.warn('Could not load the best time', e);
      this.show(request, { kind: 'hidden' });
    }
  }

  private async submit(levelIndex: number, seconds: number): Promise<void> {
    const trackId = this.trackIdAt(levelIndex);
    const token = this.player.accessToken;
    if (!token) return;
    const request = ++this.request;
    try {
      const result = await this.api.submit(token, trackId, Math.round(seconds * 1000));
      this.show(request, { kind: 'best', timeMs: result.best.timeMs, isNew: result.improved });
    } catch (e) {
      console.warn('Could not save the race time', e);
    }
  }

  private show(request: number, state: BestTimeState): void {
    if (request === this.request) this.events.emit('changed', state);
  }
}
