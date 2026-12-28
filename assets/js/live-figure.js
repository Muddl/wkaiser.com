// Turns a still picture into a figure someone can move. Used in markdown as:
//
//   <live-figure script="triangle.js">
//
//   ![What the picture shows](triangle.png)
//
//   *What the figure teaches, in words that work without it.*
//
//   </live-figure>
//
// The script sits in the page's own folder and is only fetched as the figure nears the screen. It exports:
//   label   what the canvas is, for someone who can't see it
//   help    how to use it, by pointer and by keyboard. It's added after the caption
//   start(canvas, kit)   sets it up, and returns { draw } or { draw, reset }
// The kit has color(name), dots(canvas, tone), say(words), which updates the line under the figure,
// and slider(settings, draw), for a figure that has one thing to change.
// Nothing is drawn unless someone touches the figure, its size changes, or light turns to dark.

const BAYER = [0,32,8,40,2,34,10,42,48,16,56,24,50,18,58,26,12,44,4,36,14,46,6,38,60,28,52,20,62,30,54,22,3,35,11,43,1,33,9,41,51,19,59,27,49,17,57,25,15,47,7,39,13,45,5,37,63,31,55,23,61,29,53,21];

// A color from the design system, as [red, green, blue].
function color(name) {
  const hex = getComputedStyle(document.documentElement).getPropertyValue('--' + name).trim();
  return [1, 3, 5].map((k) => parseInt(hex.slice(k, k + 2), 16));
}

// The site's drawing style. tone(i, j, w, h, night) returns 0 (dark) to 1 (light) for each dot.
// By day the dots are shade. By night they are light.
function dots(canvas, tone) {
  const px = canvas.clientWidth < 420 ? 2 : 3;
  const w = Math.round(canvas.clientWidth / px), h = Math.round(canvas.clientHeight / px);
  if (!w || !h) return;
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  canvas.style.imageRendering = 'pixelated';
  const page = color('page'), night = page[0] * 0.3 + page[1] * 0.59 + page[2] * 0.11 < 128;
  const paper = color('panel'), ink = color('ink');
  const g = canvas.getContext('2d'), image = g.createImageData(w, h), D = image.data;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const dark = tone(i, j, w, h, night) < (BAYER[(j & 7) * 8 + (i & 7)] + 0.5) / 64;
    const c = dark !== night ? ink : paper, o = (j * w + i) * 4;
    D[o] = c[0]; D[o + 1] = c[1]; D[o + 2] = c[2]; D[o + 3] = 255;
  }
  g.putImageData(image, 0, 0);
}

// One value from 0 to `max`, changed by moving across the figure or with the arrow keys, Home and End.
// words(at) is what the line under the figure says about it. Read the value from `.at`.
function slider(canvas, say, { max, at, step = 1, words }, draw) {
  const first = at;
  let frame = 0;
  const slide = {
    at,
    move(to) {
      slide.at = Math.max(0, Math.min(max, Math.round(to / step) * step));
      canvas.setAttribute('aria-valuenow', slide.at);
      say(words(slide.at));
      if (!frame) frame = requestAnimationFrame(() => { frame = 0; draw(); });
    },
    reset() { slide.move(first); say(''); },
  };
  const follow = (e) => {
    const r = canvas.getBoundingClientRect();
    slide.move((e.clientX - r.left) / r.width * max);
  };
  canvas.style.touchAction = 'pan-y'; // a finger moving up or down still scrolls the page
  canvas.setAttribute('role', 'slider');
  canvas.setAttribute('aria-valuemin', 0);
  canvas.setAttribute('aria-valuemax', max);
  canvas.setAttribute('aria-valuenow', at);
  canvas.addEventListener('pointermove', follow);
  canvas.addEventListener('click', follow); // a tap doesn't move
  canvas.addEventListener('keydown', (e) => {
    const to = { ArrowLeft: slide.at - step, ArrowDown: slide.at - step, ArrowRight: slide.at + step, ArrowUp: slide.at + step, Home: 0, End: max }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    slide.move(to);
  });
  return slide;
}

class LiveFigure extends HTMLElement {
  connectedCallback() {
    if (this.waiting) return;
    this.waiting = new IntersectionObserver((seen) => {
      if (!seen.some((s) => s.isIntersecting)) return;
      this.waiting.disconnect();
      this.start().catch((problem) => console.error('The figure stayed a picture:', problem));
    }, { rootMargin: '300px' });
    this.waiting.observe(this);
  }

  async start() {
    const figure = this.querySelector('figure'), caption = figure.querySelector('figcaption');
    const image = figure.querySelector('img'), still = figure.querySelector('picture') || image;
    const script = await import(new URL(this.getAttribute('script'), document.baseURI).href);

    const canvas = document.createElement('canvas');
    canvas.className = 'picture';
    canvas.style.aspectRatio = `${image.getAttribute('width')} / ${image.getAttribute('height')}`;
    canvas.setAttribute('aria-label', script.label);
    canvas.tabIndex = 0;
    const words = document.createElement('span');
    words.setAttribute('aria-live', 'polite');
    const say = (text) => { words.textContent = ' ' + text; };
    const live = script.start(canvas, { color, dots, say, slider: (settings, draw) => slider(canvas, say, settings, draw) });

    still.replaceWith(canvas);
    caption.append(' ' + script.help, words);
    if (live.reset) {
      const under = document.createElement('div'), button = document.createElement('button');
      under.className = 'under';
      button.className = 'control'; button.type = 'button'; button.textContent = 'Reset';
      button.addEventListener('click', () => { words.textContent = ''; live.reset(); });
      caption.replaceWith(under);
      under.append(caption, button);
    }
    new ResizeObserver(live.draw).observe(canvas);
    matchMedia('(prefers-color-scheme: dark)').addEventListener('change', live.draw);
  }
}
customElements.define('live-figure', LiveFigure);
