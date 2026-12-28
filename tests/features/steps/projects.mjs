import { expect } from '@playwright/test';
import { built } from '../../pages.mjs';
import { NEW, copyWithNew, listed } from '../../projects.mjs';
import { Given, When, Then } from './setup.mjs';

// Lines that need a list Wade hasn't written open a copy of the site from then on.
const copy = async (kept, folder, details) => { Object.assign(kept, await copyWithNew(folder, details)); };

const rows = (page) => page.locator('main .row');
const added = (page) => page.locator('main .row, main .timeline li').filter({ has: page.getByRole('heading', { name: NEW.name }) });

Given('Wade lists a project without a write-up', async ({ kept, $testInfo }) => { await copy(kept, $testInfo.outputPath('copy'), {}); });
Given('Wade links a project to its write-up', async ({ kept, $testInfo }) => { await copy(kept, $testInfo.outputPath('copy'), { page: '/writing/about-a-new-project' }); });
Given(/^Wade lists a project without its (\w+)$/, async ({ kept, $testInfo }, detail) => { await copy(kept, $testInfo.outputPath('copy'), { [detail]: '' }); });

When('I choose Projects from the menu on the home page', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Projects' }).click();
  await expect(page.locator('h1')).toHaveText('Projects');
  await expect(page.getByRole('link', { name: 'Projects', exact: true })).toHaveAttribute('aria-current', 'page');
});
When('I open the projects page', async ({ page, kept }) => { await page.goto(`${kept.site ?? ''}/projects/`); });
When('I follow {string}', async ({ page }, words) => {
  await page.route('https://github.com/**', (route) => route.fulfill({ contentType: 'text/html', body: 'GitHub, for this test' }));
  await page.getByRole('link', { name: words }).click();
});

Then('I see every project Wade has listed, in the order he chose', async ({ page }) => {
  expect(listed.length).toBeGreaterThan(0);
  await expect(rows(page).getByRole('heading')).toHaveText(listed.map((p) => p.name));
});
Then("each one says what it's for, what kind of thing it is and where to find it", async ({ page }) => {
  for (const [n, project] of listed.entries()) {
    await expect(rows(page).nth(n).locator('p')).toHaveText(`${project.line} ${project.kind}.`);
    expect(project.links.length, project.name).toBeGreaterThan(0);
    expect(await rows(page).nth(n).locator('li a').evaluateAll((all) => all.map((a) => a.href.replace(/\/$/, '')))).toEqual(project.links.map((l) => l.replace(/\/$/, '')));
  }
});
Then('I arrive at {string}', async ({ page }, address) => { await expect(page).toHaveURL(address); });
Then("the name of that project isn't a link", async ({ page }) => {
  await expect(added(page)).toHaveCount(1);
  await expect(added(page).getByRole('heading').getByRole('link')).toHaveCount(0);
});
Then("it still says what it's for and where to find it", async ({ page }) => {
  await expect(added(page)).toContainText(NEW.line);
  await expect(added(page).getByRole('link', { name: 'a-new-project on GitHub' })).toBeVisible();
  await expect(added(page).locator('svg')).toHaveCount(0);
});
Then("the write-up's drawing is beside that project", async ({ page }) => { await expect(added(page).locator('svg.thumb')).toBeVisible(); });
Then('following the name of that project takes me to the write-up', async ({ page, kept }) => {
  await added(page).getByRole('link', { name: NEW.name, exact: true }).click();
  await expect(page).toHaveURL(`${kept.site}/writing/about-a-new-project/`);
});
Then("the site isn't built, and Wade is told the project is missing its {string}", async ({ kept }, detail) => {
  expect(kept.problem).toContain(`the project "${NEW.name}" is missing "${detail}"`);
});
Then('the Tab key takes me through every link in the list, in order', async ({ page }) => {
  const links = page.locator('main a');
  const count = await links.count();
  expect(count).toBeGreaterThan(listed.length);
  await page.locator('header nav a').last().focus();
  for (let n = 0; n < count; n++) {
    await page.keyboard.press('Tab');
    await expect(links.nth(n)).toBeFocused();
  }
});
Then('llms.txt points to the projects page', () => { expect(built('llms.txt')).toContain('(https://wkaiser.com/projects/index.md)'); });
Then('its markdown copy has every project, with the same words and links', () => {
  const copy = built('projects/index.md');
  let last = -1;
  for (const { name, line, links } of listed) {
    const at = copy.indexOf(`**${name}**`) > -1 ? copy.indexOf(`**${name}**`) : copy.indexOf(`**[${name}](`);
    expect(at, `${name} comes after the one before it`).toBeGreaterThan(last);
    last = at;
    expect(copy).toContain(line);
    for (const link of links) expect(copy).toContain(`(${link})`);
  }
});
