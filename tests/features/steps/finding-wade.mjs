import { expect } from '@playwright/test';
import { pages } from '../../pages.mjs';
import { When, Then } from './setup.mjs';

When('I look at the bottom of every page', async ({ page, kept }) => {
  kept.footers = {};
  for (const path of [...pages, '/404.html']) {
    await page.goto(path);
    const links = page.locator('.site-footer a');
    await links.first().scrollIntoViewIfNeeded();
    kept.footers[path] = await links.evaluateAll((all) => all.map((a) => [a.textContent, a.href]));
  }
});
Then("I can go on to Wade's LinkedIn and GitHub", ({ kept }) => {
  for (const [path, links] of Object.entries(kept.footers)) {
    expect(links, path).toContainEqual(['LinkedIn', 'https://www.linkedin.com/in/wkaiser']);
    expect(links, path).toContainEqual(['GitHub', 'https://github.com/Muddl']);
  }
});
Then('every project has a line about it and leads to its code, its site or its write-up', async ({ page }) => {
  const projects = await page.locator('main .row').all();
  expect(projects.length).toBeGreaterThan(0);
  for (const project of projects) {
    await project.scrollIntoViewIfNeeded();
    expect((await project.locator('p').textContent()).length).toBeGreaterThan(40);
    expect(await project.getByRole('heading').getByRole('link').getAttribute('href')).toMatch(/^(https:\/\/|\/)/);
  }
});
