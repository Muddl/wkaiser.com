// The smallest live figure there is: dots that get lighter to the right.
export const label = 'Dots, from dark on the left to light on the right.';
export const help = 'There’s nothing to move in this one.';
export function start(canvas, { dots }) {
  return { draw: () => dots(canvas, (i, j, w) => i / w) };
}
