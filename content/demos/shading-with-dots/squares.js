// Sixteen numbered squares that fill in order, beside the same pattern repeated small.
export const label = 'How many of the sixteen squares are filled';
export const help = 'Move across the picture, or use the left and right arrow keys, to fill more or fewer.';

// Bayer's order for a four by four grid, counting from 1.
const ORDER = [1, 9, 3, 11, 13, 5, 15, 7, 4, 12, 2, 10, 16, 8, 14, 6];
const css = (c) => `rgb(${c.join()})`;

export function start(canvas, { color, slider }) {
  const filled = slider({ max: 16, at: 5, words: (n) => `${n} of 16 filled.` }, draw);

  function draw() {
    const d = Math.min(2, window.devicePixelRatio || 1), W = Math.round(canvas.clientWidth * d), H = Math.round(canvas.clientHeight * d);
    if (!W) return;
    canvas.width = W; canvas.height = H;
    const g = canvas.getContext('2d'), ink = css(color('ink')), panel = css(color('panel'));
    g.fillStyle = panel; g.fillRect(0, 0, W, H);

    // Large, with numbers. The last one filled is the one to look at.
    const edge = Math.round(H * 0.08), s = Math.floor((H - edge * 2) / 4), line = Math.round(d);
    g.font = `400 ${15 * d}px ${getComputedStyle(canvas).fontFamily}`;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    ORDER.forEach((n, k) => {
      const x = edge + (k % 4) * s, y = edge + (k >> 2) * s, full = n <= filled.at;
      g.fillStyle = ink; g.fillRect(x, y, s + line, s + line);
      g.fillStyle = css(color(n === filled.at ? 'signal' : full ? 'ink' : 'figure-ground'));
      g.fillRect(x + line, y + line, s - line, s - line);
      g.fillStyle = full ? panel : ink;
      g.fillText(n, x + (s + line) / 2, y + (s + line) / 2);
    });

    // Small, over and over. Always whole sets of sixteen, so the share that's filled is exact.
    const dot = Math.round((canvas.clientWidth < 420 ? 2 : 3) * d), sets = Math.floor(s / dot), size = sets * 4 * dot;
    const left = W - edge - size, top = edge + Math.round((s * 4 - size) / 2);
    g.fillStyle = ink;
    for (let j = 0; j < sets * 4; j++) for (let i = 0; i < sets * 4; i++)
      if (ORDER[(j & 3) * 4 + (i & 3)] <= filled.at) g.fillRect(left + i * dot, top + j * dot, dot, dot);
  }

  document.fonts.ready.then(draw);
  return { draw, reset: filled.reset };
}
