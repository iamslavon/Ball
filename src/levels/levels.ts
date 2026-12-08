import type { LevelDef } from './LevelDef';

/**
 * Platforms must not overlap (coplanar tops flicker); touching edges is fine.
 * Keep everything within about x −8..8, z −8..7.5 so it fits the fixed camera.
 */
export const LEVELS: readonly LevelDef[] = [
  {
    name: 'Straight',
    start: { x: 0, z: 5 },
    hole: { x: 0, z: -4, radius: 0.8 },
    platforms: [{ x: 0, z: 0, w: 8, d: 14 }],
  },
  {
    name: 'Diagonal',
    start: { x: -5, z: 5 },
    hole: { x: 5, z: -5, radius: 0.7 },
    platforms: [{ x: 0, z: 0, w: 14, d: 14 }],
  },
  {
    name: 'The L',
    start: { x: -6, z: 5 },
    hole: { x: 5, z: -5, radius: 0.65 },
    platforms: [
      { x: -2, z: 5, w: 11, d: 3 }, // x −7.5..3.5
      { x: 5, z: -0.5, w: 3, d: 14 }, // x 3.5..6.5
    ],
  },
  {
    // A 2 m wide path snaking down the screen: right, down, left, down, right
    name: 'Zigzag',
    start: { x: -6, z: 6 },
    hole: { x: 5.5, z: -4, radius: 0.6 },
    platforms: [
      { x: -3, z: 6, w: 8, d: 2 }, // x −7..1, z 5..7
      { x: 2, z: 4, w: 2, d: 6 }, // x 1..3, z 1..7
      { x: -2, z: 2, w: 6, d: 2 }, // x −5..1, z 1..3
      { x: -6, z: -1, w: 2, d: 8 }, // x −7..−5, z −5..3
      { x: 1, z: -4, w: 12, d: 2 }, // x −5..7, z −5..−3
    ],
  },
  {
    // Ring around open water; the hole is on an island reached by a narrow bridge on the far side
    name: 'Island',
    start: { x: 0, z: 6 },
    hole: { x: 0, z: 0, radius: 0.55 },
    platforms: [
      { x: 0, z: 6, w: 14, d: 2 }, // near side, z 5..7
      { x: 0, z: -6, w: 14, d: 2 }, // far side, z −7..−5
      { x: -6, z: 0, w: 2, d: 10 }, // left, x −7..−5
      { x: 6, z: 0, w: 2, d: 10 }, // right, x 5..7
      { x: 0, z: -3.25, w: 1.6, d: 3.5 }, // bridge, z −5..−1.5
      { x: 0, z: 0, w: 3, d: 3 }, // island
    ],
  },
];
