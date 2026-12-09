import type { Account } from '../account/Account';
import type { EventBus } from '../core/EventBus';
import type { GameEvents } from '../gameplay/GameSession';
import type { LeaderboardApi } from './LeaderboardApi';

/** The parts of the account this needs. */
export type SignedInPlayer = Pick<Account, 'accessToken' | 'profile' | 'events'>;

/** Where the player's best times go (the game's PersonalBests); seconds, by level index. */
export interface BestTimes {
  record(index: number, seconds: number): void;
  forget(): void;
}

/**
 * Keeps the game's personal bests in step with the leaderboard for the signed-in player: loads the saved
 * times on all tracks (on sign-in and whenever a track starts, in case they changed on another device) and
 * reports each finished race (the backend keeps only the player's best).
 */
export class LeaderboardSync {
  private request = 0; // answers for an earlier player are dropped
  private playerId: number | null = null;

  constructor(
    private readonly api: LeaderboardApi,
    private readonly player: SignedInPlayer,
    /** Backend track id of each level, by level index. */
    private readonly trackIds: readonly number[],
    game: { readonly events: Pick<EventBus<GameEvents>, 'on'> },
    private readonly bests: BestTimes,
  ) {
    this.playerId = player.profile?.id ?? null;
    game.events.on('levelStarted', () => void this.load());
    game.events.on('raceFinished', ({ index, time }) => void this.submit(index, time));
    player.events.on('changed', (profile) => {
      const id = profile?.id ?? null;
      if (id === this.playerId) return; // e.g. only the nickname changed
      // Signing in keeps this visit's times (they become the player's); signing out or switching players drops them
      if (this.playerId !== null) this.bests.forget();
      this.playerId = id;
      this.request++;
      void this.load();
    });
    void this.load();
  }

  private async load(): Promise<void> {
    const token = this.player.accessToken;
    if (!token) return;
    const request = this.request;
    try {
      const times = await this.api.myTimes(token);
      if (request !== this.request) return;
      for (const t of times) {
        const index = this.trackIds.indexOf(t.trackId);
        if (index >= 0) this.bests.record(index, t.timeMs / 1000);
      }
    } catch (e) {
      console.warn('Could not load the best times', e);
    }
  }

  private async submit(index: number, seconds: number): Promise<void> {
    const token = this.player.accessToken;
    if (!token) return;
    const request = this.request;
    try {
      const result = await this.api.submit(token, this.trackIds[index], Math.round(seconds * 1000));
      if (request === this.request) this.bests.record(index, result.trackTime.timeMs / 1000);
    } catch (e) {
      console.warn('Could not save the race time', e);
    }
  }
}
