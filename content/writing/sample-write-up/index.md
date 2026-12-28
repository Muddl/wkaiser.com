---
title: A sample write-up
description: Placeholder, here to show how words and each kind of picture sit together.
date: 2026-12-27
---

## The problem

Placeholder text. Open with what was wrong or missing, in two or three sentences that someone outside the field can follow. What did you want to exist, and why wasn’t the obvious answer good enough?

> [!NOTE]
> Side notes hold definitions, sources and tangents, so the main text stays short.

## How it works

Then the idea itself. Here it is one question, asked once per pixel: is this point inside the triangle? A small diagram carries the order of things.

1. Three corners
2. **Edge test**
3. Blend
{.steps}

*Three corners go in, the edge test decides which squares are inside, and the inside gets a blended color.*

When something is easier to feel than to read, it becomes a live figure. It sits inside the text and never opens the page.

<live-figure script="triangle.js">

![A triangle on a coarse grid. The squares inside it blend from red at the top to dark green and brass at the lower corners](triangle.png)

*Each square takes its color from how close it is to each corner.*

</live-figure>

> [!NOTE]
> Every live figure needs a caption that still makes sense if the figure never loads.

The same question in code:

```go
func edge(a, b, p Vec2) float64 {
    return (b.X-a.X)*(p.Y-a.Y) -
           (b.Y-a.Y)*(p.X-a.X)
}
```

## What I decided

Placeholder text. The choice that mattered, what it cost, and what you turned down to get it. This section shows how you reason, so it gets the most words.

A picture of the real thing, such as a screenshot or a render, is shown as it is.

![A smoothly shaded cone, sphere and box on a pale floor, each with a shadow falling to the right](render.png)

*The same three solids as the home page, without the dots.*

A table is for exact values, and scrolls inside itself on a small screen.

| Way of asking | Questions per pixel | Works for any triangle |
|---|---:|---|
| Edge test | 3 | Yes |
| Scan each row | 1 or 2 | With care at flat edges |

A short clip is for something that only makes sense in motion.

<video src="light.mp4" poster="light.png" width="640" height="360" controls muted playsinline preload="metadata" aria-label="The light crosses the three solids and comes back"><a href="light.mp4">Watch the clip</a></video>

*Four seconds, no sound. The light crosses from left to right and comes back, and the shadows swing the other way.*

## What I’d change

Placeholder text. What you would do differently now, and what you are still curious about.

> [!NOTE]
> A link to the code goes here.
