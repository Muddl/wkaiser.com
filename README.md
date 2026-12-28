# wkaiser.com

My portfolio site. Plain markdown goes in, plain web pages come out, and any host that serves files can run it.

## Work on it

You need [Hugo](https://github.com/gohugoio/hugo/releases), the version in `.hugo-version`. Then:

```sh
hugo server      # the site at http://localhost:1313, updating as you type
```

The checks also need Node:

```sh
npm install
npx playwright install chromium
npm test         # builds the site and checks every page
npm run lint     # mistakes in the scripts
```

## Where things are

| Folder | What's in it |
|---|---|
| `content/` | Every page, as markdown. A write-up is a folder with its words, pictures and scripts together |
| `data/tokens.json` | The colors, type and spacing of the design language |
| `assets/`, `layouts/` | The styles, the live figure script and the page templates |
| `static/` | Fonts, icons, the share picture and `security.txt`, copied as they are |
| `tests/` | The checks that run on every change |

[AGENTS.md](AGENTS.md) has the rules for changing it, and how to write a page.

## Publishing

Changes gather on `develop` through pull requests. A release takes them to `main`, where the checks run again and the site goes online by itself. [AGENTS.md](AGENTS.md#branches) has the steps, including how to fix or undo something that's already online.

The typefaces are under the SIL Open Font License, in [static/fonts/LICENSES.txt](static/fonts/LICENSES.txt).
