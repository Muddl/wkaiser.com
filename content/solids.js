// A cone, a sphere and a box under one light, drawn in the site's dots. Move the light and the shadows follow.
// There is no 3D library: each dot walks a ray into the scene until it touches something.
export const label = 'Where the light sits over a cone, a sphere and a box';
export const help = 'Move across the picture, or use the left and right arrow keys, to move the light.';

// How far a point is from the nearest solid. Below zero is inside.
function distance(x, y, z) {
  const cone = Math.max(Math.hypot(x + 2.45, z) * 0.9 + (y - 1.95) * 0.44, -y);
  const ball = Math.hypot(x, y - 0.95, z) - 0.95;
  const bx = Math.abs((x - 2.35) * 0.82 + z * 0.57) - 0.66, by = Math.abs(y - 0.66) - 0.66, bz = Math.abs((2.35 - x) * 0.57 + z * 0.82) - 0.66;
  const box = Math.hypot(Math.max(bx, 0), Math.max(by, 0), Math.max(bz, 0)) + Math.min(Math.max(bx, by, bz), 0);
  return Math.min(cone, ball, box);
}

// What each dot sees: where it lands, which way that surface faces, and whether it's a solid or the floor.
function look(W, H) {
  const scale = Math.max(3.5 / H, 7 / W), seen = [];
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const v = (H * 0.5 - j) * scale + 0.62, x = (i - W / 2) * scale, oy = v * 0.933 + 2.88, oz = 7.46 - v * 0.36, floor = oy / 0.36;
    let t = 4, hit = false;
    for (let k = 0; k < 60 && t < floor; k++) {
      const d = distance(x, oy - 0.36 * t, oz - 0.933 * t);
      if (d < 0.004) { hit = true; break; }
      t += d;
    }
    if (!hit) { seen.push([x, 0, oz - 0.933 * floor, 0, 1, 0, false]); continue; }
    const y = oy - 0.36 * t, z = oz - 0.933 * t, here = distance(x, y, z), e = 0.003;
    const n = [distance(x + e, y, z) - here, distance(x, y + e, z) - here, distance(x, y, z + e) - here], m = Math.hypot(...n) || 1;
    seen.push([x, y, z, n[0] / m, n[1] / m, n[2] / m, true]);
  }
  return seen;
}

// 0 where something blocks the light, 1 where nothing does, and in between near an edge.
function lit(x, y, z, L) {
  let light = 1, q = 0.07;
  for (let k = 0; k < 24 && q < 8; k++) {
    const d = distance(x + L[0] * q, y + L[1] * q, z + L[2] * q);
    if (d < 0.004) return 0;
    light = Math.min(light, 10 * d / q);
    q += Math.max(d, 0.05);
  }
  return light;
}

export function start(canvas, { dots }) {
  let at = -0.5, seen, size, frame = 0;
  function draw() {
    const aim = [at * 2.6, 2.2, 1.7], n = Math.hypot(...aim), L = aim.map((v) => v / n);
    dots(canvas, (i, j, w, h, night) => {
      if (size !== w + 'x' + h) { seen = look(w, h); size = w + 'x' + h; }
      const p = seen[j * w + i], light = lit(p[0] + p[3] * 0.02, p[1] + p[4] * 0.02, p[2] + p[5] * 0.02, L);
      if (p[6]) return 0.05 + 0.76 * Math.max(0, p[3] * L[0] + p[4] * L[1] + p[5] * L[2]) * light + 0.09 * (p[4] * 0.5 + 0.5);
      return night ? 0.42 * Math.exp(-(Math.pow(p[0] - at * 2, 2) * 0.35 + p[2] * p[2]) / 6) * Math.min(1, light) : 0.45 + 0.6 * light;
    });
  }
  function move(to) {
    at = Math.max(-1, Math.min(1, to));
    canvas.setAttribute('aria-valuenow', Math.round(at * 100));
    if (!frame) frame = requestAnimationFrame(() => { frame = 0; draw(); });
  }
  canvas.style.touchAction = 'pan-y';
  canvas.setAttribute('role', 'slider');
  canvas.setAttribute('aria-valuemin', -100);
  canvas.setAttribute('aria-valuemax', 100);
  canvas.setAttribute('aria-valuenow', -50);
  canvas.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    move((e.clientX - r.left) / r.width * 2 - 1);
  });
  canvas.addEventListener('keydown', (e) => {
    const step = { ArrowLeft: -0.1, ArrowRight: 0.1 }[e.key];
    if (step) { e.preventDefault(); move(at + step); }
  });
  return { draw };
}
