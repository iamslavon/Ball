import type { LevelDef } from './LevelDef';

/**
 * Platforms must not overlap (coplanar tops flicker); touching edges is fine.
 * The camera follows the ball, so a level can be any size; keep it within about ±40 m (the water is 120 m wide).
 * Gate headings (which way the opening faces): 0 = up the screen, 90 = right.
 * Put `start` just before gates[0], so the first pass through it starts lap 1.
 */
export const LEVELS: readonly LevelDef[] = [
  {
    // Open field, four gates in a loop: bottom → right → top → left
    name: 'Oval',
    start: { x: -2.5, z: 4.5 },
    gates: [
      { x: 0, z: 4.5, heading: 90 }, // start/finish
      { x: 5, z: 0, heading: 0 },
      { x: 0, z: -4.5, heading: 270 },
      { x: -5, z: 0, heading: 180 },
    ],
    platforms: [{ x: 0, z: 0, w: 15, d: 13 }], // x −7.5..7.5, z −6.5..6.5
  },
  {
    // A 2.5 m wide ring around open water: brake before the corners
    name: 'Ring',
    start: { x: -3, z: 5.75 },
    gates: [
      { x: 0, z: 5.75, heading: 90, width: 2.1 }, // start/finish
      { x: 6.25, z: 0, heading: 0, width: 2.1 },
      { x: 0, z: -5.75, heading: 270, width: 2.1 },
      { x: -6.25, z: 0, heading: 180, width: 2.1 },
    ],
    platforms: [
      { x: 0, z: 5.75, w: 15, d: 2.5 }, // near side, z 4.5..7
      { x: 0, z: -5.75, w: 15, d: 2.5 }, // far side, z −7..−4.5
      { x: -6.25, z: 0, w: 2.5, d: 9 }, // left, x −7.5..−5
      { x: 6.25, z: 0, w: 2.5, d: 9 }, // right, x 5..7.5
    ],
  },
  {
    // Gates turned against the flow: tight turns between them
    name: 'Hairpins',
    start: { x: -5.5, z: 4.5 },
    gates: [
      { x: -3, z: 4.5, heading: 90 }, // start/finish
      { x: 4.5, z: 2, heading: 0 },
      { x: 1, z: -1, heading: 270 },
      { x: 3, z: -4.5, heading: 90 },
      { x: -4.5, z: -3.5, heading: 270 },
      { x: -5, z: 1, heading: 180 },
    ],
    platforms: [{ x: 0, z: 0, w: 15, d: 14 }], // x −7.5..7.5, z −7..7
  },
  {
    // Big test track (~42 × 34 m): wide plazas joined by narrow bridges and a long straight over the water.
    // Clockwise: east along the bottom, north up the right bridge, west along the top straight, south down the left bridge.
    name: 'Grand Tour',
    start: { x: -4, z: 12 },
    gates: [
      { x: 0, z: 12, heading: 90 }, // start/finish
      { x: 7, z: 14.5, heading: 90 },
      { x: 18, z: 3, heading: 0 }, // right bridge
      { x: 19, z: -11, heading: 0 },
      { x: 13, z: -13, heading: 270 }, // hairpin into the top straight
      { x: -1, z: -13, heading: 270, width: 2.2 }, // top straight
      { x: -17, z: -7, heading: 180 },
      { x: -16, z: 3, heading: 180 }, // left bridge
      { x: -15, z: 12, heading: 90 },
    ],
    platforms: [
      { x: 0, z: 12, w: 24, d: 10 }, // bottom field, x −12..12, z 7..17
      { x: 17, z: 12, w: 10, d: 10 }, // bottom-right, x 12..22, z 7..17
      { x: 18, z: 1, w: 3, d: 12 }, // right bridge, x 16.5..19.5, z −5..7
      { x: 16, z: -11, w: 12, d: 12 }, // top-right plaza, x 10..22, z −17..−5
      { x: -1, z: -13, w: 22, d: 3 }, // top straight, x −12..10, z −14.5..−11.5
      { x: -16, z: -9, w: 8, d: 14 }, // top-left plaza, x −20..−12, z −16..−2
      { x: -16, z: 2.5, w: 3, d: 9 }, // left bridge, x −17.5..−14.5, z −2..7
      { x: -16, z: 12, w: 8, d: 10 }, // bottom-left, x −20..−12, z 7..17
    ],
  },
];
