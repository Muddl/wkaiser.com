---
name: test-demos
description: Tests the site's demos from end to end and collects the proof, as screenshots, videos and a report. Use after adding or changing a demo, a live figure or the script behind them, or when asked whether the demos work.
---

# Test the demos

These are the steps that showed the first demo worked. Repeat them in this order for any change to a demo.

## 1. Run the checks

```sh
npm run lint
npm run build && npx bddgen
npx playwright test -g "Demos|/demos/"
```

The scenarios are in `tests/features/demos.feature`. They read the drawing itself, so they catch a figure that says one thing and draws another. The page checks cover contrast, screen widths, links and pages that keep drawing when left alone.

A new demo needs its own scenarios first: pointer, finger, keyboard, Reset, dark mode, scripts off, and one that proves the drawing is **right**, not only that it changed. Break the figure on purpose once, and make sure that scenario fails.

If `assets/js/live-figure.js` changed, run all of `npm test`. The home page and the write-ups use it too.

## 2. Collect the proof

```sh
npm run build
node .claude/skills/test-demos/evidence.mjs /tmp/demo-evidence
```

It needs `ffmpeg`. `CHROMIUM=/path/to/chromium` uses a browser you already have. It goes through every demo and saves:

- `<demo>-<wide or phone>-<light or dark>.png`, and the same ending in `-no-scripts.png` with scripts off
- `<demo>-computer.mp4`: pointer, keyboard, Reset, then the switch to dark
- `<demo>-phone.mp4`: a finger sideways across each figure, then a swipe to scroll
- `report.md`: each thing it tried, and whether it worked

It finishes the run, then exits with an error if any of them didn't.

## 3. Look at what it saved

Open every picture and some frames from each video. Answer each with yes or no, and say what you saw:

1. Does the still with scripts off match the live figure before it's touched?
2. Is exactly one thing in each figure in the signal color?
3. Can you read every number and label on the phone?
4. Does the line under the figure agree with the drawing?
5. Are the caption and the text around it still true in dark mode?
6. Read only the captions. Is the idea still there?

## 4. Report

Give the number of checks that passed, the report and the videos. Say plainly what failed or wasn't tried. A real phone and a screen reader aren't covered here, so say so.
