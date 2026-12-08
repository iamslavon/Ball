/** Editor tuning values. Game tuning stays in the game's GameConfig. */
export const EditorConfig = {
  historyLimit: 200,
  grids: [0.5, 1, 2] as const, // snap steps to pick from, m (always on: nothing finer than 0.5)
  defaultGrid: 0.5,
  rotateStep: 15, // deg per R press
  heightStep: 0.5, // surface heights snap to this
  spawnDistance: 2.5, // m before the start/finish gate
  handleSize: 0.45, // m, edge grab handles of the selected platform/block
  minDrawSize: 0.5, // m: a smaller drag counts as a click and gives the default size
  defaults: {
    platform: { w: 6, d: 4 },
    block: { w: 4, d: 4, height: 1 },
    wall: { length: 4 },
  },
  camera: {
    fov: 50,
    start: [0, 26, 22] as const, // orbit camera position, looking at the origin
    topHeight: 40,
    minDistance: 3,
    maxDistance: 120,
  },
  colors: {
    selection: 0xffb020,
    preview: 0x3fa7ff,
    grid: 0x5a7d8c,
  },
} as const;
