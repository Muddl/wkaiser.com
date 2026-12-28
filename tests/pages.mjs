// What the tests share: the pages that were built, and the page details in their markdown.
import { globSync, readFileSync } from 'node:fs';
import { join, sep } from 'node:path';

export const SITE = 'https://wkaiser.com';
export const built = (path) => readFileSync(join('public', path), 'utf8');
export const has = (path) => globSync(join('public', path)).length > 0;

// '/', '/about/', '/writing/sample-write-up/' and so on.
export const pages = globSync('public/**/index.html').map((file) => '/' + file.split(sep).slice(1, -1).map((part) => part + '/').join('')).sort();

// Pages whose markdown says `audience: people`.
export const forPeople = globSync('content/**/*.md').filter((file) => /^---\n[\s\S]*?^audience:\s*["']?people["']?\s*$[\s\S]*?^---/m.test(readFileSync(file, 'utf8')))
  .map((file) => '/' + file.split(sep).slice(1).join('/').replace(/(\/|^)(_?index)?\.md$|\.md$/, '/').replace(/_?index\.md$/, '')).map((path) => path.replace(/\/+/g, '/'));
