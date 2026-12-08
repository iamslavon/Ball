export interface Disposable {
  dispose(): void;
}

/** Collects resources and frees them together, in reverse order. */
export class DisposableBag implements Disposable {
  private readonly items: Array<() => void> = [];

  add<T extends Disposable>(item: T): T {
    this.items.push(() => item.dispose());
    return item;
  }

  defer(release: () => void): void {
    this.items.push(release);
  }

  dispose(): void {
    while (this.items.length) this.items.pop()!();
  }
}
