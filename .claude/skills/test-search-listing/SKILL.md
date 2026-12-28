---
name: test-search-listing
description: Tests from start to finish that search engines can find and list this site, and keeps the evidence. Use after changing robots.txt, the sitemap, page details, the page head or the placeholder setting, or when asked whether the site can be found.
---

# Test search listing

`placeholder` in `hugo.toml` decides: `false` lets search engines list the site, `true` asks them to leave every page out.

## 1. Visit it the way a search engine does

```sh
npm run evidence -- search.feature --reporter=list,html
```

It builds the site as it goes online, starts at `robots.txt`, follows the sitemap to every page with scripts off, and checks that:

- each page may be listed, under its own address, with a title and description no other page has
- the links from the home page reach the same pages as the sitemap
- a missing page answers 404 and asks not to be listed
- `placeholder = true` keeps every page out

If one fails, fix the page and run it again. If Playwright says that video needs ffmpeg, run `npx playwright install ffmpeg`.

## 2. Look at the evidence

- `playwright-report/` has a picture of each page and "what a search engine reads", a list of every page with its title, description and limits. Open it with `npx playwright show-report`.
- `test-results/` has a video of each visit.

Read the titles and descriptions as someone who sees only those. Would they click the right one?

## 3. Check that nothing else broke

Run `npm run lint` and `npm test`.

## 4. After it's merged to main

Merging to `main` publishes. A few minutes later, look at the real site:

```sh
curl -s https://wkaiser.com/robots.txt
curl -s https://wkaiser.com/sitemap.xml | grep '<loc>'
curl -s https://wkaiser.com/ | grep 'name="robots"'     # nothing, when it may be listed
curl -sI https://wkaiser.com/ | grep -i x-robots-tag     # nothing
```

Being allowed isn't the same as being listed. Only Wade can ask Google to look, in Search Console, and it can take days or weeks.

## 5. Report

Give the test results, the list from step 2, the pictures and the video. Say what you couldn't check, such as the real site before a merge.
