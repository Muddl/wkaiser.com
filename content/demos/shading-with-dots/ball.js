// One ball, two ways of turning shades into dots. Move the line between them.
export const label = 'Position of the line between the two ways of drawing the ball';
export const help = 'Move across the picture, or use the left and right arrow keys, to move the line.';

const LIGHT = [-0.58, 0.68, 0.45]; // from the upper left, a little in front

// How light the scene is at one dot, from 0 to 1. The view looks down slightly, at a ball resting on a floor.
function shade(x, v, night) {
  const oy = v * 0.933 + 2.88, oz = 7.46 - v * 0.36; // where this dot's ray starts
  const b = -0.36 * (oy - 1) - 0.933 * oz, c = x * x + (oy - 1) ** 2 + oz * oz - 1, inside = b * b - c;
  if (inside > 0) {
    const t = -b - Math.sqrt(inside), n = [x, oy - 0.36 * t - 1, oz - 0.933 * t];
    return 0.07 + 0.8 * Math.max(0, n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2]) + 0.08 * (n[1] * 0.5 + 0.5);
  }
  // The floor. It's in shadow if the way to the light passes through the ball, and half in shadow if it passes close.
  const z = oz - 0.933 * oy / 0.36, along = -x * LIGHT[0] + LIGHT[1] - z * LIGHT[2];
  const miss = Math.sqrt(Math.max(0, x * x + 1 + z * z - along * along));
  const light = along > 0 ? Math.max(0, Math.min(1, (miss - 0.8) / 0.4)) : 1;
  return night ? 0.42 * Math.exp(-(x * x * 0.35 + z * z) / 6) * light : 0.45 + 0.6 * light;
}

export function start(canvas, { color, dots, slider }) {
  const words = (at) => at === 0 ? 'Every dot has its own cutoff.' : at === 100 ? 'Every dot has the same cutoff, halfway.' : '';
  const line = slider({ max: 100, at: 50, step: 5, words }, draw);

  function draw() {
    let across;
    dots(canvas, (i, j, w, h, night) => {
      across = Math.round(line.at / 100 * w);
      const scale = Math.max(3 / h, 5 / w), light = shade((i + 0.5 - w / 2) * scale, (h / 2 - j) * scale + 0.75, night);
      return i < across ? Number(light > 0.5) : light;
    });
    if (across === undefined) return;
    const g = canvas.getContext('2d');
    g.fillStyle = `rgb(${color('signal').join()})`;
    g.fillRect(Math.min(canvas.width - 1, across), 0, 1, canvas.height);
  }
  return { draw, reset: line.reset };
}
