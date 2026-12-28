---
name: test-projects-page
description: Tests the projects page from end to end and records pictures and video of it working. Use after changing the project list in content/projects.md, the projects layout, project rows or the menu, or when Wade asks for proof that the page works.
---

# Test the projects page

This repeats how the page was checked when it was built. Run it from the top of the repository. `CHROMIUM=/path/to/chromium` uses a browser you already have.

## 1. Run the scenarios

```sh
npm run build && npx bddgen
npx playwright test -g "Projects|/projects/"
```

`tests/features/projects.feature` covers the menu, the order, the links, a project with and without a write-up, a missing detail, the keyboard and the copy for agents. The rules for every page cover contrast, five widths, light and dark, broken links and pages without scripts.

If you changed what a visitor can do, write its scenario first and watch it fail.

## 2. Check the facts

The tests can't tell whether a sentence is true. For each project you added or changed:

- Open every address in `links`. Is it public, and is it the right one? The tests never leave this site.
- Compare the sentence with the project's README and code, and say which line backs it up.
- Compare `started` with the first commit: `git log --reverse --format=%as | head -1`.

## 3. Record it

```sh
node tests/film-projects.mjs projects
```

This saves to `test-results/film-projects/`:

- the page on a phone and a wide screen, in light and dark
- the page once a project has a write-up and a drawing
- a video of a visitor on each screen size: menu, list, Tab key, then a link

## 4. Look at every picture and watch both videos

1. Does a project without a write-up look finished?
2. Is there an empty gap anywhere, or a line that ends in one stray word?
3. Can you tell what each project is for without knowing the field?
4. Can you see where the keyboard is at every step?

## 5. Report

Give Wade the test counts, the pictures and videos, your answers from step 4 and any fact you couldn't back up. If something failed, start with that.
