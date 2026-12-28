// What the checks for the projects page and the timeline share: the list Wade wrote, and a copy of the site with one more project.
import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { serve } from './server.mjs';

// A few "name: words" lines for each project.
const source = readFileSync('content/projects.md', 'utf8');
export const listed = source.split(/^---$/m)[1].split(/^ {2}- /m).slice(1).map((entry) => {
  const detail = (name) => entry.match(new RegExp(`^\\s*${name}: (.*)$`, 'm'))?.[1];
  return { name: detail('name'), line: detail('line'), kind: detail('kind'), started: detail('started'), page: detail('page'), links: [...entry.matchAll(/^\s+- (https:.*)$/gm)].map((m) => m[1]) };
});

// Builds a copy of the site in `folder` with one more project at the top of the list, and serves it.
// Returns its address and its server, or the problem if Hugo refused to build it.
export const NEW = { name: 'A new project', line: 'Only here for this test.', kind: 'Tool', started: '2020-02-03' };
export async function copyWithNew(folder, details = {}) {
  const content = join(folder, 'content'), site = join(folder, 'site');
  cpSync('content', content, { recursive: true });
  if (details.page) {
    const writeUp = join(content, details.page);
    mkdirSync(writeUp, { recursive: true });
    writeFileSync(join(writeUp, 'index.md'), '---\ntitle: About a new project\ndescription: One more write-up, only here for this test.\ndate: 2026-01-01\n---\n\nHello.\n');
    writeFileSync(join(writeUp, 'thumb.svg'), '<svg class="thumb" viewBox="0 0 160 96" aria-hidden="true"><rect class="f-signal" x="60" y="28" width="40" height="40"/></svg>\n');
  }
  const entry = Object.entries({ ...NEW, ...details }).filter(([, value]) => value).map(([name, value]) => `${name}: ${value}`);
  writeFileSync(join(content, 'projects.md'), source.replace(/^projects:$/m, `projects:\n  - ${entry.join('\n    ')}\n    links:\n      - https://github.com/Muddl/a-new-project`));
  try { execFileSync('hugo', ['--panicOnWarning', '--contentDir', content, '--destination', site], { stdio: 'pipe' }); }
  catch (problem) { return { problem: String(problem.stderr) + String(problem.stdout) }; }
  const server = await serve(0, site);
  return { server, site: `http://localhost:${server.address().port}` };
}
