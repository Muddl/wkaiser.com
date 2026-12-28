// Photographs and films the blog and its feed, with the sample posts and without any.
// Run from the top of the repository: node .claude/skills/test-the-blog/evidence.mjs [folder]
import { chromium } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { wake } from '../../../tests/pages.mjs';
import { publishBlog } from '../../../tests/samples.mjs';

const SITE = 'https://wkaiser.com', READER = 'https://reader.example/';
const folder = process.argv[2] ?? 'test-results/blog-evidence';
rmSync(folder, { recursive: true, force: true });
mkdirSync(folder, { recursive: true });
const empty = await publishBlog([]), full = await publishBlog();
writeFileSync(join(folder, 'feed-empty.xml'), empty.read('feed.xml'));
writeFileSync(join(folder, 'feed.xml'), full.read('feed.xml'));
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM });

// A bare feed reader: titles on the left, the chosen post on the right, in its own type and colors.
// It gets everything from wkaiser.com's addresses, answered here by the sample site.
async function openReader(page) {
  await page.route(`${SITE}/**`, async (route) => { await route.fulfill({ response: await route.fetch({ url: route.request().url().replace(SITE, full.url) }) }); });
  await page.route(`${READER}**`, (route) => route.fulfill({ contentType: 'text/html; charset=utf-8', body: `<!doctype html><title>A feed reader</title>
    <style>body{margin:0;display:flex;font:16px/1.5 system-ui;color:#222;background:#fff}nav{flex:0 0 260px;padding:20px;background:#eef;min-height:100vh}button{display:block;width:100%;text-align:left;font:inherit;padding:10px;margin:6px 0}main{padding:20px 40px;max-width:640px}img,video{max-width:100%;height:auto}</style>
    <nav><b></b></nav><main>Pick a post.</main>` }));
  await page.goto(READER);
  await page.evaluate((xml) => {
    const doc = new DOMParser().parseFromString(xml, 'application/xml'), get = (e, n) => e.getElementsByTagName(n)[0]?.textContent;
    document.querySelector('b').textContent = get(doc, 'title');
    for (const item of doc.querySelectorAll('item')) {
      const button = document.createElement('button');
      button.textContent = get(item, 'title');
      button.onclick = () => {
        const link = Object.assign(document.createElement('a'), { href: get(item, 'link'), textContent: 'Read it on the site' });
        document.querySelector('main').innerHTML = get(item, 'content:encoded') ?? '';
        document.querySelector('main').prepend(Object.assign(document.createElement('h1'), { textContent: get(item, 'title') }), link);
      };
      document.querySelector('nav').append(button);
    }
  }, full.read('feed.xml'));
}

// Pictures
const VIEWS = { 'wide-light': [1280, 'light'], 'wide-dark': [1280, 'dark'], 'phone-light': [390, 'light'], 'phone-dark': [390, 'dark'] };
const PAGES = { 'blog-empty': [empty, '/blog/'], blog: [full, '/blog/'], 'long-post': [full, '/blog/every-kind-of-block/'], 'short-post': [full, '/blog/a-short-one/'], writing: [full, '/writing/'] };
for (const [view, [width, colorScheme]] of Object.entries(VIEWS)) {
  const page = await browser.newPage({ viewport: { width, height: 844 }, colorScheme, deviceScaleFactor: 2 });
  for (const [name, [site, path]] of Object.entries(PAGES)) {
    await page.goto(site.url + path);
    await wake(page);
    for (const image of await page.locator('img').all()) await image.scrollIntoViewIfNeeded();
    await page.evaluate(() => scrollTo(0, 0));
    await page.screenshot({ path: join(folder, `${name}-${view}.png`), fullPage: true });
  }
  await page.close();
}
const reader = await browser.newPage({ viewport: { width: 1000, height: 844 }, deviceScaleFactor: 2 });
await openReader(reader);
await reader.getByRole('button', { name: 'Every kind of block' }).click();
await reader.waitForLoadState('networkidle');
await reader.screenshot({ path: join(folder, 'feed-reader.png'), fullPage: true });
await reader.close();

// The film. A band at the bottom says what is happening. It's only in the film.
const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, recordVideo: { dir: folder, size: { width: 1280, height: 800 } } });
const page = await context.newPage();
let words = '';
const band = () => page.evaluate((text) => {
  const e = document.getElementById('band') ?? document.body.appendChild(Object.assign(document.createElement('div'), { id: 'band' }));
  e.textContent = text;
  Object.assign(e.style, { position: 'fixed', left: 0, right: 0, bottom: 0, padding: '12px 24px', background: '#000', color: '#fff', font: '20px system-ui', zIndex: 9, pointerEvents: 'none' });
  document.body.style.paddingBottom = '60px'; // so the band never covers the footer
}, words);
const show = async (text, wait = 2200) => { words = text; await band(); await page.waitForTimeout(wait); };
const click = async (link) => { await link.scrollIntoViewIfNeeded(); await link.hover(); await link.focus(); await page.waitForTimeout(900); await link.click(); await page.waitForLoadState(); await band(); };
const scroll = async () => { for (let n = 0; n < 60 && await page.evaluate(() => scrollY + innerHeight < document.body.scrollHeight - 2); n++) { await page.mouse.wheel(0, 60); await page.waitForTimeout(90); } };

await page.goto(empty.url + '/blog/');
await show('Before the first post');
await page.goto(full.url + '/');
await show('With three sample posts: Blog is at the bottom of every page');
await scroll();
await click(page.locator('footer').getByRole('link', { name: 'Blog' }));
await show('Newest first, with dates');
await click(page.getByRole('link', { name: 'Every kind of block' }));
await show('A long post', 1200);
await scroll();
await page.goto(full.url + '/blog/');
await page.emulateMedia({ colorScheme: 'dark' });
await show('The same page after the device turns dark');
await click(page.getByRole('link', { name: 'Short & sweet' }));
await show('A short post');
await page.emulateMedia({ colorScheme: 'light' });
await openReader(page);
await show('The same posts in a feed reader');
await click(page.getByRole('button', { name: 'Every kind of block' }));
await show('The whole post arrives, pictures included', 1200);
await scroll();
await page.evaluate(() => scrollTo(0, 0));
await click(page.getByRole('button', { name: 'A post for people' }));
await show('A post for people: the feed only has its title and a link');
await context.close();
await page.video().saveAs(join(folder, 'walk-through.webm'));
await page.video().delete();
await browser.close();
for (const site of [empty, full]) site.close();

try { // Plays in more places, if ffmpeg is here to make it
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', join(folder, 'walk-through.webm'), '-pix_fmt', 'yuv420p', '-movflags', '+faststart', join(folder, 'walk-through.mp4')]);
  rmSync(join(folder, 'walk-through.webm'));
} catch { console.log('No ffmpeg, so the film stays a .webm'); }
console.log(readdirSync(folder).map((name) => join(folder, name)).join('\n'));
