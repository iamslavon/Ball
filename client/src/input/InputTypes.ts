/** Normalized direction on the ground plane; (0, 0) when idle. */
export interface DirectionInput {
  readonly direction: { readonly x: number; readonly z: number };
}

export type GameAction = 'restart' | 'menu' | 'help' | 'mute';

export interface ActionInput {
  /** Returns an unsubscribe function. */
  onAction(action: GameAction, handler: () => void): () => void;
}
