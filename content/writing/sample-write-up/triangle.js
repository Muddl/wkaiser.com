// A triangle on a coarse grid. Each square asks one question: is my center inside all three edges?
export const label = 'A triangle on a coarse grid. Press 1, 2 or 3 to pick a corner, then move it with the arrow keys.';
export const help = 'Drag a corner, or press 1, 2 or 3 and use the arrow keys.';

const START = [[0.5, 0.12], [0.16, 0.84], [0.86, 0.74]];
const css = (c) => `rgb(${c.join()})`;

export function start(canvas, { color, say }) {
  let corners, held = -1, picked = 0;

  // How much each corner counts at a point, or null outside the triangle.
  function weights(x, y) {
    const [a, b, c] = corners;
    const edge = (p, q) => (q[0] - p[0]) * (y - p[1]) - (q[1] - p[1]) * (x - p[0]);
    const area = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    if (Math.abs(area) < 1e-6) return null;
    const w = [edge(b, c) / area, edge(c, a) / area, edge(a, b) / area];
    return w.every((v) => v >= 0) ? w : null;
  }

  function draw() {
    const W = canvas.clientWidth, H = canvas.clientHeight, d = Math.min(2, window.devicePixelRatio || 1);
    if (!W) return;
    const C = [color('signal'), color('ink'), color('extra')], ink = css(C[1]), empty = css(color('figure-ground'));
    canvas.width = W * d; canvas.height = H * d;
    const g = canvas.getContext('2d'), n = Math.round(W / 19), s = W / n;
    g.scale(d, d);
    g.fillStyle = css(color('panel')); g.fillRect(0, 0, W, H);
    for (let j = 0; j * s < H; j++) for (let i = 0; i < n; i++) {
      const w = weights((i + 0.5) * s / W, (j + 0.5) * s / H);
      g.fillStyle = w ? css([0, 1, 2].map((k) => Math.round(w[0] * C[0][k] + w[1] * C[1][k] + w[2] * C[2][k]))) : empty;
      g.fillRect(i * s + 0.5, j * s + 0.5, s - 1, s - 1);
    }
    g.strokeStyle = ink; g.lineWidth = 1.5; g.beginPath();
    corners.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p[0] * W, p[1] * H));
    g.closePath(); g.stroke();
    corners.forEach((p, i) => {
      g.beginPath(); g.arc(p[0] * W, p[1] * H, 9, 0, 7);
      g.fillStyle = css(C[i]); g.fill(); g.lineWidth = 2.5; g.stroke();
    });
  }

  function at(e) {
    const r = canvas.getBoundingClientRect();
    return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height];
  }
  function near(p) {
    let best = -1, d = 40;
    corners.forEach((q, i) => {
      const k = Math.hypot((q[0] - p[0]) * canvas.clientWidth, (q[1] - p[1]) * canvas.clientHeight);
      if (k < d) { d = k; best = i; }
    });
    return best;
  }
  function put(i, p) {
    corners[i] = [Math.min(0.97, Math.max(0.03, p[0])), Math.min(0.95, Math.max(0.05, p[1]))];
    draw();
  }
  function reset() { corners = START.map((p) => p.slice()); draw(); }

  canvas.setAttribute('role', 'application');
  canvas.style.cursor = 'crosshair';
  // A finger on a corner drags it. Anywhere else, the page scrolls as usual.
  canvas.addEventListener('touchstart', (e) => { if (near(at(e.touches[0])) >= 0) e.preventDefault(); }, { passive: false });
  canvas.addEventListener('pointerdown', (e) => {
    held = near(at(e));
    if (held >= 0) { picked = held; canvas.setPointerCapture(e.pointerId); }
  });
  canvas.addEventListener('pointermove', (e) => {
    const p = at(e);
    if (held >= 0) put(held, p);
    const w = weights(...p);
    say(w ? 'Weights here: ' + w.map((v) => v.toFixed(2)).join(', ') + '.' : 'Outside the triangle.');
  });
  for (const end of ['pointerup', 'pointercancel']) canvas.addEventListener(end, () => { held = -1; });
  canvas.addEventListener('keydown', (e) => {
    if (['1', '2', '3'].includes(e.key)) { picked = e.key - 1; say(`Corner ${e.key} picked.`); return; }
    const by = { ArrowLeft: [-0.03, 0], ArrowRight: [0.03, 0], ArrowUp: [0, -0.04], ArrowDown: [0, 0.04] }[e.key];
    if (!by) return;
    e.preventDefault();
    put(picked, [corners[picked][0] + by[0], corners[picked][1] + by[1]]);
  });
  corners = START.map((p) => p.slice());
  return { draw, reset };
}
