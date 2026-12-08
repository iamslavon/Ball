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

/**
 * A race gate standing on the plate. The ball can roll through it either way.
 */
export interface GateDef {
  readonly x: number;
  readonly z: number;
  /** Which way the opening faces, in degrees like a compass on the screen: 0 = away from the camera (−z), 90 = right (+x). 0 and 180 look the same. */
  readonly heading: number;
  /** Opening width; defaults to the configured gate width. */
  readonly width?: number;
}

export interface LevelDef {
  readonly name: string;
  readonly start: { readonly x: number; readonly z: number };
  /** Optional cup to roll into. Must lie on one of the platforms. */
  readonly hole?: HoleDef;
  /** Race gates, passed in this order. gates[0] is start/finish and counts the laps. Must stand on the platforms. */
  readonly gates: readonly GateDef[];
  readonly platforms: readonly PlatformDef[];
}
