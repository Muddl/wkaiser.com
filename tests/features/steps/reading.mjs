import { expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { pages, wake } from '../../pages.mjs';
import { Given, When, Then } from './setup.mjs';

const colors = Object.fromEntries(JSON.parse(readFileSync('data/tokens.json', 'utf8')).color.tokens.map((t) => [t.name, t.value]));
const rgb = (hex) => [1, 3, 5].map((k) => parseInt(hex.slice(k, k + 2), 16));

Given("my browser doesn't run scripts", async ({ browser, baseURL, kept }) => {
  kept.plain = await browser.newPage({ javaScriptEnabled: false, baseURL });
});
Given('my device is set to {word}', async ({ page }, colorScheme) => { await page.emulateMedia({ colorScheme }); });
Given("my screen is as wide as a phone's", async ({ page }) => { await page.setViewportSize({ width: 390, height: 844 }); });
When('my device turns dark', async ({ page }) => { await page.emulateMedia({ colorScheme: 'dark' }); });
When("I open an address that doesn't exist", async ({ page }) => {
  const answer = await page.goto('/not/a/real/page');
  expect(answer.status()).toBe(404);
});

Then('every page has all of its words', async ({ page, kept }) => {
  const words = (p) => p.locator('main').evaluate((m) => [...m.querySelectorAll('h1,h2,h3,p,li,td,th,pre,figcaption')].map((e) => e.textContent.trim()));
  for (const path of [...pages, '/404.html']) {
    await kept.plain.goto(path);
    await page.goto(path);
    await wake(page);
    const without = await words(kept.plain), withScripts = await words(page);
    // A live figure adds how to use it to the end of its caption. Nothing else may differ.
    expect(withScripts.length, path).toBe(without.length);
    withScripts.forEach((text, i) => expect(text.startsWith(without[i]) && without[i] !== '' || text === '', `${path}: ${text}`).toBe(true));
  }
  await kept.plain.close();
});

Then('no word in the middle of its title is on a line by itself', async ({ page }) => {
  for (const width of [360, 375, 390, 412, 430]) {
    await page.setViewportSize({ width, height: 844 });
    const lines = await page.locator('h1').evaluate((h1) => {
      const text = h1.firstChild, found = {};
      for (const { index, 0: word } of text.data.matchAll(/\S+/g)) {
        const range = document.createRange();
        range.setStart(text, index);
        range.setEnd(text, index + word.length);
        (found[Math.round(range.getBoundingClientRect().top)] ??= []).push(word);
      }
      return Object.values(found);
    });
    for (const line of lines.slice(1, -1)) expect(line.length, `"${line.join(' ')}" at ${width}px`).toBeGreaterThan(1);
  }
});

const LOOKS = { 'ink on banknote paper': 'light', 'cream on coffee': 'dark' };
Then(/^the page is (ink on banknote paper|cream on coffee)$/, async ({ page, kept }, look) => {
  kept.look = LOOKS[look];
  await expect(page.locator('body')).toHaveCSS('background-color', `rgb(${rgb(colors.page[kept.look]).join(', ')})`);
  await expect(page.locator('body')).toHaveCSS('color', `rgb(${rgb(colors.ink[kept.look]).join(', ')})`);
});
Then('the picture is drawn in the same colors', async ({ page, kept }) => {
  const used = () => page.locator('live-figure canvas').evaluate((c) => {
    const { data } = c.getContext('2d').getImageData(0, 0, c.width, c.height), found = new Set();
    for (let i = 0; i < data.length; i += 4) found.add(data.slice(i, i + 3).join());
    return [...found].sort();
  });
  await expect.poll(used).toEqual([colors.ink, colors.panel].map((c) => rgb(c[kept.look]).join()).sort());
});
Then("I'm told {string}", async ({ page }, words) => { await expect(page.locator('h1')).toHaveText(words); });
Then('I can go on to the home page', async ({ page }) => {
  await page.getByRole('link', { name: 'The home page' }).click();
  await expect(page).toHaveURL('/');
  await page.goBack();
});
Then('I can go on to everything Wade has written', async ({ page }) => {
  await page.getByRole('link', { name: 'Everything I’ve written' }).click();
  await expect(page.locator('h1')).toHaveText('Writing');
});
