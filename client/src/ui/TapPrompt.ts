/**
 * Full-screen "tap to start" card. The callback runs inside the tap handler itself,
 * which iOS requires for sensor permission (and browsers for audio).
 */
export class TapPrompt {
  constructor(private readonly root: HTMLElement) {}

  show(title: string, subtitle: string, onTap: () => void): void {
    this.root.replaceChildren();
    this.root.appendChild(document.createElement('div')).textContent = title;
    this.root.appendChild(document.createElement('small')).textContent = subtitle;
    this.root.classList.add('visible');
    this.root.addEventListener(
      'click',
      () => {
        this.root.classList.remove('visible');
        onTap();
      },
      { once: true },
    );
  }
}
