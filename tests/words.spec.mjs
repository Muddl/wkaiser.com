// Whether anyone, or anything, can read the site: structure, links, and the files search engines and agents look for.
import { expect, test } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { existsSync, globSync, mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { SITE, built, forPeople, has, pages } from './pages.mjs';

// A page as it arrives, before any script runs.
test.use({ javaScriptEnabled: false });
const attribute = (page, selector, name) => page.locator(selector).getAttribute(name);

for (const path of pages) {
  test(`${path} has what every page needs`, async ({ page }) => {
    await page.goto(path);
    const description = await attribute(page, 'meta[name=description]', 'content');
    expect(await page.title(), 'a title').toContain('Wade Kaiser');
    expect(description.length, 'a description').toBeGreaterThan(20);
    await expect(page.locator('link[rel=canonical]')).toHaveCount(1);
    expect(await attribute(page, 'link[rel=canonical]', 'href')).toBe(SITE + path);

    // Share preview
    expect(await attribute(page, 'meta[property="og:url"]', 'content')).toBe(SITE + path);
    expect(await attribute(page, 'meta[property="og:title"]', 'content')).toBeTruthy();
    expect(await attribute(page, 'meta[property="og:description"]', 'content')).toBe(description);
    const picture = await attribute(page, 'meta[property="og:image"]', 'content');
    expect(picture.startsWith(SITE) && has(picture.slice(SITE.length)), 'the share picture exists').toBe(true);

    // What the page can protect by itself
    const policy = await attribute(page, 'meta[http-equiv=Content-Security-Policy]', 'content');
    expect(policy).toContain("default-src 'none'");
    expect(policy).not.toMatch(/unsafe|\*|https?:/);
    expect(await attribute(page, 'meta[name=referrer]', 'content')).toBe('strict-origin-when-cross-origin');
  });

  test(`${path} is built in order`, async ({ page }) => {
    await page.goto(path);
    const levels = await page.locator('h1,h2,h3,h4,h5,h6').evaluateAll((all) => all.map((h) => Number(h.tagName[1])));
    expect(levels.filter((l) => l === 1), 'one h1').toHaveLength(1);
    expect(levels[0]).toBe(1);
    levels.forEach((level, i) => expect(level - (levels[i - 1] ?? 0), `heading ${i + 1} skips a level`).toBeLessThanOrEqual(1));

    for (const image of await page.locator('img').all()) {
      const { alt, width, height } = await image.evaluate((i) => ({ alt: i.alt, width: i.getAttribute('width'), height: i.getAttribute('height') }));
      expect(alt, 'words for the picture').toBeTruthy();
      expect(Number(width) > 0 && Number(height) > 0, 'a width and height').toBe(true);
    }
    for (const thing of await page.locator('main img, main video, main .steps').all())
      expect(await thing.evaluate((e) => e.closest('figure')?.querySelector('figcaption')?.textContent), 'a caption for every picture').toBeTruthy();
    expect(await page.locator('[autoplay], [loop], [style]').count(), 'nothing plays by itself, and no styles outside the stylesheet').toBe(0);
  });

  test(`${path} has no broken links`, async ({ page }) => {
    await page.goto(path);
    const links = await page.locator('a[href], link[href], script[src], img[src], source[srcset], video[src], video[poster], live-figure[script]').evaluateAll((all) =>
      all.flatMap((e) => ['href', 'src', 'srcset', 'poster', 'script'].map((name) => e.getAttribute(name)).filter(Boolean)));
    for (const link of links) {
      const url = new URL(link, SITE + path);
      if (url.origin !== SITE) { expect(url.protocol, link).toBe('https:'); continue; }
      const answer = await page.request.get(url.pathname);
      expect(answer.status(), `${link} on ${path}`).toBe(200);
      if (url.hash) expect(await answer.text(), link).toContain(`id="${url.hash.slice(1)}"`);
    }
  });

  test(`${path} is open to agents, or marked for people`, async ({ page }) => {
    await page.goto(path);
    const people = forPeople.includes(path);
    const robots = await page.locator('meta[name=robots]').getAttribute('content', { timeout: 500 }).catch(() => '');
    const listed = built('llms.txt').includes(`(${SITE}${path}index.md)`);
    const skipped = built('robots.txt').split('\n').includes(`Disallow: ${path}`);
    expect({ copy: has(`${path}index.md`), linked: await page.locator('link[type="text/markdown"]').count(), snippet: !robots.includes('nosnippet'), skipped })
      .toEqual({ copy: !people, linked: people ? 0 : 1, snippet: !people, skipped: people });
    if (path === '/blog/') return; // llms.txt has the posts, not the page that lists them
    if (people) expect(listed).toBe(false);
    else if (!['/', '/writing/', '/demos/'].includes(path)) expect(listed).toBe(true);
  });
}

test('structured data is valid and agrees with the page', async ({ page }) => {
  for (const path of pages) {
    await page.goto(path);
    const found = page.locator('script[type="application/ld+json"]');
    const kind = path.match(/^\/(writing|blog)\/./)?.[1], article = Boolean(kind);
    await expect(found).toHaveCount(path === '/' || article ? 1 : 0);
    if (!(await found.count())) continue;
    const data = JSON.parse(await found.textContent());
    expect(data['@context']).toBe('https://schema.org');
    expect(data['@type']).toBe({ writing: 'Article', blog: 'BlogPosting' }[kind] ?? 'Person');
    expect(data.url).toBe(SITE + path);
    if (article) {
      expect(data.headline).toBe(await page.locator('h1').textContent());
      expect(data.description).toBe(await attribute(page, 'meta[name=description]', 'content'));
      expect(data.datePublished).toMatch(/^20\d\d-\d\d-\d\d$/);
    } else expect(data.name).toBe('Wade Kaiser');
  }
});

test('the sitemap lists exactly the pages that were built', () => {
  const listed = [...built('sitemap.xml').matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1].replace(SITE, ''));
  expect(listed.sort()).toEqual(pages);
});

test('robots.txt welcomes everyone and only turns AI crawlers away from pages for people', () => {
  const text = built('robots.txt');
  expect(text).toContain('User-agent: *\nAllow: /\n');
  expect(text).toContain(`Sitemap: ${SITE}/sitemap.xml`);
  const everyone = text.split(/\n\s*\n/)[0];
  expect(everyone).not.toContain('Disallow');
  const skipped = [...text.matchAll(/^Disallow: (.*)$/gm)].map((m) => m[1]);
  expect(skipped.sort()).toEqual([...forPeople].sort());
});

test('every link in llms.txt works', async ({ request }) => {
  const links = [...built('llms.txt').matchAll(/\]\((.*?)\): \S/g)].map((m) => m[1]);
  expect(links.length).toBeGreaterThan(0);
  expect(links.length, 'every link has a description').toBe(built('llms.txt').match(/^- \[/gm).length);
  for (const link of links) {
    const answer = await request.get(link.replace(SITE, ''));
    expect(answer.status(), link).toBe(200);
    expect(await answer.text()).toMatch(/^# /);
  }
});

test('security.txt is there and not about to expire', () => {
  const text = built('.well-known/security.txt');
  expect(text).toMatch(/^Contact: https:\/\//m);
  const days = (Date.parse(text.match(/^Expires: (.*)$/m)[1]) - Date.now()) / 864e5;
  expect(days, 'renew the date in static/.well-known/security.txt').toBeGreaterThan(30);
  expect(days, 'the date should be less than a year away').toBeLessThan(366);
});

test('the 404 page has its styles at any depth, and no address of its own', async ({ page }) => {
  const answer = await page.goto('/not/a/real/page');
  expect(answer.status()).toBe(404);
  await expect(page.locator('link[rel=canonical], script[type="application/ld+json"]')).toHaveCount(0);
  expect(await page.evaluate(() => getComputedStyle(document.body).fontFamily)).toContain('Libre Franklin');
});

test('the tab icons are there at the right sizes', () => {
  const size = (file) => { const b = readFileSync(`public/${file}`); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
  expect(size('icon-96.png')).toEqual([96, 96]);
  expect(size('apple-touch-icon.png')).toEqual([180, 180]);
  expect(size('share.png')).toEqual([1200, 630]);
  expect(existsSync('public/icon.svg')).toBe(true);
});

// The other checks also see drafts, so they're ready when Wade publishes them. This one builds what goes online.
test('what goes online has no placeholder words, and a Writing page only when there is writing', () => {
  const folder = mkdtempSync(join(tmpdir(), 'online-'));
  execFileSync('hugo', ['--quiet', '--panicOnWarning', '--destination', folder]);
  for (const file of globSync(`${folder}/**/*.{html,md,txt}`)) expect(readFileSync(file, 'utf8'), file).not.toMatch(/placeholder|lorem ipsum/i);
  const writeUps = globSync(`${folder}/writing/*/index.html`).length;
  expect(existsSync(join(folder, 'writing/index.html')), 'take "draft: true" out of content/writing/_index.md along with the first write-up').toBe(writeUps > 0);
});

// Without its domain, GitHub would serve the site from a folder: muddl.github.io/wkaiser.com/.
test('it also works from a folder of another address', () => {
  const folder = mkdtempSync(join(tmpdir(), 'site-'));
  execFileSync('hugo', ['--quiet', '--buildDrafts', '--destination', folder, '--baseURL', 'https://example.com/folder/']);
  expect(globSync(`${folder}/**/index.md`).length).toBe(globSync('public/**/index.md').length);
  for (const file of globSync(`${folder}/**/*.html`)) {
    const links = [...readFileSync(file, 'utf8').matchAll(/ (?:href|src|srcset|poster)="(\/[^"]*)"/g)].map((m) => m[1]);
    expect(links.filter((link) => !link.startsWith('/folder/')), file).toEqual([]);
  }
});
