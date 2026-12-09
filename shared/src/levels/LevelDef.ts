/**
 * Track format shared by the game, the editor and the backend (stored as JSON).
 *
 * Coordinates are level-local metres: x to the right, z toward the camera, y up; the water plate top is y = 0.
 * Rotations are degrees clockwise seen from above (like a compass on the screen); 0 = unrotated.
 * Optional fields default as documented, so older tracks keep loading unchanged.
 *
 * Authoring tips: platforms must not overlap (coplanar tops flicker); touching edges is fine. Keep a track within about ±40 m
 * (the water is 120 m wide). Put `start` just before gates[0], so the first pass through it starts lap 1.
 */

/** Rectangular plate. x, z = center; w, d = size before rotation. */
export interface PlatformDef {
  readonly x: number;
  readonly z: number;
  readonly w: number;
  readonly d: number;
  /** Height of the top surface; default 0. Raise it for bridges and upper floors. */
  readonly y?: number;
  /** Default 0. */
  readonly rotation?: number;
}

export interface HoleDef {
  readonly x: number;
  readonly z: number;
  readonly radius: number;
}

/**
 * A race gate. The ball can roll through it either way.
 */
export interface GateDef {
  readonly x: number;
  readonly z: number;
  /** Which way the opening faces, in degrees like a compass on the screen: 0 = away from the camera (−z), 90 = right (+x). 0 and 180 look the same. */
  readonly heading: number;
  /** Opening width; defaults to the configured gate width. */
  readonly width?: number;
  /** Height of the surface it stands on; default 0. */
  readonly y?: number;
}

/** A straight wall standing on a surface. x, z = center. At rotation 0 it runs along x. */
export interface WallDef {
  readonly x: number;
  readonly z: number;
  readonly length: number;
  readonly rotation?: number;
  /** Height of the surface it stands on; default 0. */
  readonly y?: number;
  /** Defaults to the configured wall height. */
  readonly height?: number;
  /** Defaults to the configured wall thickness. */
  readonly thickness?: number;
}

/**
 * How a side of a raised block meets the ground:
 * - `none`: a vertical drop (the ball can fall or jump off, not climb on);
 * - `ramp`: a slope as wide as the side;
 * - `narrow`: a narrower slope in the middle of the side.
 */
export type RampKind = 'none' | 'ramp' | 'narrow';

export interface RampDef {
  readonly kind: RampKind;
  /** Horizontal run of the slope; defaults to the configured ramp run for the block's height. */
  readonly length?: number;
  /** Slope width for `narrow`; defaults to the configured narrow width. */
  readonly width?: number;
}

/** Block sides at rotation 0: north = −z (up the screen), east = +x, south = +z, west = −x. They turn with the block. */
export type BlockSide = 'north' | 'east' | 'south' | 'west';

/** A raised block ("tumba") with a flat top; each side can have a ramp. x, z = center; w, d = top size. */
export interface BlockDef {
  readonly x: number;
  readonly z: number;
  readonly w: number;
  readonly d: number;
  /** Top above the base. */
  readonly height: number;
  /** Height of the surface it stands on; default 0. */
  readonly y?: number;
  readonly rotation?: number;
  /** Missing sides are `none`. */
  readonly sides?: { readonly [S in BlockSide]?: RampDef };
}

export interface LevelDef {
  readonly name: string;
  /** Where the ball starts; y = height of the surface there (default 0). */
  readonly start: { readonly x: number; readonly z: number; readonly y?: number };
  /** Optional cup to roll into. Must lie on an unrotated platform at y = 0. */
  readonly hole?: HoleDef;
  /** Race gates, passed in this order. gates[0] is start/finish and counts the laps. Must stand on a surface. */
  readonly gates: readonly GateDef[];
  readonly platforms: readonly PlatformDef[];
  readonly walls?: readonly WallDef[];
  readonly blocks?: readonly BlockDef[];
}

export const BLOCK_SIDES: readonly BlockSide[] = ['north', 'east', 'south', 'west'];
