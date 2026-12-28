---
name: test-the-blog
description: Tests the blog and its RSS feed from end to end, and collects pictures, a film and test results as evidence. Use after changing the blog, the feed, a template or style they share, or the version of Hugo, or when asked whether the blog works.
---

# Test the blog

This repeats how the blog was first checked. It works before there are any real posts: it builds copies of the site with the posts in `tests/samples/blog/`, which never go online.

## 1. Run the scenarios

```sh
npm ci
npm run lint
npm test
```

For the blog alone: `npm run build:drafts && npx bddgen && npx playwright test -g "Reading the blog|Following along by RSS"`. `blog.feature` and `feed.feature` in `tests/features/` say what each one promises.

`CHROMIUM=/path/to/chromium` uses a browser you already have.

## 2. Check that the scenarios can fail

Make each change, run the blog's scenarios, see the one named fail, then undo it with `git checkout`:

| Break this | This should fail |
|---|---|
| In `layouts/home.feed.xml`, take out the `if ne .Params.audience "people"` line and its `end` | A post for people, in a feed reader |
| In `layouts/_partials/feed-text.html`, take out the line with `$root)` in it | Reading a whole post in a feed reader |
| In `tests/samples/blog/a-draft/index.md`, take out `draft: true` | A post that isn't ready |
| In `layouts/baseof.html`, take out the footer's link to the blog | Before the first post |

## 3. Have someone else's software read the feed

```sh
node .claude/skills/test-the-blog/evidence.mjs
git clone --depth 1 https://github.com/w3c/feedvalidator /tmp/feedvalidator
python3 -m venv /tmp/feeds && /tmp/feeds/bin/pip install lxml html5lib rdflib feedparser
/tmp/feeds/bin/python .claude/skills/test-the-blog/check-feed.py /tmp/feedvalidator test-results/blog-evidence/*.xml
```

Both feeds should have 0 problems. The one with samples has 3 posts, and "A post for people" has 0 characters of text.

## 4. Look at the evidence

Step 3 also filled `test-results/blog-evidence/` with pictures on a phone and a wide screen, in light and dark, a picture of a post in a feed reader, and a film that goes from the empty blog to the feed reader. Open them and answer yes or no:

1. Does the empty blog look finished?
2. Is the newest post first, with its date easy to find?
3. In the long post, does every picture, diagram and clip have its caption, and does everything, the table included, stay inside the page?
4. In the feed reader, is it the same post, with every picture there?
5. At the end of the film, does "A post for people" show only a title and a link?

The feed reader in the pictures is a bare one made for this test. If the feed's format changed, also add `https://wkaiser.com/feed.xml` to a real one once it's online.

## 5. Check the real posts

If there are real posts, run `hugo server -D` and read each new one on the blog, on the Writing page and in `/feed.xml`.

## 6. Report

Give the number of scenarios that passed and failed, what the feed checker said, and the pictures and film. Say what you didn't check.
