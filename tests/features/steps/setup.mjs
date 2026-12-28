// The lines many scenarios share. What one line leaves for a later one goes in `kept`.
import { test as bdd, createBdd } from 'playwright-bdd';
import { expect } from '@playwright/test';

export const test = bdd.extend({
  kept: async ({}, use) => { // eslint-disable-line no-empty-pattern
    const kept = {};
    await use(kept);
    kept.server?.close(); // a copy of the site that a line started
  },
});
export const { Given, When, Then, After } = createBdd(test);

const PAGES = { 'the home page': '/', 'the sample write-up': '/writing/sample-write-up/' };

// Goes to a page and waits for its live figure, unless its script was lost.
export async function open(page, name, { figure = true } = {}) {
  await page.goto(PAGES[name]);
  await page.locator('live-figure').scrollIntoViewIfNeeded();
  if (figure) await expect(page.locator('live-figure canvas')).toBeVisible();
}

Given("I'm on {}", async ({ page }, name) => { await open(page, name); });
Given("I'm reading {}", async ({ page }, name) => { await open(page, name); });
When('I open the home page', async ({ page }) => { await open(page, 'the home page'); });
When('I read the sample write-up', async ({ page }) => { await open(page, 'the sample write-up', { figure: false }); });
