/**
 * The player's best race time per track (by level index), in seconds: finishes from this visit,
 * merged with the saved times the leaderboard sends for a signed-in player. Only a faster time replaces one.
 */
export class PersonalBests {
  private readonly times = new Map<number, number>();

  get(index: number): number | undefined {
    return this.times.get(index);
  }

  /** Returns true if `seconds` is the new best for the track. */
  record(index: number, seconds: number): boolean {
    const best = this.times.get(index);
    if (best !== undefined && best <= seconds) return false;
    this.times.set(index, seconds);
    return true;
  }

  /** Drops all times, e.g. when another player signs in. */
  forget(): void {
    this.times.clear();
  }
}
