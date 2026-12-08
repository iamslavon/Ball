export type LevelOutcome = 'won' | 'lost';

/** One win or lose condition. Add new conditions as new classes. */
export interface LevelRule {
  evaluate(): LevelOutcome | null;
}
