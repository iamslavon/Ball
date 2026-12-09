import type { SignedInSession } from './AccountApi';

/** Keeps the session between visits (localStorage), so the player stays signed in until the token expires. */
export class SessionStore {
  constructor(
    private readonly storage: Storage,
    private readonly key = 'ball.session',
  ) {}

  /** The stored session, or null if there is none or it has expired. */
  load(now = Date.now()): SignedInSession | null {
    try {
      const session = JSON.parse(this.storage.getItem(this.key) ?? 'null') as SignedInSession | null;
      if (session && Date.parse(session.expiresAt) > now) return session;
    } catch {
      // unreadable: treat as signed out
    }
    this.clear();
    return null;
  }

  save(session: SignedInSession): void {
    this.storage.setItem(this.key, JSON.stringify(session));
  }

  clear(): void {
    this.storage.removeItem(this.key);
  }
}
