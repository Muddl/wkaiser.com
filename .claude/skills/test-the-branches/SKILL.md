---
name: test-the-branches
description: Tests the branch setup from end to end, from the rules in the script to what GitHub does with a real pull request. Use after changing a workflow, check-branches.sh, dependabot.yml or a branch rule on GitHub, or when a pull request is stopped or let through by mistake.
---

# Test the branches

`AGENTS.md` says how the branches work, under Branches. Never merge anything for this test. Merging is up to Wade.

## 1. Run the scenarios

```sh
npm run build && npx bddgen && npx playwright test branches
```

They run `.github/check-branches.sh` in small made-up repositories. If you changed the script, change `tests/features/branches.feature` first.

## 2. Try it on GitHub

Use an open pull request of your own whose branch is not a `release/` or `hotfix/` one. If there is none, open a draft into `develop` with the change you're testing.

1. With `develop` as its base, wait for `Checks` and the three `Security scan` checks. All four should pass.
2. Change its base to `main`. `Checks` should run again and fail at "The branch fits where it's going".
3. Once it has failed, change its base back to `develop`, even if something else went wrong. `Checks` should run again and pass.

```sh
gh api -X PATCH repos/Muddl/wkaiser.com/pulls/NUMBER -f base=main
gh api repos/Muddl/wkaiser.com/commits/NEWEST_COMMIT/check-runs --jq '.check_runs[] | "\(.started_at) \(.name) \(.conclusion)"'
```

## 3. See that only main publishes

```sh
gh api 'repos/Muddl/wkaiser.com/actions/workflows/site.yml/runs?branch=develop&event=push&per_page=1' --jq '.workflow_runs[0].id'
gh api repos/Muddl/wkaiser.com/actions/runs/RUN/jobs --jq '.jobs[] | "\(.name) \(.conclusion)"'
```

Put the number from the first command in place of `RUN`. Then do both again with `branch=main`.

After a merge into `develop`, `Checks` should say success and `Publish` should say skipped. After a merge into `main`, both should say success.

## 4. Read the settings

```sh
gh api repos/Muddl/wkaiser.com --jq .default_branch
gh api repos/Muddl/wkaiser.com/rules/branches/main
gh api repos/Muddl/wkaiser.com/rules/branches/develop
```

- The default branch is `main`.
- Both branches block deletion and force pushes, and need a pull request, `Checks` and the three `Security scan` checks. `allowed_merge_methods` lists only `merge`.

## 5. Report

List each step with what you saw and a link to the run. Say which steps you couldn't do and why, such as no merge into `develop` yet. If a setting is wrong, give Wade the clicks to fix it, and don't loosen a rule to make a check pass.
