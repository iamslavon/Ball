import type { AccountState } from '../account/Account';
import type { UserProfile } from '../account/AccountApi';
import type { Disposable } from '../core/Disposable';

/**
 * Corner panel: a "Sign in" button for anonymous players; for signed-in players their nickname
 * (click to change it) and "Sign out". Rebuilds only when the account changes.
 */
export class AccountPanel implements Disposable {
  private readonly content: HTMLDivElement;
  private readonly errorEl: HTMLDivElement;
  private readonly unsubscribe: (() => void)[];

  constructor(
    private readonly root: HTMLElement,
    private readonly account: AccountState,
    private readonly renderSignInButton: (parent: HTMLElement) => Promise<void>,
    private readonly nicknameLimits: { readonly min: number; readonly max: number },
  ) {
    this.content = root.appendChild(document.createElement('div'));
    this.errorEl = root.appendChild(document.createElement('div'));
    this.errorEl.className = 'error';
    this.unsubscribe = [
      account.events.on('changed', (profile) => this.show(profile)),
      account.events.on('error', (message) => (this.errorEl.textContent = message)),
    ];
    this.show(account.profile);
  }

  dispose(): void {
    this.unsubscribe.forEach((off) => off());
    this.root.replaceChildren();
  }

  private show(profile: UserProfile | null): void {
    this.errorEl.textContent = '';
    this.content.replaceChildren();
    if (profile) this.showSignedIn(profile);
    else this.showSignedOut();
  }

  private showSignedOut(): void {
    const button = this.content.appendChild(document.createElement('div'));
    this.renderSignInButton(button).catch(() => (this.errorEl.textContent = 'Google sign-in is unavailable'));
  }

  private showSignedIn(profile: UserProfile): void {
    const name = this.content.appendChild(document.createElement('button'));
    name.className = 'nickname';
    name.title = `Signed in as ${profile.name}. Click to change your nickname`;
    name.textContent = profile.nickname;
    name.addEventListener('click', () => this.editNickname(profile));

    const signOut = this.content.appendChild(document.createElement('button'));
    signOut.className = 'link';
    signOut.textContent = 'Sign out';
    signOut.addEventListener('click', () => this.account.signOut());
  }

  private editNickname(profile: UserProfile): void {
    const form = document.createElement('form');
    const input = form.appendChild(document.createElement('input'));
    input.value = profile.nickname;
    input.minLength = this.nicknameLimits.min;
    input.maxLength = this.nicknameLimits.max;
    input.required = true;
    input.autocomplete = 'off';
    input.setAttribute('aria-label', 'Nickname');
    const save = form.appendChild(document.createElement('button'));
    save.textContent = 'Save';

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (input.value.trim() === profile.nickname) return this.show(profile);
      save.disabled = true;
      void this.account.rename(input.value).then((ok) => {
        if (!ok) save.disabled = false; // keep the form so the player can fix it; success rebuilds the panel
      });
    });
    input.addEventListener('keydown', (e) => {
      if (e.code === 'Escape') {
        e.stopPropagation();
        this.show(profile);
      }
    });

    this.content.replaceChildren(form);
    input.focus();
    input.select();
  }
}
