/** Phone or tablet: a coarse pointer and no hover. Touch-screen laptops with a mouse don't count. */
export function isTouchDevice(win: Window = window): boolean {
  return win.matchMedia('(hover: none) and (pointer: coarse)').matches;
}
