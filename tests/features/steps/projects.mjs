import { expect } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { built } from '../../pages.mjs';
import { serve } from '../../server.mjs';
import { Given, When, Then } from './setup.mjs';

// The list as Wade wrote it: a few "name: words" lines for each project.
const source = readFileSync('content/projects.md', 'utf8');
export const listed = source.split(/^---$/m)[1].split(/^ {2}- /m).slice(1).map((entry) => {
  const detail = (name) => entry.match(new RegExp(`^\\s*${name}: (.*)$`, 'm'))?.[1];
  return { name: detail('name'), line: detail('line'), kind: detail('kind'), started: detail('started'), page: detail('page'), links: [...entry.matchAll(/^\s+- (https:.*)$/gm)].map((m) => m[1]) };
});

// Builds a copy of the site with one more project at the top of the list, and opens that copy from then on.
export const NEW = { name: 'A new project', line: 'Only here for this test.', kind: 'Tool', started: '2020-02-03' };
export async function add(kept, folder, details) {
  const content = join(folder, 'content'), site = join(folder, 'site');
  cpSync('content', content, { recursive: true });
  if (details.page) {
    const folder = join(content, details.page);
    mkdirSync(folder, { recursive: true });
    writeFileSync(join(folder, 'index.md'), '---\ntitle: About a new project\ndescription: One more write-up, only here for this test.\ndate: 2026-01-01\n---\n\nHello.\n');
    writeFileSync(join(folder, 'thumb.svg'), '<svg class="thumb" viewBox="0 0 160 96" aria-hidden="true"><rect class="f-signal" x="60" y="28" width="40" height="40"/></svg>\n');
  }
  const entry = Object.entries({ ...NEW, ...details }).filter(([, value]) => value).map(([name, value]) => `${name}: ${value}`);
  writeFileSync(join(content, 'projects.md'), source.replace(/^projects:$/m, `projects:\n  - ${entry.join('\n    ')}\n    links:\n      - https://github.com/Muddl/a-new-project`));
  try { execFileSync('hugo', ['--panicOnWarning', '--contentDir', content, '--destination', site], { stdio: 'pipe' }); }
  catch (problem) { kept.problem = String(problem.stderr) + String(problem.stdout); return; }
  kept.server = await serve(0, site);
  kept.site = `http://localhost:${kept.server.address().port}`;
}

const rows = (page) => page.locator('main .row');
const added = (page) => page.locator('main .row, main .timeline li').filter({ has: page.getByRole('heading', { name: NEW.name }) });

Given('Wade lists a project without a write-up', async ({ kept, $testInfo }) => { await add(kept, $testInfo.outputPath('copy'), {}); });
Given('Wade links a project to its write-up', async ({ kept, $testInfo }) => { await add(kept, $testInfo.outputPath('copy'), { page: '/writing/about-a-new-project' }); });
Given(/^Wade lists a project without its (\w+)$/, async ({ kept, $testInfo }, detail) => { await add(kept, $testInfo.outputPath('copy'), { [detail]: '' }); });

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
