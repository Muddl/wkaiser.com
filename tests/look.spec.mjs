// Whether the site looks and behaves like the design language says, on every screen, in light and dark.
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { pages } from './pages.mjs';

const tokens = JSON.parse(readFileSync('data/tokens.json', 'utf8'));
const all = [...pages, '/404.html'];

// Scrolls to the end, so every live figure has started.
async function wake(page) {
  for (const figure of await page.locator('live-figure').all()) {
    await figure.scrollIntoViewIfNeeded();
    await expect(figure.locator('canvas')).toBeVisible();
  }
}

for (const path of all) {
  test(`${path} never scrolls sideways`, async ({ page }) => {
    for (const width of [320, 390, 768, 1280, 1920]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(path);
      await wake(page);
      expect(await page.evaluate(() => document.documentElement.scrollWidth), `at ${width}px`).toBeLessThanOrEqual(width);
    }
  });

  for (const colorScheme of ['light', 'dark']) {
    test(`${path} is accessible in ${colorScheme}`, async ({ page }) => {
      await page.emulateMedia({ colorScheme });
      await page.goto(path);
      await wake(page);
      const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
      expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(', ')}`)).toEqual([]);
    });
  }

  test(`${path} only uses the type in the design language`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto(path);
    await wake(page);
    const used = await page.evaluate(() => {
      const found = {}, walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      while (walk.nextNode()) {
        const e = walk.currentNode.parentElement;
        if (!walk.currentNode.data.trim() || e.closest('h1, script, video, :not(pre) > code')) continue; // titles shrink with the screen, and inline code with its text
        const s = getComputedStyle(e);
        found[`${parseFloat(s.fontSize)} ${s.fontFamily.split(',')[0].replaceAll('"', '')}`] = e.outerHTML.slice(0, 80);
      }
      return found;
    });
    const allowed = tokens.type.groups.flatMap((g) => g.styles.map((s) => `${parseFloat(s.fontSize)} ${tokens.type.families[g.family].split(',')[0].replaceAll('"', '')}`));
    expect(Object.entries(used).filter(([style]) => !allowed.includes(style))).toEqual([]);
  });

  test(`${path} asks no other company for anything, and rests when left alone`, async ({ page, baseURL }) => {
    const outside = [], problems = [];
    page.on('request', (r) => { if (!r.url().startsWith(baseURL) && !r.url().startsWith('data:')) outside.push(r.url()); });
    page.on('console', (m) => { if (m.type() === 'error') problems.push(m.text()); });
    page.on('pageerror', (e) => problems.push(e.message));
    await page.addInitScript(() => {
      window.frames_ = 0;
      const ask = window.requestAnimationFrame.bind(window);
      window.requestAnimationFrame = (f) => { window.frames_++; return ask(f); };
    });
    await page.goto(path);
    await wake(page);
    expect(outside).toEqual([]);
    expect(problems).toEqual([]);
    const before = await page.evaluate(() => window.frames_);
    await page.waitForTimeout(500);
    expect(await page.evaluate(() => window.frames_) - before, 'nothing draws by itself').toBe(0);
    expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
  });

  test(`${path} says the same with scripts off`, async ({ page, browser, baseURL }) => {
    const words = (p) => p.locator('main').evaluate((m) => [...m.querySelectorAll('h1,h2,h3,p,li,td,th,pre,figcaption')].map((e) => e.textContent.trim()));
    const plain = await browser.newPage({ javaScriptEnabled: false, baseURL });
    await plain.goto(path);
    const without = await words(plain);
    await plain.close();
    await page.goto(path);
    await wake(page);
    // A live figure adds how to use it to the end of its caption. Nothing else may differ.
    const withScripts = await words(page);
    expect(withScripts).toHaveLength(without.length);
    withScripts.forEach((text, i) => expect(text.startsWith(without[i]), text).toBe(true));
  });
}

test('colors only come from the design language', () => {
  const css = readFileSync('assets/css/site.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const values = [...css.matchAll(/:\s*([^;{}]+)[;}]/g)].map((m) => m[1]);
  expect(values.filter((v) => /#[0-9a-f]{3,8}\b|\b(rgba?|hsla?|oklch|color-mix|(linear|radial|conic)-gradient)\(|\b(white|black|red|green|blue|gray|grey|orange|yellow|brown)\b/i.test(v))).toEqual([]);
  expect(css).not.toMatch(/box-shadow|text-shadow|opacity/);
});

test('the triangle works with a keyboard, and resets', async ({ page }) => {
  await page.goto('/writing/sample-write-up/');
  await wake(page);
  const figure = page.locator('live-figure'), canvas = figure.locator('canvas');
  const picture = () => canvas.evaluate((c) => c.toDataURL());
  const first = await picture();
  await canvas.focus();
  await page.keyboard.press('2');
  await expect(figure.locator('[aria-live]')).toHaveText('Corner 2 picked.');
  await page.keyboard.press('ArrowRight');
  expect(await picture()).not.toBe(first);
  await figure.getByRole('button', { name: 'Reset' }).click();
  expect(await picture()).toBe(first);
});

test('the light on the home page follows a pointer and the arrow keys', async ({ page }) => {
  await page.goto('/');
  await wake(page);
  const canvas = page.locator('live-figure canvas');
  await expect(canvas).toHaveAttribute('aria-valuenow', '-50');
  await canvas.press('ArrowRight');
  await expect(canvas).toHaveAttribute('aria-valuenow', '-40');
  const box = await canvas.boundingBox();
  await page.mouse.move(box.x + box.width * 0.9, box.y + box.height / 2);
  await expect(canvas).toHaveAttribute('aria-valuenow', '80');
});

test('a live figure stays a picture when its script is lost', async ({ page }) => {
  await page.route('**/triangle.js', (route) => route.abort());
  await page.goto('/writing/sample-write-up/');
  await page.locator('live-figure').scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);
  await expect(page.locator('live-figure img')).toBeVisible();
  await expect(page.locator('live-figure canvas')).toHaveCount(0);
});
