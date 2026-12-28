// Takes the pictures and the video that show the projects page or the timeline working. Run it after `npm run build`:
//   node tests/film-projects.mjs projects [folder]
//   node tests/film-projects.mjs timeline [folder]
// Pictures: phone and wide, light and dark, plus the page once a project has a write-up. Video: a visitor using it.
import { chromium } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, renameSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { copyWithNew } from './projects.mjs';
import { serve } from './server.mjs';

const [what, folder = `test-results/film-${process.argv[2]}`] = process.argv.slice(2);
if (!['projects', 'timeline'].includes(what)) throw new Error('Say which: projects or timeline');
mkdirSync(folder, { recursive: true });
const server = await serve(0);
const here = `http://localhost:${server.address().port}`;
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM });
const SCREENS = { phone: { width: 390, height: 844 }, wide: { width: 1280, height: 800 } };

async function picture(address, name, options) {
  const page = await browser.newPage({ deviceScaleFactor: 2, ...options });
  await page.goto(address);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: join(folder, `${name}.png`), fullPage: true });
  await page.close();
}
for (const [screen, viewport] of Object.entries(SCREENS))
  for (const colorScheme of ['light', 'dark']) await picture(`${here}/${what}/`, `${what}-${screen}-${colorScheme}`, { viewport, colorScheme });

const scratch = mkdtempSync(join(tmpdir(), 'film-'));
const copy = await copyWithNew(join(scratch, 'copy'), { page: '/writing/about-a-new-project' });
if (copy.problem) throw new Error(copy.problem);
await picture(`${copy.site}/${what}/`, `${what}-with-a-write-up`, { viewport: SCREENS.wide, colorScheme: 'light' });
copy.server.close();

// A pointer drawn on the page, because a recording doesn't show the real one.
const pointer = () => addEventListener('DOMContentLoaded', () => {
  const dot = document.createElement('div');
  Object.assign(dot.style, { position: 'fixed', zIndex: 9, width: '18px', height: '18px', margin: '-9px 0 0 -9px', borderRadius: '50%', border: '3px solid #888', background: '#fff', pointerEvents: 'none', left: '-50px' });
  document.body.append(dot);
  addEventListener('mousemove', (e) => { dot.style.left = `${e.clientX}px`; dot.style.top = `${e.clientY}px`; });
});
for (const [screen, viewport] of Object.entries(SCREENS)) {
  const context = await browser.newContext({ viewport, colorScheme: screen === 'phone' ? 'dark' : 'light', recordVideo: { dir: scratch, size: viewport } });
  await context.addInitScript(pointer);
  const page = await context.newPage();
  const wait = (ms) => page.waitForTimeout(ms);
  const follow = async (link) => {
    await link.scrollIntoViewIfNeeded();
    const box = await link.boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 25 });
    await wait(600);
    await link.click();
    await wait(1200);
  };
  const read = async () => {
    const end = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
    for (let y = 0; y < end; y += 12) { await page.mouse.wheel(0, 12); await wait(30); }
    await wait(800);
  };
  const main = page.locator('main');
  await page.goto(`${here}/${what === 'projects' ? '' : 'projects/'}`);
  await page.mouse.move(viewport.width / 2, viewport.height / 2);
  await wait(1000);
  if (what === 'projects') {
    await follow(page.locator('header nav').getByRole('link', { name: 'Projects' }));
    await read();
    await page.evaluate(() => scrollTo(0, 0));
    await page.locator('header nav a').last().focus();
    for (let n = 0; n < 5; n++) { await page.keyboard.press('Tab'); await wait(500); }
    await follow(main.getByRole('link', { name: 'This site', exact: true }));
  } else {
    await follow(main.getByRole('link', { name: 'the same projects by date' }));
    await read();
    await follow(main.getByRole('link', { name: 'This site', exact: true }));
    await page.goBack();
    await wait(800);
    await follow(main.getByRole('link', { name: 'The projects page' }));
  }
  const video = page.video();
  await context.close();
  const name = join(folder, `${what}-${screen}`), raw = await video.path();
  try { execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', raw, '-pix_fmt', 'yuv420p', '-movflags', '+faststart', `${name}.mp4`]); }
  catch (problem) {
    if (problem.code !== 'ENOENT') throw problem;
    renameSync(raw, `${name}.webm`); // no ffmpeg here
  }
}
await browser.close();
server.close();
rmSync(scratch, { recursive: true });
console.log(`Saved in ${folder}`);
