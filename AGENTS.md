# Notes for anyone changing this site, person or agent

Wade Kaiser's portfolio. Serious problems, light touch: the writing leads, the pictures explain, and nothing is there for show.

## Rules

- **Wade writes the words.** Never invent facts, opinions or stories about Wade or the projects. If something is missing, ask, or leave text that starts with "Placeholder".
- **The design language decides the look.** It's at https://claude.ai/artifact/4wYJzGzEAPUqJf5KVEgim2, and its values are in `data/tokens.json`. Use a token by its job, such as `var(--ink)`, and never a color, size or font of your own. If a page needs something it lacks, change it there first.
- **Content stays plain markdown.** It has to read well without this site. No shortcodes.
- **Nothing from another company.** No outside scripts, fonts, embeds, trackers or cookies. The security policy in `layouts/_partials/head.html` blocks them.
- **No themes, modules or packages in the site.** The packages in `package.json` only run the checks.
- **The words arrive before any script runs.** A script may add to a page, never carry it.
- **The repository is public, and so is its history.** No phone numbers, home address, email addresses or private drafts.
- **Fix the page, not the check.** If a check is wrong, change it in its own commit and say why.
- **Everything goes through a pull request, usually into `develop`.** Merging into `main` publishes. Leave every merge to Wade. See [Branches](#branches).

## Branches

`develop` holds finished work that isn't online yet. `main` is what's online, and only `main` publishes.

| To | Start from | Name | Pull request into |
|---|---|---|---|
| Change anything | `develop` | Any short name, such as `feature/timeline` | `develop` |
| Publish what's on `develop` | `develop` | `release/` and the date, such as `release/2027-01-04` | `main` |
| Fix something online that can't wait | `main` | `hotfix/` and what it fixes | `main` |

- **After every merge into `main`, open a pull request from `main` into `develop`.** Otherwise the next release is stopped, because it would be missing what's online.
- **Merge with "Create a merge commit".** Squash and rebase make new copies of the commits, and git can no longer tell that the two branches hold the same work.
- **On a release branch, only fix what's wrong with that release.** New work waits on `develop`.
- **To undo a release,** start a `hotfix/` branch from `main` and run `git revert -m 1` on the release's merge commit. GitHub's Revert button won't do, because `Checks` stops the branch it makes. Merging `main` into `develop` afterwards takes the work off `develop` too. To bring it back, start a branch from `develop` and revert the revert.

`Checks` stops a pull request into `main` that doesn't fit. The rules are in `.github/check-branches.sh`.

Dependabot's regular updates and the weekly Hugo update go into `develop`. Dependabot's security fixes go straight into `main`, because GitHub always sends them to the default branch. Open a pull request from `main` into `develop` after those too.

## Writing a page

The details at the top:

| Line | What it does |
|---|---|
| `title`, `description` | Needed on every page. The description is the sentence under the title, in search results and in `llms.txt` |
| `date` | On write-ups and blog posts. The newest comes first. A page with a future date stays off the site until the first publish after that date |
| `audience: people` | Asks AI to leave the page alone: no markdown copy, not in `llms.txt`, AI crawlers turned away in `robots.txt`, and no preview text in Google. It's a request, not a lock, and the markdown is still public here. **Ask Wade about this for every new page** |
| `draft: true` | Keeps a page off the site. It's still public in the repository. The Writing page is a draft too: take the line out of `content/writing/_index.md` along with the first write-up, and Writing joins the menu |

A blog post is a folder in `content/blog/`, and takes the same markdown as a write-up without its four sections. The site adds its date beside the first section. The newest posts are also listed on the Writing page. The feed, `/feed.xml`, has whole posts. One with `audience: people` gives only its title and a link, because an AI can't be asked to skip part of a file.

A write-up is a folder in `content/writing/`, such as `how-a-triangle-gets-filled/`, with `index.md` and everything it uses. Its sections are The problem, How it works, What I decided and What I'd change. A short one can drop some.

A demo is a folder in `content/demos/`, such as `shading-with-dots/`. It has at least one live figure, and the thinking behind it in words. Say what it was made for. Try plain canvas first. If a demo can't do without a library such as Three.js, put the library's file in that demo's folder, so only that page loads it.

| To get | Write |
|---|---|
| A picture | `![What it shows](name.png)`. Add `name-night.png` for one that changes in dark mode |
| A caption | A line all in `*italics*` right after a picture, diagram or clip. Every one needs it |
| A side note | `> [!NOTE]` and the note on the next line. It moves beside the section it's in |
| A diagram | A numbered list with `{.steps}` on the line after it. Two to four short steps, and one in bold is the one to look at |
| A clip | One line of HTML: `<video src poster width height controls muted playsinline preload="metadata" aria-label>` |
| A live figure | `<live-figure script="name.js">` around a picture and its caption. See the top of `assets/js/live-figure.js` |
| A link to a page here | From the top of the site: `[About](/about/)` |
| A small drawing in lists | `thumb.svg` in the folder, using the classes `f-ink`, `f-signal` and `f-extra`. Optional |

After making or changing a live figure, run `npm run stills`. It takes the pictures shown before the script loads. For a demo, run the `test-demos` skill as well.

`content/writing/sample-write-up/` has one of each. It's a draft, so it stays off the site. `hugo server -D` shows it.

The home page's words, project list and figure are all in `content/_index.md`. A project leads to a write-up with `page: /writing/name`, or to another address with `link:`.

There's no CV page until Wade shares what goes in it. It would be `content/cv.md` with `layout: cv`: each `###` under a `##` is an entry, and a line in italics right after it is when.

## Testing

`npm test` builds the site, drafts included, and runs both kinds of check:

- **`tests/features/`** has what a visitor does or sees, and the choices Wade makes, as Gherkin scenarios that run in Playwright. A new behavior starts here, in plain words. The code for each line is in the file of the same name in `steps/`.
- **`tests/*.spec.mjs`** has the rules every page and file follows, such as links, contrast and share previews. New pages are covered without adding anything.

`npm run evidence -- -g "part of a name"` runs the matching tests and keeps a video and a picture of each in `test-results/`.

## Things that will catch you out

- **`placeholder = true` in `hugo.toml` keeps every page out of search engines.** It's `false`, so the site can be listed. Set it back if placeholder words ever have to go online. The `test-search-listing` skill checks all of it.
- **The site has to work from a folder too,** so it can be moved or previewed anywhere. In templates use `relURL` or `.RelPermalink`, never a plain `/`.
- **Inline styles and scripts are blocked** by the security policy, `style="..."` included. A script can still set `element.style`.
- **A crawler named in `robots.txt` ignores the rules for everyone else.** A new rule for everyone has to be repeated in the AI group.
- **`/feed.xml` can't move.** Feed readers keep the address they were given.
- **`security.txt` runs out.** Its date has to be less than a year away. The weekly job fails 45 days before.
- **GitHub reads `dependabot.yml` and the weekly jobs from `main`.** A change to them does nothing until it's released.
- **Hugo's version is in `.hugo-version`, with its checksum.** A weekly job opens a pull request when there's a newer one. Its checks wait until Wade presses "Approve workflows to run". Never go below 0.173.0, which fixed a security problem.
- **The list of AI crawlers is in `hugo.toml`.** New ones appear, so check it when you're in there.

## Projects and the timeline

Both pages use the list in `content/projects.md`, so a project is written once. The projects page keeps the order in the file. The timeline sorts by `started`.

| Line | What it does |
|---|---|
| `name`, `line`, `kind` | The name, a sentence or two on what it's for, and what kind of thing it is |
| `started` | The day of the first commit. The timeline shows the month |
| `links` | Where to find it. The site names each link after its address |
| `page` | Optional. A page here to read about it, such as `/writing/name`. The name links to it, and its `thumb.svg` sits beside the row on the projects page |

The site isn't built if a project is missing anything but `page`.

The `test-projects-page` and `test-timeline` skills run the checks for these pages and record pictures and video of them.
