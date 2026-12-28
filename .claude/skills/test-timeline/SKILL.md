---
name: test-timeline
description: Tests the timeline from end to end and records pictures and video of it working. Use after changing a project's date in content/projects.md, the timeline page or its layout, or when Wade asks for proof that the timeline works.
---

# Test the timeline

This repeats how the timeline was checked when it was built. Run it from the top of the repository. `CHROMIUM=/path/to/chromium` uses a browser you already have.

The timeline has no list of its own. It sorts the one in `content/projects.md`, so a change there needs the `test-projects-page` skill too.

## 1. Run the scenarios

```sh
npm run build && npx bddgen
npx playwright test -g "Timeline|/timeline/"
```

`tests/features/timeline.feature` covers the way in and back, the order, two projects in one month, a missing date, write-up links, where the month sits on a phone and a laptop, and the copy for agents. The rules for every page cover the rest.

If you changed what a visitor can do, write its scenario first and watch it fail.

## 2. Check the dates

In a full clone of each project you added or changed, compare `started` with the first commit:

```sh
git log --reverse --format=%as | head -1
```

If Wade gave a different date, use Wade's and say so.

## 3. Record it

```sh
node tests/film-projects.mjs timeline
```

This saves to `test-results/film-timeline/`:

- the page on a phone and a wide screen, in light and dark
- the page with one more project that has a write-up, in its place by date
- a video of a visitor on each screen size: from the projects page, down the timeline, into a page and back

## 4. Look at every picture and watch both videos

1. Reading only the months, is the order right?
2. Is each month beside its name on a wide screen, and above it on a phone?
3. Is there an empty gap between the introduction and the list?
4. Do entries without a link still look finished?

## 5. Report

Give Wade the test counts, the pictures and videos, your answers from step 4 and any date you couldn't confirm. If something failed, start with that.
