import { devices, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { Given, When, Then } from './setup.mjs';

const DEMO = '/demos/shading-with-dots/';
const FIGURES = { squares: 'squares.js', ball: 'ball.js' };
const colors = Object.fromEntries(JSON.parse(readFileSync('data/tokens.json', 'utf8')).color.tokens.map((t) => [t.name, t.value]));
const rgb = (hex) => [1, 3, 5].map((k) => parseInt(hex.slice(k, k + 2), 16)).join();

// The page in use: the phone when a scenario has one.
const at = (page, kept) => kept.phone ?? page;
const figure = (page, name) => page.locator(`live-figure[script="${FIGURES[name]}"]`);
const canvas = (page, name) => figure(page, name).locator('canvas');
const drawn = (page, name) => canvas(page, name).evaluate((c) => c.toDataURL());

async function start(page, kept) {
  await page.goto(DEMO);
  kept.found = {};
  for (const name of Object.keys(FIGURES)) {
    await figure(page, name).scrollIntoViewIfNeeded();
    await expect(canvas(page, name)).toBeVisible();
    await page.evaluate(() => document.fonts.ready.then(() => new Promise((next) => requestAnimationFrame(() => requestAnimationFrame(next)))));
    kept.found[name] = await drawn(page, name);
  }
}
async function place(page, name, across) {
  await canvas(page, name).scrollIntoViewIfNeeded();
  const box = await canvas(page, name).boundingBox();
  return [box.x + Math.min(box.width - 1, Math.max(0.5, box.width * across)), box.y + box.height / 2];
}

// Reads the drawing itself: which large squares are filled, and what share of the small pattern is.
const count = (page) => canvas(page, 'squares').evaluate((c) => {
  const g = c.getContext('2d', { willReadFrequently: true }), H = c.height, edge = Math.round(H * 0.08), s = Math.floor((H - edge * 2) / 4);
  const style = getComputedStyle(document.documentElement), one = (name) => { const h = style.getPropertyValue('--' + name).trim(); return [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16)).join(); };
  const color = (x, y) => [...g.getImageData(x, y, 1, 1).data.slice(0, 3)].join();
  let large = 0, signal = 0;
  for (let k = 0; k < 16; k++) {
    const seen = color(edge + (k % 4) * s + Math.round(s * 0.12), edge + (k >> 2) * s + Math.round(s * 0.12));
    if (seen !== one('figure-ground')) large++;
    if (seen === one('signal')) signal++;
  }
  const d = Math.min(2, devicePixelRatio), dot = Math.round((c.clientWidth < 420 ? 2 : 3) * d), size = Math.floor(s / dot) * 4 * dot;
  const { data } = g.getImageData(c.width - edge - size, edge + Math.round((s * 4 - size) / 2), size, size), ink = one('ink');
  let full = 0;
  for (let k = 0; k < data.length; k += 4) if ([data[k], data[k + 1], data[k + 2]].join() === ink) full++;
  return { large, signal, share: full / (data.length / 4) };
});
// How often the color changes along the rows of the ball picture, for each dot. Dots change it a lot, flat patches hardly.
const busy = (page) => canvas(page, 'ball').evaluate((c) => {
  const { data } = c.getContext('2d').getImageData(0, 0, c.width, c.height);
  let changes = 0;
  for (let k = 4; k < data.length; k += 4) if (data[k] !== data[k - 4]) changes++;
  return changes / (data.length / 4);
});

Given("I'm trying the demo about dots", async ({ page, kept }) => { await start(page, kept); });
Given("I'm trying the demo about dots on a phone", async ({ browser, baseURL, kept }) => {
  const phone = { ...devices['iPhone 13'] };
  delete phone.defaultBrowserType;
  kept.phone = await browser.newPage({ ...phone, baseURL });
  await start(kept.phone, kept);
});
When('I open the demo about dots', async ({ page, kept }) => { await (kept.plain ?? page).goto(DEMO); });
When('I choose {string} in the menu', async ({ page }, name) => { await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name }).click(); });
When('I choose {string} from the list', async ({ page }, name) => { await page.locator('main').getByRole('link', { name }).click(); });
When('I point {int}% of the way across the squares', async ({ page }, percent) => { await page.mouse.move(...await place(page, 'squares', percent / 100)); });
When(/^I move the line all the way to the (left|right)$/, async ({ page }, side) => { await page.mouse.move(...await place(page, 'ball', side === 'left' ? 0 : 1)); });
When(/^I press these keys on the (squares|ball): (.*)$/, async ({ page }, name, keys) => {
  await canvas(page, name).focus();
  for (const key of keys.split(', ')) await page.keyboard.press(key);
});
When(/^I press Reset under the (squares|ball)$/, async ({ page }, name) => { await figure(page, name).getByRole('button', { name: 'Reset' }).click(); });
When('I leave it alone for a second', async ({ page }) => { await page.waitForTimeout(1000); });

// Fingers. Playwright can only tap, so a drag goes to the browser as the touches it's made of.
async function drag(phone, from, to) {
  const browser = await phone.context().newCDPSession(phone);
  const touch = (type, points) => browser.send('Input.dispatchTouchEvent', { type, touchPoints: points.map(([x, y]) => ({ x, y })) });
  await touch('touchStart', [from]);
  for (let k = 1; k <= 10; k++) {
    await touch('touchMove', [[from[0] + (to[0] - from[0]) * k / 10, from[1] + (to[1] - from[1]) * k / 10]]);
    await phone.waitForTimeout(16);
  }
  await touch('touchEnd', []);
}
When('I tap three quarters of the way across the squares', async ({ kept }) => { await kept.phone.touchscreen.tap(...await place(kept.phone, 'squares', 0.75)); });
When('I drag a finger sideways to a quarter of the way across the squares', async ({ kept }) => {
  const from = await place(kept.phone, 'squares', 0.75);
  kept.scroll = await kept.phone.evaluate(() => scrollY);
  await drag(kept.phone, from, await place(kept.phone, 'squares', 0.25));
});
When('I swipe up over the squares', async ({ kept }) => {
  const [x, y] = await place(kept.phone, 'squares', 0.5);
  kept.scroll = await kept.phone.evaluate(() => scrollY);
  await drag(kept.phone, [x, y], [x, y - 200]);
});
Then("the page hasn't moved", async ({ kept }) => { expect(await kept.phone.evaluate(() => scrollY)).toBe(kept.scroll); });
Then('the page scrolls', async ({ kept }) => {
  await expect.poll(() => kept.phone.evaluate(() => scrollY)).toBeGreaterThan(kept.scroll + 50);
  await kept.phone.close();
});

Then("the demo opens, and the menu still shows I'm in {string}", async ({ page }, name) => {
  await expect(page).toHaveURL(DEMO);
  await expect(page.locator('nav [aria-current]')).toHaveText(name);
});
Then('exactly {int} of the 16 squares are filled', async ({ page, kept }, n) => {
  await expect.poll(async () => (await count(at(page, kept))).large).toBe(n);
  expect((await count(at(page, kept))).signal, 'only the last one filled stands out').toBe(n ? 1 : 0);
  await expect(canvas(at(page, kept), 'squares')).toHaveAttribute('aria-valuenow', String(n));
  kept.n = n;
});
Then('the small pattern is just as full', async ({ page, kept }) => { expect((await count(page)).share).toBe(kept.n / 16); });
Then(/^the (squares|ball) says? "(.*)"$/, async ({ page }, name, words) => { await expect(figure(page, name).locator('[aria-live]')).toHaveText(words); });
Then(/^the (squares|ball) (?:are|is) as I found (?:them|it)$/, async ({ page, kept }, name) => { await expect.poll(async () => await drawn(page, name) === kept.found[name]).toBe(true); });
Then('the whole ball is shaded with dots', async ({ page }) => { await expect.poll(() => busy(page)).toBeGreaterThan(0.1); });
Then('the whole ball is flat patches', async ({ page }) => { await expect.poll(() => busy(page)).toBeLessThan(0.03); });
Then('the line is at {int}', async ({ page }, n) => { await expect(canvas(page, 'ball')).toHaveAttribute('aria-valuenow', String(n)); });
Then('both figures are drawn in the dark colors', async ({ page }) => {
  for (const name of Object.keys(FIGURES)) {
    const used = () => canvas(page, name).evaluate((c) => {
      const { data } = c.getContext('2d').getImageData(0, 0, c.width, c.height), found = {};
      for (let k = 0; k < data.length; k += 4) { const seen = data.slice(k, k + 3).join(); found[seen] = (found[seen] ?? 0) + 1; }
      return Object.entries(found).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([seen]) => seen);
    });
    const known = [colors.ink, colors.panel, colors['figure-ground']].map((c) => rgb(c.dark));
    await expect.poll(async () => (await used()).every((seen) => known.includes(seen)), name).toBe(true);
  }
});
Then('both figures are pictures, each with its caption', async ({ kept }) => {
  for (const name of Object.keys(FIGURES)) {
    const picture = figure(kept.plain, name).getByRole('img');
    await picture.scrollIntoViewIfNeeded();
    await expect(picture).toBeVisible();
    await expect.poll(() => picture.evaluate((i) => i.complete && i.naturalWidth)).toBeGreaterThan(600);
    await expect(figure(kept.plain, name).locator('figcaption')).toBeVisible();
    await expect(canvas(kept.plain, name)).toHaveCount(0);
  }
  await kept.plain.close();
});
