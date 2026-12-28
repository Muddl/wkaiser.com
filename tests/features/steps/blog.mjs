import AxeBuilder from '@axe-core/playwright';
import { expect } from '@playwright/test';
import { createBdd } from 'playwright-bdd';
import { readFileSync } from 'node:fs';
import { SAMPLES, publishBlog } from '../../samples.mjs';
import { wake } from '../../pages.mjs';
import { test as base } from './setup.mjs';

const SITE = 'https://wkaiser.com';
export const test = base.extend({
  // Builds each version of the blog once, however many scenarios use it.
  blogs: [async ({}, use) => { // eslint-disable-line no-empty-pattern
    const made = new Map();
    await use((posts, address) => {
      const key = JSON.stringify([posts, address]);
      if (!made.has(key)) made.set(key, publishBlog(posts, address));
      return made.get(key);
    });
    for (const blog of made.values()) (await blog).close();
  }, { scope: 'worker' }],
});
const { Given, When, Then } = createBdd(test);

const READY = ['/blog/a-short-one/', '/blog/every-kind-of-block/', '/blog/for-people/'];
const footer = (page) => page.locator('footer');
const posts = (page) => page.locator('main .timeline > li');
// The feed as a feed reader sees it.
export const feed = (page, text) => page.evaluate((xml) => {
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  const get = (e, name) => e.getElementsByTagName(name)[0]?.textContent ?? null;
  const channel = doc.querySelector('rss > channel');
  return {
    broken: doc.querySelector('parsererror')?.textContent ?? null,
    version: doc.documentElement.getAttribute('version'),
    title: get(channel, 'title'), link: get(channel, 'link'), description: get(channel, 'description'), language: get(channel, 'language'),
    self: channel.getElementsByTagName('atom:link')[0]?.getAttribute('href'),
    items: [...channel.querySelectorAll('item')].map((i) => ({
      title: get(i, 'title'), link: get(i, 'link'), id: get(i, 'guid'), date: get(i, 'pubDate'), description: get(i, 'description'), content: get(i, 'content:encoded'),
    })),
  };
}, text);
const theFeed = (page, kept) => feed(page, kept.blog.read('feed.xml'));

Given('the blog has posts', async ({ blogs, kept }) => { kept.blog = await blogs(SAMPLES); });
Given('the blog has posts, and the site lives at {string}', async ({ blogs, kept }, address) => { kept.blog = await blogs(SAMPLES, address); });
Given('the blog has no posts yet', async ({ blogs, kept }) => { kept.blog = await blogs([]); });
Given(/^Wade has written "(.*)", and (?:it's still a draft|its date hasn't come)$/, async ({ blogs, kept }, title) => {
  kept.blog = await blogs(SAMPLES);
  kept.title = title;
  kept.path = `/blog/${SAMPLES.find((name) => readFileSync(`tests/samples/blog/${name}/index.md`, 'utf8').includes(`title: ${title}`))}/`;
});

When('I follow {string} at the bottom of the home page', async ({ page, kept }, name) => {
  await page.goto(kept.blog.url + '/');
  await footer(page).getByRole('link', { name, exact: true }).click();
});
When('I open the blog', async ({ page, kept }) => { await page.goto(kept.blog.url + '/blog/'); });
When('I open the Writing page', async ({ page, kept }) => { await page.goto(kept.blog.url + '/writing/'); });
When('I pick {string}', async ({ page }, name) => { await page.locator('main').getByRole('link', { name, exact: true }).click(); });
When("I press Tab until I'm on {string}", async ({ page }, name) => {
  const link = page.locator('main').getByRole('link', { name, exact: true });
  for (let n = 0; n < 30 && !(await link.evaluate((e) => e === document.activeElement)); n++) await page.keyboard.press('Tab');
  await expect(link).toBeFocused();
});
When('I press Enter', async ({ page }) => { await page.keyboard.press('Enter'); });

Then("I'm told there's nothing to read yet, and where the RSS feed is", async ({ page }) => {
  await expect(page.locator('main')).toContainText('No posts yet.');
  await expect(posts(page)).toHaveCount(0);
  for (const part of ['main', 'footer']) await expect(page.locator(part).getByRole('link', { name: 'RSS feed' })).toHaveAttribute('href', '/feed.xml');
});
Then("the Writing page doesn't list any posts", async ({ page, kept }) => {
  await page.goto(kept.blog.url + '/writing/');
  await expect(page.locator('main')).not.toContainText(/blog/i);
});
Then('I see these posts, in this order:', async ({ page }, table) => {
  await expect(posts(page)).toHaveCount(table.hashes().length);
  for (const [n, post] of table.hashes().entries()) {
    await expect(posts(page).nth(n).locator('time')).toHaveText(post.date);
    await expect(posts(page).nth(n).getByRole('heading', { level: 2 })).toHaveText(post.title);
    await expect(posts(page).nth(n).locator('p')).toHaveText(post.about);
  }
});
Then('the newest posts are listed under {string}', async ({ page }, heading) => {
  const list = page.locator('section', { has: page.getByRole('heading', { name: heading, level: 2 }) });
  await expect(list.locator('li')).toHaveText(['Short & sweet: is 1 < 2?', 'Every kind of block', 'A post for people']);
});
Then('I can read {string}', async ({ page }, words) => { await expect(page.locator('main').getByText(words)).toBeVisible(); });
Then('I can see it was posted on {string}', async ({ page }, date) => {
  const time = page.locator('main aside time');
  await expect(time).toBeVisible();
  await expect(time).toHaveText(date);
  expect(new Date(await time.getAttribute('datetime')).toISOString().slice(0, 10)).toBe(new Date(date + ' UTC').toISOString().slice(0, 10));
});
Then('I can see where the keyboard is', async ({ page }) => {
  expect(await page.evaluate(() => getComputedStyle(document.activeElement).outlineStyle)).toBe('solid');
});

Then('the blog and every post fit screens from {int} to {int} pixels wide', async ({ page, kept }, least, most) => {
  for (const path of ['/blog/', '/writing/', ...READY]) for (const width of [least, 390, 768, 1280, most]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(kept.blog.url + path);
    await wake(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth), `${path} at ${width}px`).toBeLessThanOrEqual(width);
  }
});
Then('the blog and every post are accessible', async ({ page, kept }) => {
  for (const path of ['/blog/', '/writing/', ...READY]) {
    await page.goto(kept.blog.url + path);
    await wake(page);
    const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
    expect(violations.map((v) => `${path} ${v.id}: ${v.nodes.map((n) => n.target).join(', ')}`)).toEqual([]);
  }
});
Then('the blog and every post ask no other company for anything', async ({ page, kept }) => {
  const outside = [], problems = [];
  page.on('request', (r) => { if (!r.url().startsWith(kept.blog.url) && !r.url().startsWith('data:')) outside.push(r.url()); });
  page.on('console', (m) => { if (m.type() === 'error') problems.push(m.text()); });
  for (const path of ['/blog/', ...READY]) { await page.goto(kept.blog.url + path); await wake(page); }
  expect(outside).toEqual([]);
  expect(problems).toEqual([]);
});
Then('the post has all of its words, pictures and captions', async ({ kept }) => {
  await kept.plain.goto(kept.blog.url + '/blog/every-kind-of-block/');
  await expect(kept.plain.locator('main')).toContainText('Someone else’s words, in a quote.');
  await expect(kept.plain.locator('main img')).toHaveCount(2);
  for (const image of await kept.plain.locator('main img').all()) {
    await image.scrollIntoViewIfNeeded();
    await expect.poll(() => image.evaluate((i) => i.naturalWidth)).toBeGreaterThan(0);
  }
  await expect(kept.plain.locator('main figcaption')).toHaveCount(4);
  await kept.plain.close();
});

Then("it isn't on the blog, in the feed, in the sitemap or in llms.txt", ({ kept }) => {
  for (const file of ['blog/index.html', 'writing/index.html', 'feed.xml', 'sitemap.xml', 'llms.txt']) {
    expect(kept.blog.read(file), file).not.toContain(kept.title);
    expect(kept.blog.read(file), file).not.toContain(kept.path);
  }
});
Then('its address leads nowhere', async ({ page, kept }) => {
  expect((await page.goto(kept.blog.url + kept.path)).status()).toBe(404);
  expect(kept.blog.has(`${kept.path}index.md`)).toBe(false);
});

Then("a post says it's a blog post, by Wade, with its date", async ({ page, kept }) => {
  await page.goto(kept.blog.url + '/blog/every-kind-of-block/');
  await expect(page.locator('meta[property="og:type"]')).toHaveAttribute('content', 'article');
  const data = JSON.parse(await page.locator('script[type="application/ld+json"]').textContent());
  expect(data).toMatchObject({ '@type': 'BlogPosting', headline: 'Every kind of block', url: `${SITE}/blog/every-kind-of-block/`, datePublished: '2026-11-20', author: { name: 'Wade Kaiser' } });
});
Then('llms.txt lists the posts that are for everyone under {string}', ({ kept }, heading) => {
  const part = kept.blog.read('llms.txt').split(/^## /m).find((p) => p.startsWith(heading + '\n'));
  expect([...part.matchAll(/\]\((.*?)\)/g)].map((m) => m[1])).toEqual(READY.slice(0, 2).map((path) => `${SITE}${path}index.md`));
  expect(kept.blog.read('llms.txt').match(/\/blog\//g), 'and nowhere else').toHaveLength(2);
});
Then('each of those has a markdown copy', ({ kept }) => { for (const path of READY.slice(0, 2)) expect(kept.blog.read(`${path}index.md`)).toMatch(/^# /); });
Then('{string} is on the blog and in the sitemap', async ({ page, kept }, title) => {
  await page.goto(kept.blog.url + '/blog/');
  await page.getByRole('link', { name: title }).click();
  await expect(page.locator('h1')).toHaveText(title);
  kept.path = new URL(page.url()).pathname;
  expect(kept.blog.read('sitemap.xml')).toContain(`<loc>${SITE}${kept.path}</loc>`);
});
Then("it isn't in llms.txt, and it has no markdown copy", ({ kept }) => {
  expect(kept.blog.read('llms.txt')).not.toContain(kept.path);
  expect(kept.blog.has(`${kept.path}index.md`)).toBe(false);
});
Then('robots.txt asks AI crawlers to skip it', ({ kept }) => { expect(kept.blog.read('robots.txt')).toContain(`Disallow: ${kept.path}\n`); });

// The feed
Then('a feed reader can find the feed from every page', async ({ page, kept }) => {
  for (const path of ['/', '/about/', '/writing/', '/blog/', ...(kept.blog.has('blog/a-short-one') ? READY : [])]) {
    await page.goto(kept.blog.url + path);
    await expect(page.locator('link[rel=alternate][type="application/rss+xml"]'), path).toHaveAttribute('href', `${SITE}/feed.xml`);
  }
});
Then(/^the feed is well formed, and (says where it lives|has no posts)$/, async ({ page, kept }, what) => {
  const found = await theFeed(page, kept);
  expect(found).toMatchObject({ broken: null, version: '2.0', link: `${SITE}/blog/`, self: `${SITE}/feed.xml`, language: 'en-US' });
  expect(found.title).toBeTruthy();
  expect(found.description).toBeTruthy();
  if (what === 'has no posts') expect(found.items).toEqual([]);
});
Then('the feed has these posts, in this order:', async ({ page, kept }, table) => {
  const { items } = await theFeed(page, kept);
  expect(items.map(({ title, date }) => ({ title, date }))).toEqual(table.hashes());
  for (const item of items) expect(item.id).toBe(item.link);
});
When('I read {string} in a feed reader', async ({ page, kept }, title) => {
  kept.item = (await theFeed(page, kept)).items.find((i) => i.title === title);
  // A feed reader shows the post on a page of its own, and gets the rest from wkaiser.com.
  await page.route(`${SITE}/**`, async (route) => { await route.fulfill({ response: await route.fetch({ url: route.request().url().replace(SITE, kept.blog.url) }) }); });
  await page.route('https://reader.example/', (route) => route.fulfill({ contentType: 'text/html; charset=utf-8', body: `<!doctype html><title>Reader</title><main>${kept.item.content}</main>` }));
  await page.goto('https://reader.example/');
});
Then('I get the same words as on the site', async ({ page, kept, context }) => {
  const words = (p) => p.locator('main').evaluate((m) => [...m.querySelectorAll('h2,p,li,td,th,pre,figcaption')].filter((e) => !e.closest('.title-block') && !e.querySelector('time')).map((e) => e.textContent.trim()).sort());
  const site = await context.newPage();
  await site.route('**/shade.js', (route) => route.abort()); // or the live figure adds its instructions
  await site.goto(kept.blog.url + new URL(kept.item.link).pathname);
  expect((await words(page)).length).toBeGreaterThan(10);
  expect(await words(page)).toEqual(await words(site));
  expect(kept.item.description).toBe('A test post with one of everything a post can hold.');
});
Then('every picture and clip loads', async ({ page }) => {
  await expect(page.locator('img')).toHaveCount(2);
  for (const image of await page.locator('img').all()) {
    await image.scrollIntoViewIfNeeded();
    await expect.poll(() => image.evaluate((i) => i.naturalWidth)).toBeGreaterThan(0);
  }
  await expect(page.locator('video')).toHaveCount(1);
  for (const name of ['src', 'poster']) {
    const address = await page.locator('video').getAttribute(name);
    expect(address).toMatch(/^https:\/\/wkaiser\.com\/blog\/every-kind-of-block\/clip/);
    expect(await page.evaluate(async (a) => new Promise((done) => { const i = document.createElement(a.endsWith('.png') ? 'img' : 'video'); i.onload = i.onloadedmetadata = () => done(true); i.onerror = () => done(false); i.src = a; }), address), address).toBe(true);
  }
});
Then('every link goes to a full address that works', async ({ page, kept }) => {
  const links = await page.locator('main a').evaluateAll((all) => all.map((a) => a.getAttribute('href')));
  expect(links).toEqual([`${SITE}/about/`, 'https://example.com/', `${SITE}/blog/every-kind-of-block/#a-second-heading`, `${SITE}/blog/every-kind-of-block/clip.mp4`]);
  for (const link of links.filter((l) => new URL(l).origin === SITE)) expect((await page.request.get(link.replace(SITE, kept.blog.url))).status(), link).toBe(200);
});
Then('the live figure is a picture with its caption', async ({ page }) => {
  const figure = page.locator('figure', { hasText: 'A live figure, with one picture for day and one for night.' });
  await expect(figure.locator('img')).toHaveAttribute('src', `${SITE}/blog/every-kind-of-block/shade.png`);
  await expect(page.locator('live-figure')).toHaveCount(0);
});
Then('nothing in it needs a script', ({ kept }) => { expect(kept.item.content).not.toMatch(/<script|<style|\son\w+=|\.js"/); });
Then("the feed says there's {string}, and links to it", async ({ page, kept }, title) => {
  kept.item = (await theFeed(page, kept)).items.find((i) => i.title === title);
  expect(kept.item.link).toBe(`${SITE}/blog/for-people/`);
});
Then('none of its words are in the feed', ({ kept }) => {
  expect(kept.item.content).toBeNull();
  expect(kept.blog.read('feed.xml')).not.toMatch(/only for people/);
});
Then('every address in the feed starts with {string}', ({ kept }, address) => {
  const xml = kept.blog.read('feed.xml').replaceAll('&#34;', '"').replaceAll('&quot;', '"');
  const found = [...xml.matchAll(/(?:href|src|poster)="([^"]*)"|<(?:link|guid[^>]*)>([^<]*)</g)].map((m) => m[1] ?? m[2]).filter((a) => a !== 'https://example.com/');
  expect(found.length).toBeGreaterThan(8);
  expect(found.filter((a) => !a.startsWith(address))).toEqual([]);
});
