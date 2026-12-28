// Runs the script that checks pull requests in a small repository made for each scenario.
import { expect } from '@playwright/test';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { createBdd } from 'playwright-bdd';
import { test as shared } from './setup.mjs';

const SCRIPT = resolve('.github/check-branches.sh');

export const test = shared.extend({
  // main has one commit, and develop has one more that isn't released yet.
  repository: async ({}, use) => { // eslint-disable-line no-empty-pattern
    const folder = mkdtempSync(join(tmpdir(), 'branches-'));
    const git = (...words) => execFileSync('git', ['-c', 'user.name=Test', '-c', 'user.email=test@example.com', '-c', 'commit.gpgsign=false', ...words], { cwd: folder, encoding: 'utf8', stdio: 'pipe' });
    const commit = (branch, message) => { git('switch', '-q', branch); git('commit', '-q', '--allow-empty', '-m', message); };
    git('init', '-q', '-b', 'main');
    git('commit', '-q', '--allow-empty', '-m', 'What is online');
    git('branch', 'develop');
    commit('develop', 'Unreleased work');
    const ask = (into, from) => {
      // The script looks at the branches on GitHub, which git keeps under origin/.
      for (const branch of ['main', 'develop']) git('update-ref', `refs/remotes/origin/${branch}`, branch);
      const { status, stdout, stderr } = spawnSync(SCRIPT, [into, from, git('rev-parse', from).trim()], { cwd: folder, encoding: 'utf8' });
      return { status, said: stdout + stderr };
    };
    await use({ git, commit, ask });
    rmSync(folder, { recursive: true });
  },
});
const { Given, When, Then } = createBdd(test);

Given('a branch {string} started from {word}', ({ repository, kept }, name, start) => {
  repository.git('branch', name, start);
  repository.commit(name, `Work on ${name}`);
  kept.branch = name;
});
Given('a hotfix reached main after that', ({ repository }) => { repository.commit('main', 'A hotfix'); });

When('I open a pull request into {word}', ({ repository, kept }, into) => { kept.answer = repository.ask(into, kept.branch); });
When('I open a pull request from {word} into {word}', ({ repository, kept }, from, into) => { kept.answer = repository.ask(into, from); });
When('I merge main into the branch', ({ repository, kept }) => {
  repository.git('switch', '-q', kept.branch);
  repository.git('merge', '-q', '--no-edit', 'main');
});

Then("it's allowed", ({ kept }) => { expect(kept.answer.status, kept.answer.said).toBe(0); });
Then("it's stopped with {string}", ({ kept }, words) => {
  expect(kept.answer.status, kept.answer.said).toBe(1);
  expect(kept.answer.said).toContain(words);
});
