/** Rectangle on the ground plane. x, z = center; w, d = size. */
export interface PlatformDef {
  readonly x: number;
  readonly z: number;
  readonly w: number;
  readonly d: number;
}

export interface HoleDef {
  readonly x: number;
  readonly z: number;
  readonly radius: number;
}

export interface LevelDef {
  readonly name: string;
  readonly start: { readonly x: number; readonly z: number };
  /** Must lie on one of the platforms. */
  readonly hole: HoleDef;
  readonly platforms: readonly PlatformDef[];
}
