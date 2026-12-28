// Builds a copy of the site with sample posts on its blog, so the blog can be tested before it has any.
// The samples are in tests/samples/blog. The real build never reads that folder, so they can't end up on the site.
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { serve } from './server.mjs';

export const SAMPLES = readdirSync('tests/samples/blog');

// Takes real posts out and puts these in. An empty list gives the blog as it is before the first post.
export async function publishBlog(posts = SAMPLES, baseURL = 'https://wkaiser.com/') {
  const folder = mkdtempSync(join(tmpdir(), 'blog-')), content = join(folder, 'content'), site = join(folder, 'site');
  cpSync('content', content, { recursive: true, filter: (file) => !/^content[\\/]blog[\\/](?!_index\.md$)/.test(file) });
  for (const post of posts) cpSync(join('tests/samples/blog', post), join(content, 'blog', post), { recursive: true });
  // The Writing page lists the newest posts, so it's always online here, even if it's a draft for now.
  const writing = join(content, 'writing/_index.md');
  writeFileSync(writing, readFileSync(writing, 'utf8').replace(/^draft: true\n/m, ''));
  execFileSync('hugo', ['--quiet', '--panicOnWarning', '--contentDir', content, '--destination', site, '--baseURL', baseURL]);
  const server = await serve(0, site);
  return {
    url: `http://localhost:${server.address().port}`,
    read: (path) => readFileSync(join(site, path), 'utf8'),
    has: (path) => existsSync(join(site, path)),
    close: () => { server.closeAllConnections(); server.close(); rmSync(folder, { recursive: true }); },
  };
}
