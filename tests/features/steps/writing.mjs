// These build the site as it goes online, without drafts. The site the other scenarios visit has them.
import { expect } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, globSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Given, Then } from './setup.mjs';

Given('every write-up is still a draft', ({ kept, $testInfo }) => {
  const content = $testInfo.outputPath('content');
  kept.site = $testInfo.outputPath('site');
  cpSync('content', content, { recursive: true });
  for (const file of globSync(`${content}/writing/**/*.md`)) {
    writeFileSync(file, readFileSync(file, 'utf8').replace(/^draft:.*\n/m, '').replace('---\n', '---\ndraft: true\n'));
  }
  execFileSync('hugo', ['--quiet', '--panicOnWarning', '--contentDir', content, '--destination', kept.site]);
});

Then('no page mentions Writing', ({ kept }) => {
  for (const file of globSync(`${kept.site}/**/*.{html,txt,xml}`)) expect(readFileSync(file, 'utf8'), file).not.toMatch(/>Writing<|## Writing|\/writing\/|href=""/);
});
Then("the drafts aren't online", ({ kept }) => { expect(existsSync(join(kept.site, 'writing'))).toBe(false); });
Then('the menu and the home page lead to it', ({ kept }) => {
  const home = kept.read('index.html');
  expect(home).toMatch(/<nav[^>]*>[^]*?<a href="\/writing\/">Writing<\/a>[^]*?<\/nav>/);
  expect(home).toContain('<a href="/writing/a-new-page/">A new page</a>');
  expect(kept.read('writing/index.html')).toContain('<a href="/writing/a-new-page/">A new page</a>');
});
