import { EventBus } from '../core/EventBus';
import { AccountApiError, type AccountApi, type SignedInSession, type UserProfile } from './AccountApi';
import type { SessionStore } from './SessionStore';

export interface AccountEvents {
  /** Signed in, signed out, or the profile changed. `null` = signed out. */
  changed: UserProfile | null;
  /** Something failed; a message for the player. */
  error: string;
}

/** What the UI needs from the account. */
export interface AccountState {
  readonly profile: UserProfile | null;
  readonly events: EventBus<AccountEvents>;
  rename(nickname: string): Promise<boolean>;
  signOut(): void;
}

/**
 * The player's account: signed in or anonymous. Playing never needs it; it exists so things like saved times can belong to someone.
 * Keeps the session between visits and signs out when the backend no longer accepts the token.
 */
export class Account implements AccountState {
  readonly events = new EventBus<AccountEvents>();
  private session: SignedInSession | null;

  constructor(
    private readonly api: AccountApi,
    private readonly store: SessionStore,
  ) {
    this.session = store.load();
  }

  get profile(): UserProfile | null {
    return this.session?.user ?? null;
  }

  /** The access token for requests that need a signed-in player, or null when anonymous. */
  get accessToken(): string | null {
    return this.session?.accessToken ?? null;
  }

  /** Re-reads the profile of a session kept from an earlier visit (the nickname may have changed elsewhere). */
  async refresh(): Promise<void> {
    if (!this.session) return;
    try {
      this.update(await this.api.getProfile(this.session.accessToken));
    } catch (e) {
      this.fail(e, false);
    }
  }

  async signInWithGoogle(idToken: string): Promise<void> {
    try {
      this.session = await this.api.signInWithGoogle(idToken);
      this.store.save(this.session);
      this.events.emit('changed', this.session.user);
    } catch (e) {
      this.fail(e, true);
    }
  }

  async rename(nickname: string): Promise<boolean> {
    if (!this.session) return false;
    try {
      this.update(await this.api.changeNickname(this.session.accessToken, nickname));
      return true;
    } catch (e) {
      this.fail(e, true);
      return false;
    }
  }

  signOut(): void {
    if (!this.session) return;
    this.session = null;
    this.store.clear();
    this.events.emit('changed', null);
  }

  private update(user: UserProfile): void {
    if (!this.session) return;
    this.session = { ...this.session, user };
    this.store.save(this.session);
    this.events.emit('changed', user);
  }

  /** 401 = the token is no longer accepted: sign out. Other failures keep the session. */
  private fail(e: unknown, report: boolean): void {
    if (e instanceof AccountApiError && e.status === 401) this.signOut();
    if (report) this.events.emit('error', e instanceof Error ? e.message : 'Something went wrong');
  }
}
