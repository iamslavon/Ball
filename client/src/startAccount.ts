/**
 * Composition root for the player account (sign-in with Google) and the best times that belong to it.
 * Separate from startGame so the game runs without it: the editor's test drive doesn't use it,
 * and the game works offline and for anonymous players.
 */
import { Account } from './account/Account';
import { AccountApi } from './account/AccountApi';
import { GoogleSignIn } from './account/GoogleSignIn';
import { SessionStore } from './account/SessionStore';
import { GameConfig as cfg } from './config/GameConfig';
import { LeaderboardApi } from './results/LeaderboardApi';
import { BestTimeTracker } from './results/BestTimeTracker';
import type { GameHandle } from './startGame';
import { AccountPanel } from './ui/AccountPanel';
import { BestTimeLabel } from './ui/BestTimeLabel';

export interface AccountSettings {
  /** Backend origin, e.g. https://api.example.com; '' = same origin (the dev server proxies /api). */
  readonly apiUrl: string;
  /** OAuth client ID from Google Cloud Console. */
  readonly googleClientId: string;
  readonly game: GameHandle;
  /** Backend track id of the level at an index. */
  readonly trackIdAt: (levelIndex: number) => number;
}

/** Shows the account panel on #account and the player's best time on #best-time. */
export function startAccount(settings: AccountSettings): Account {
  const el = (id: string) => document.getElementById(id)!;
  const account = new Account(new AccountApi(settings.apiUrl), new SessionStore(window.localStorage));
  const google = new GoogleSignIn(settings.googleClientId, (idToken) => void account.signInWithGoogle(idToken));
  account.events.on('changed', (profile) => {
    if (!profile) google.forget();
  });
  new AccountPanel(el('account'), account, (parent) => google.renderButton(parent), cfg.account.nickname);

  const label = new BestTimeLabel(el('best-time'));
  const bestTimes = new BestTimeTracker(new LeaderboardApi(settings.apiUrl), account, settings.trackIdAt, settings.game);
  bestTimes.events.on('changed', (state) => label.show(state));

  void account.refresh();
  return account;
}
