import type { LevelDef } from './LevelDef';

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
      { x: -1, z: 5, w: 13, d: 3 },
      { x: 5, z: -0.5, w: 3, d: 14 },
    ],
  },
];
