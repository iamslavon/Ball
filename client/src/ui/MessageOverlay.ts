/** Centered title + subtitle, optionally shown after a delay. */
export class MessageOverlay {
  private readonly titleEl: Text;
  private readonly subEl: HTMLElement;
  private timer = 0;

  constructor(private readonly root: HTMLElement) {
    this.titleEl = root.appendChild(document.createTextNode(''));
    this.subEl = root.appendChild(document.createElement('small'));
  }

  show(title: string, subtitle = '', delayMs = 0): void {
    this.cancel();
    const reveal = () => {
      this.titleEl.data = title;
      this.subEl.textContent = subtitle;
      this.root.classList.add('visible');
    };
    if (delayMs > 0) this.timer = window.setTimeout(reveal, delayMs);
    else reveal();
  }

  hide(): void {
    this.cancel();
    this.root.classList.remove('visible');
  }

  private cancel(): void {
    window.clearTimeout(this.timer);
  }
}
