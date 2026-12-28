// These build and serve the site as it goes online. The site the other scenarios visit also has the drafts.
import { expect } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { SITE } from '../../pages.mjs';
import { serve } from '../../server.mjs';
import { Given, When, Then, After } from './setup.mjs';

const GOOGLE = 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)';

async function online({ browser, kept, $testInfo }, settings = {}) {
  const folder = $testInfo.outputPath('site');
  execFileSync('hugo', ['--quiet', '--panicOnWarning', '--destination', folder], { env: { ...process.env, ...settings } });
  kept.server = await serve(0, folder);
  const { video } = $testInfo.project.use;
  kept.visitor = await browser.newContext({ baseURL: `http://localhost:${kept.server.address().port}`, userAgent: GOOGLE, javaScriptEnabled: false, ...(video?.mode === 'on' && { recordVideo: { dir: $testInfo.outputPath('video'), size: video.size } }) });
  kept.tab = await kept.visitor.newPage();
}
After(async ({ kept }) => { await kept.visitor?.close(); kept.server?.close(); });

Given('the site as it goes online', async ({ browser, kept, $testInfo }) => { await online({ browser, kept, $testInfo }); });
Given('the site as it goes online, with placeholder = true', async ({ browser, kept, $testInfo }) => {
  await online({ browser, kept, $testInfo }, { HUGO_PARAMS_PLACEHOLDER: 'true' });
});

// What a search engine reads on a page. A page can also be kept out by a header, so that counts too.
async function read(tab, path) {
  const answer = await tab.goto(path);
  const found = await tab.evaluate(() => {
    const get = (selector, name) => document.querySelector(selector)?.getAttribute(name) ?? '';
    return {
      title: document.title, description: get('meta[name=description]', 'content'), address: get('link[rel=canonical]', 'href'),
      robots: [...document.querySelectorAll('meta[name=robots], meta[name=googlebot]')].map((m) => m.content).join(', '),
      links: [...document.querySelectorAll('a[href]')].map((a) => new URL(a.href)).filter((url) => url.origin === location.origin).map((url) => url.pathname),
    };
  });
  return { path, status: answer.status(), header: answer.headers()['x-robots-tag'] ?? '', ...found };
}
const listed = (page) => page.status === 200 && !/noindex|none/i.test(`${page.robots} ${page.header}`);

When('a search engine follows robots.txt to the sitemap and opens every page', async ({ kept, $testInfo }) => {
  const get = async (path) => (await kept.visitor.request.get(path)).text();
  const robots = await get('/robots.txt');
  expect(robots.split(/\n\s*\n/)[0], 'everyone is let in').toMatch(/^User-agent: \*\nAllow: \/$/m);
  const map = robots.match(/^Sitemap: (.*)$/m)[1];
  expect(map).toBe(`${SITE}/sitemap.xml`);
  const paths = [...(await get('/sitemap.xml')).matchAll(/<loc>(.*?)<\/loc>/g)].map((found) => found[1].replace(SITE, ''));
  expect(paths).toContain('/');
  kept.found = [];
  for (const path of paths) {
    kept.found.push(await read(kept.tab, path));
    await $testInfo.attach(`page ${path}`, { body: await kept.tab.screenshot({ fullPage: true }), contentType: 'image/png' });
  }
  const report = kept.found.map((page) => `${listed(page) ? 'may be listed' : 'KEPT OUT     '}  ${page.path}\n    ${page.title}\n    ${page.description}\n    robots: ${page.robots || '(no limits)'}`);
  await $testInfo.attach('what a search engine reads', { body: report.join('\n\n'), contentType: 'text/plain' });
});

Then('every page may be listed, under its own address', ({ kept }) => {
  for (const page of kept.found) {
    expect(listed(page), `${page.path} may be listed`).toBe(true);
    expect(page.address).toBe(SITE + page.path);
  }
});
Then('every page has a title and a description that no other page has', ({ kept }) => {
  for (const part of ['title', 'description']) {
    const all = kept.found.map((page) => page[part]);
    expect(all.every(Boolean), `every page has a ${part}`).toBe(true);
    expect(new Set(all).size, `no ${part} is used twice`).toBe(all.length);
  }
});
Then('following the links from the home page finds the same pages', async ({ kept }) => {
  const seen = new Set(['/']);
  for (const path of seen) for (const link of (await read(kept.tab, path)).links) if (!/\.\w+$/.test(link)) seen.add(link);
  expect([...seen].sort()).toEqual(kept.found.map((page) => page.path).sort());
});
Then('no page may be listed', ({ kept }) => { expect(kept.found.filter(listed).map((page) => page.path)).toEqual([]); });

When("a search engine opens an address that doesn't exist", async ({ kept }) => { kept.found = [await read(kept.tab, '/not/a/real/page')]; });
Then("it's told that the page is missing and shouldn't be listed", ({ kept }) => {
  expect(kept.found[0]).toMatchObject({ status: 404, robots: 'noindex' });
});
