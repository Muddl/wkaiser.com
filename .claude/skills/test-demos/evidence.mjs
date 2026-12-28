// Uses every demo the way a visitor would, and saves pictures, videos and a report. See SKILL.md.
// node .claude/skills/test-demos/evidence.mjs <folder>, after npm run build
import { chromium, devices } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { globSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join } from 'node:path';
import { serve } from '../../../tests/server.mjs';

const out = process.argv[2] ?? 'test-results/demos';
mkdirSync(out, { recursive: true });
const server = await serve(4175);
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM });
const { defaultBrowserType: _, ...phone } = devices['iPhone 13'];
const wide = { viewport: { width: 1280, height: 800 } };
const report = [];
const check = (demo, what, worked) => { report.push([demo, what, worked]); console.log(worked ? '✓' : '✘', demo, what); };

const figures = (page) => page.locator('live-figure').all();
const drawn = (figure) => figure.locator('canvas').evaluate((c) => c.toDataURL());
const settle = (page) => page.evaluate(() => document.fonts.ready.then(() => new Promise((next) => requestAnimationFrame(() => requestAnimationFrame(next)))));
// Changes the device's setting, and waits for the page and its figures to follow.
async function turn(page, colorScheme) {
  const ground = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor), before = await ground();
  await page.emulateMedia({ colorScheme });
  while (await ground() === before) await settle(page);
  await settle(page);
}
async function open(demo, options) {
  const page = await browser.newPage(options);
  await page.goto(`http://localhost:4175/demos/${demo}/`);
  if (options.javaScriptEnabled !== false) {
    for (const figure of await figures(page)) { await figure.scrollIntoViewIfNeeded(); await figure.locator('canvas').waitFor(); }
    await settle(page);
  }
  return page;
}

// A video made of screenshots, so the dots stay sharp. A strip at the top, not part of the site, says what is happening.
async function film(page, name) {
  const folder = mkdtempSync(join(tmpdir(), 'film-'));
  let n = 0;
  await page.evaluate(() => {
    const bar = document.createElement('div'), dot = document.createElement('div');
    bar.id = 'bar';
    Object.assign(bar.style, { position: 'fixed', inset: '0 0 auto', padding: '8px 16px', background: '#000', color: '#fff', font: '16px sans-serif', zIndex: 9, pointerEvents: 'none' });
    Object.assign(dot.style, { position: 'fixed', width: '18px', height: '18px', margin: '-9px', borderRadius: '9px', border: '3px solid #000', background: '#fff', zIndex: 9, pointerEvents: 'none', display: 'none' });
    document.body.append(bar, dot);
    addEventListener('pointermove', (e) => Object.assign(dot.style, { display: 'block', left: e.clientX + 'px', top: e.clientY + 'px' }));
    addEventListener('keydown', () => { dot.style.display = 'none'; });
  });
  return {
    say: (words) => page.evaluate((text) => { document.getElementById('bar').textContent = text; }, words),
    async take(times = 1) {
      await settle(page);
      const shot = await page.screenshot({ type: 'jpeg', quality: 95, scale: 'css' });
      for (let k = 0; k < times; k++) writeFileSync(join(folder, `${String(n++).padStart(5, '0')}.jpg`), shot);
    },
    save() {
      execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', '10', '-i', join(folder, '%05d.jpg'), '-vf', 'pad=ceil(iw/2)*2:ceil(ih/2)*2', '-c:v', 'libx264', '-crf', '18', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', join(out, name)]);
      rmSync(folder, { recursive: true });
    },
  };
}
const middle = async (page, figure) => {
  await figure.locator('canvas').evaluate((c) => c.scrollIntoView({ block: 'center' }));
  return figure.locator('canvas').boundingBox();
};

async function onComputer(demo) {
  const page = await open(demo, { ...wide, colorScheme: 'light' });
  const problems = [];
  page.on('console', (m) => { if (m.type() === 'error') problems.push(m.text()); });
  page.on('pageerror', (e) => problems.push(e.message));
  const video = await film(page, `${demo}-computer.mp4`);
  for (const [k, figure] of (await figures(page)).entries()) {
    const name = `figure ${k + 1}`, box = await middle(page, figure), found = await drawn(figure);
    await video.say(`${name}: before it's touched`);
    await video.take(12);
    await video.say(`${name}: pointer`);
    const seen = new Set();
    for (let step = 0; step <= 40; step++) {
      const across = step <= 20 ? step / 20 : 2 - step / 20;
      await page.mouse.move(box.x + 2 + (box.width - 4) * across, box.y + box.height / 2);
      await video.take();
      seen.add(await drawn(figure));
    }
    check(demo, `${name} follows the pointer (${seen.size} different drawings)`, seen.size > 5);
    const before = await drawn(figure);
    await figure.locator('canvas').focus();
    for (const key of ['ArrowRight', 'ArrowRight', 'ArrowRight', 'ArrowRight', 'ArrowLeft', 'ArrowLeft']) {
      await video.say(`${name}: keyboard, ${key}`);
      await page.keyboard.press(key);
      await video.take(4);
    }
    check(demo, `${name} answers the keyboard`, await drawn(figure) !== before);
    const reset = figure.getByRole('button', { name: 'Reset' });
    if (await reset.count()) {
      await video.say(`${name}: Reset`);
      await reset.press('Enter');
      await video.take(12);
      check(demo, `${name} goes back when Reset is pressed`, await drawn(figure) === found);
    }
    await video.say(`${name}: the device turns dark`);
    await turn(page, 'dark');
    await video.take(15);
    check(demo, `${name} redraws in dark colors`, await drawn(figure) !== found);
    await turn(page, 'light');
  }
  check(demo, 'no errors in the console', problems.length === 0);
  video.save();
  await page.close();
}

async function onPhone(demo) {
  const page = await open(demo, { ...phone, colorScheme: 'light' });
  const video = await film(page, `${demo}-phone.mp4`), cdp = await page.context().newCDPSession(page);
  const touch = (type, ...at) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: at.map(([x, y]) => ({ x, y })) });
  for (const [k, figure] of (await figures(page)).entries()) {
    const name = `figure ${k + 1}`, box = await middle(page, figure), y = box.y + box.height / 2, seen = new Set();
    await video.say(`${name}: a finger sideways`);
    await touch('touchStart', [box.x + 10, y]);
    for (let step = 0; step <= 30; step++) {
      const across = step <= 20 ? step / 20 : 2 - step / 20;
      await touch('touchMove', [box.x + 10 + (box.width - 20) * across, y]);
      await video.take();
      seen.add(await drawn(figure));
    }
    await touch('touchEnd');
    check(demo, `${name} follows a finger (${seen.size} different drawings)`, seen.size > 5);
    await video.say(`${name}: a swipe up over it`);
    const scroll = await page.evaluate(() => scrollY);
    await touch('touchStart', [box.x + box.width / 2, y]);
    for (let step = 1; step <= 10; step++) { await touch('touchMove', [box.x + box.width / 2, y - step * 20]); await video.take(); }
    await touch('touchEnd');
    await video.take(8);
    check(demo, `${name} lets the page scroll`, await page.evaluate(() => scrollY) > scroll + 50);
  }
  video.save();
  await page.close();
}

async function pictures(demo) {
  for (const [size, options] of [['wide', { ...wide, deviceScaleFactor: 2 }], ['phone', phone]]) for (const colorScheme of ['light', 'dark']) for (const javaScriptEnabled of [true, false]) {
    const page = await open(demo, { ...options, colorScheme, javaScriptEnabled });
    if (!javaScriptEnabled) for (const [k, figure] of (await figures(page)).entries()) {
      const image = figure.locator('img');
      await image.scrollIntoViewIfNeeded();
      await page.waitForLoadState('networkidle');
      check(demo, `figure ${k + 1} is a picture with a caption when scripts are off (${size}, ${colorScheme})`,
        await image.evaluate((i) => i.complete && i.naturalWidth > 0) && await figure.locator('figcaption').isVisible() && await figure.locator('canvas').count() === 0);
    }
    await page.screenshot({ path: join(out, `${demo}-${size}-${colorScheme}${javaScriptEnabled ? '' : '-no-scripts'}.png`), fullPage: true });
    await page.close();
  }
}

for (const demo of globSync('public/demos/*/index.html').map((file) => basename(dirname(file)))) {
  await Promise.all([onComputer(demo), onPhone(demo), pictures(demo)]);
}
await browser.close();
server.close();

const failed = report.filter(([, , worked]) => !worked);
writeFileSync(join(out, 'report.md'), `# Demo test\n\n${report.length - failed.length} of ${report.length} worked.\n\n| Demo | What was tried | Worked |\n|---|---|---|\n${report.map(([demo, what, worked]) => `| ${demo} | ${what} | ${worked ? 'Yes' : '**No**'} |`).join('\n')}\n`);
console.log(`${report.length - failed.length} of ${report.length} worked. Saved in ${out}`);
if (!report.length || failed.length) process.exitCode = 1;
