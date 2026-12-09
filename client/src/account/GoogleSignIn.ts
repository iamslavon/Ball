/** The part of Google Identity Services (https://developers.google.com/identity/gsi/web) this game uses. */
interface GoogleIdApi {
  initialize(config: { client_id: string; callback: (response: { credential: string }) => void; auto_select?: boolean }): void;
  renderButton(parent: HTMLElement, options: Record<string, string | number>): void;
  disableAutoSelect(): void;
}

declare global {
  interface Window {
    google?: { accounts: { id: GoogleIdApi } };
  }
}

const SCRIPT_URL = 'https://accounts.google.com/gsi/client?hl=en'; // hl: button language, to match the game's English UI

/**
 * "Sign in with Google" button. Google's script can only be loaded from Google (no npm package), so it is
 * fetched on first use. On sign-in it hands over Google's ID token, which only the backend can check.
 */
export class GoogleSignIn {
  private api: Promise<GoogleIdApi> | null = null;

  constructor(
    private readonly clientId: string,
    private readonly onIdToken: (idToken: string) => void,
  ) {}

  /** Draws Google's button into `parent` (replacing what is there). */
  async renderButton(parent: HTMLElement): Promise<void> {
    const api = await this.load();
    parent.replaceChildren();
    api.renderButton(parent, { type: 'standard', theme: 'outline', size: 'medium', text: 'signin_with', shape: 'pill', locale: 'en' });
  }

  /** After signing out: don't sign the player straight back in with the same account. */
  forget(): void {
    window.google?.accounts.id.disableAutoSelect();
  }

  private load(): Promise<GoogleIdApi> {
    this.api ??= new Promise<GoogleIdApi>((resolve, reject) => {
      const script = document.createElement('script');
      script.src = SCRIPT_URL;
      script.async = true;
      script.onload = () => {
        const api = window.google?.accounts.id;
        if (!api) return reject(new Error('Google sign-in did not load'));
        api.initialize({ client_id: this.clientId, callback: (r) => this.onIdToken(r.credential) });
        resolve(api);
      };
      script.onerror = () => {
        this.api = null; // allow a retry later
        reject(new Error('Google sign-in did not load'));
      };
      document.head.appendChild(script);
    });
    return this.api;
  }
}
