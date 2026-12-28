// These build a copy of the site with one more page in it, so the rules are tested even when no real page uses them.
import { expect } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Given, Then } from './setup.mjs';

const PAGE = '/writing/a-new-page/';
function publish(kept, folder, details) {
  const content = join(folder, 'content');
  cpSync('content', content, { recursive: true });
  mkdirSync(join(content, 'writing/a-new-page'), { recursive: true });
  // The Writing page is a draft until there's something in it.
  const list = join(content, 'writing/_index.md');
  writeFileSync(list, readFileSync(list, 'utf8').replace(/^draft: true\n/m, ''));
  writeFileSync(join(content, 'writing/a-new-page/index.md'), `---\ntitle: A new page\ndescription: One more page, only here for this test.\ndate: 2026-01-01\n${details}---\n\nHello.\n`);
  execFileSync('hugo', ['--quiet', '--panicOnWarning', '--contentDir', content, '--destination', join(folder, 'site')]);
  kept.read = (path) => readFileSync(join(folder, 'site', path), 'utf8');
  kept.has = (path) => existsSync(join(folder, 'site', path));
}

Given('Wade publishes a page with {string}', async ({ kept, $testInfo }, line) => { publish(kept, $testInfo.outputPath('people'), line + '\n'); });
Given('Wade publishes a page that says nothing about its audience', async ({ kept, $testInfo }) => { publish(kept, $testInfo.outputPath('everyone'), ''); });

Then("people can open it, and it's in the sitemap", ({ kept }) => {
  expect(kept.read(`${PAGE}index.html`)).toContain('<p>Hello.</p>');
  expect(kept.read('sitemap.xml')).toContain(`<loc>https://wkaiser.com${PAGE}</loc>`);
});
Then("it isn't in llms.txt", ({ kept }) => { expect(kept.read('llms.txt')).not.toContain(PAGE); });
Then('it has no markdown copy', ({ kept }) => {
  expect(kept.has(`${PAGE}index.md`)).toBe(false);
  expect(kept.read(`${PAGE}index.html`)).not.toContain('text/markdown');
});
Then('robots.txt asks every AI crawler we know of to skip it', ({ kept }) => {
  const known = [...readFileSync('hugo.toml', 'utf8').match(/^aiCrawlers = \[([\s\S]*?)^\]/m)[1].matchAll(/"(.*?)"/g)].map((m) => m[1]);
  const group = kept.read('robots.txt').split(/\n\s*\n/).find((part) => part.includes(`Disallow: ${PAGE}`));
  expect(known.length).toBeGreaterThan(5);
  expect([...group.matchAll(/^User-agent: (.*)$/gm)].map((m) => m[1])).toEqual(known);
});
Then('search results show no text from it', ({ kept }) => { expect(kept.read(`${PAGE}index.html`)).toMatch(/<meta name="robots" content="[^"]*nosnippet/); });
Then("it's in llms.txt, with a markdown copy", ({ kept }) => {
  expect(kept.read('llms.txt')).toContain(`- [A new page](https://wkaiser.com${PAGE}index.md): One more page`);
  expect(kept.read(`${PAGE}index.md`)).toMatch(/^# A new page\n[\s\S]*Hello\./);
});
Then('robots.txt asks nobody to skip it', ({ kept }) => { expect(kept.read('robots.txt')).not.toContain(PAGE); });
