import { expect } from '@playwright/test';
import { built } from '../../pages.mjs';
import { NEW, copyWithNew, listed } from '../../projects.mjs';
import { Given, When, Then } from './setup.mjs';

const month = (date) => new Date(date).toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const newestFirst = [...listed].sort((a, b) => String(b.started).localeCompare(String(a.started)));
const entries = (page) => page.locator('main .timeline > li');

Given('Wade lists a project that began on {string}', async ({ kept, $testInfo }, started) => { Object.assign(kept, await copyWithNew($testInfo.outputPath('copy'), { started })); });
Given('my screen is {int} pixels wide', async ({ page }, width) => { await page.setViewportSize({ width, height: 844 }); });

When('I choose {string}', async ({ page }, words) => { await page.locator('main').getByRole('link', { name: words, exact: true }).click(); });
When('I open the timeline', async ({ page, kept }) => { await page.goto(`${kept.site ?? ''}/timeline/`); });

Then('the timeline opens', async ({ page }) => {
  await expect(page).toHaveURL('/timeline/');
  await expect(page.locator('h1')).toHaveText('Timeline');
});
Then("I'm back on the projects page", async ({ page }) => { await expect(page).toHaveURL('/projects/'); });
Then('I see every project Wade has listed, newest first', async ({ page }) => {
  for (const { name, started } of listed) expect(started, `when ${name} began`).toMatch(/^\d{4}-\d\d-\d\d$/);
  await expect(entries(page).getByRole('heading')).toHaveText(newestFirst.map((p) => p.name));
});
Then('each one has the month it began, its name, its sentence and its kind', async ({ page }) => {
  for (const [n, { name, line, kind, started }] of newestFirst.entries()) {
    await expect(entries(page).nth(n).locator('time')).toHaveText(month(started));
    await expect(entries(page).nth(n).getByRole('heading')).toHaveText(name);
    await expect(entries(page).nth(n).locator('p')).toHaveText(`${line} ${kind}.`);
  }
});
Then('search engines and agents can read each month too', async ({ page }) => {
  expect(await entries(page).locator('time').evaluateAll((all) => all.map((t) => t.dateTime))).toEqual(newestFirst.map((p) => p.started.slice(0, 7)));
});
Then('it says {string}, below everything newer and above everything older', async ({ page }, words) => {
  const names = await entries(page).getByRole('heading').allTextContents(), at = names.indexOf(NEW.name);
  await expect(entries(page).nth(at).locator('time')).toHaveText(words);
  const months = await entries(page).locator('time').evaluateAll((all) => all.map((t) => t.dateTime));
  expect(months).toHaveLength(listed.length + 1);
  months.forEach((other, n) => { if (n < at) expect(other >= months[at]).toBe(true); if (n > at) expect(other <= months[at]).toBe(true); });
});
Then('it comes after {string} and before {string}', async ({ page }, newer, older) => {
  const names = await entries(page).getByRole('heading').allTextContents();
  const at = names.indexOf(NEW.name);
  expect([names[at - 1], names[at + 1]]).toEqual([newer, older]);
});
Then('only projects with a page to read are links', async ({ page }) => {
  expect(await entries(page).getByRole('link').allTextContents()).toEqual([...newestFirst.filter((p) => p.page).map((p) => p.name), NEW.name]);
});
Then(/^each month is (above|beside) the name of its project$/, async ({ page }, place) => {
  await expect(entries(page)).toHaveCount(listed.length);
  for (const entry of await entries(page).all()) {
    const when = await entry.locator('time').boundingBox(), name = await entry.getByRole('heading').boundingBox();
    if (place === 'above') expect(when.y + when.height).toBeLessThanOrEqual(name.y);
    else expect(when.x + when.width).toBeLessThanOrEqual(name.x);
  }
});
Then('the list follows the words above it without a gap', async ({ page }) => {
  const words = await page.locator('main .text p').last().boundingBox(), list = await page.locator('main .timeline').boundingBox();
  expect(list.y - words.y - words.height).toBeLessThan(80);
});
Then('llms.txt points to the timeline', () => { expect(built('llms.txt')).toContain('(https://wkaiser.com/timeline/index.md)'); });
Then('its markdown copy has every project with its month, newest first', () => {
  const lines = built('timeline/index.md').split('\n').filter((l) => l.startsWith('- '));
  expect(lines).toHaveLength(newestFirst.length);
  newestFirst.forEach(({ name, line, started }, n) => {
    expect(lines[n]).toContain(month(started));
    expect(lines[n]).toContain(name);
    expect(lines[n]).toContain(line);
  });
});
