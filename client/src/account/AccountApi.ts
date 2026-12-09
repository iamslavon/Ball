/** The signed-in player as the backend shows them: Google name and the nickname others see. */
export interface UserProfile {
  readonly id: number;
  readonly name: string;
  readonly nickname: string;
}

/** What signing in gives: the app's own access token (sent as a bearer token) and who it belongs to. */
export interface SignedInSession {
  readonly accessToken: string;
  readonly expiresAt: string;
  readonly user: UserProfile;
}

/** A request the backend refused (status 0 = server unreachable), with a message for the player. */
export class AccountApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

/** The backend's account endpoints: `/api/auth/google` and `/api/me`. */
export class AccountApi {
  constructor(private readonly baseUrl: string) {}

  /** Exchanges a Google ID token for the app's own session. */
  signInWithGoogle(idToken: string): Promise<SignedInSession> {
    return this.request('POST', '/api/auth/google', null, { idToken });
  }

  getProfile(accessToken: string): Promise<UserProfile> {
    return this.request('GET', '/api/me', accessToken);
  }

  changeNickname(accessToken: string, nickname: string): Promise<UserProfile> {
    return this.request('PUT', '/api/me/nickname', accessToken, { nickname });
  }

  private async request<T>(method: string, path: string, accessToken: string | null, body?: unknown): Promise<T> {
    const headers: Record<string, string> = {};
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
    let response: Response;
    try {
      response = await fetch(this.baseUrl + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
    } catch {
      throw new AccountApiError(0, 'Server unreachable');
    }
    if (response.ok) return (await response.json()) as T;
    throw new AccountApiError(response.status, await AccountApi.message(response));
  }

  private static async message(r: Response): Promise<string> {
    if (r.status === 401) return 'Signed out. Please sign in again.';
    if (r.status >= 500) return `Server error (${r.status})`;
    try {
      const problem = (await r.json()) as { title?: string; detail?: string };
      return problem.detail || problem.title || `Error ${r.status}`;
    } catch {
      return `Error ${r.status}`;
    }
  }
}
