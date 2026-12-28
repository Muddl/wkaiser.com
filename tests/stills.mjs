// Takes the still picture of every live figure, in day and night colors, and saves both beside the page.
// Run `npm run stills` after making or changing a figure. A new figure needs any PNG of the right size there first.
import { chromium } from '@playwright/test';
import { readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { globSync } from 'node:fs';
import { serve } from './server.mjs';

const server = await serve(4174);
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM });
for (const file of globSync('content/**/*.md')) {
  const names = [...(await readFile(file, 'utf8')).matchAll(/<live-figure[^>]*>\s*!\[[^\]]*\]\(([^)]+)\)/g)].map((found) => found[1]);
  if (!names.length) continue;
  const folder = dirname(file), address = folder.replace(/^content\/?/, '');
  for (const [colorScheme, ending] of [['light', ''], ['dark', '-night']]) {
    const page = await browser.newPage({ colorScheme, deviceScaleFactor: 2, viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' });
    await page.goto(`http://localhost:4174/${address ? address + '/' : ''}`);
    for (const [n, figure] of (await page.locator('live-figure').all()).entries()) {
      await figure.scrollIntoViewIfNeeded();
      const canvas = figure.locator('canvas');
      await canvas.waitFor();
      // The page adds the 1px frame, so it's left out here.
      await canvas.evaluate((c) => { c.style.border = '0'; });
      await page.waitForTimeout(300);
      const box = await canvas.boundingBox();
      const clip = { ...box, y: box.y + (await page.evaluate(() => scrollY)) };
      const target = join(folder, names[n].replace(/\.png$/, `${ending}.png`));
      await writeFile(target, await page.screenshot({ clip, fullPage: true }));
      console.log(target);
    }
    await page.close();
  }
}
await browser.close();
server.close();
