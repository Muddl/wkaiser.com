---
title: Shading with dots
description: How the pictures on this site get every shade out of one color.
date: 2026-12-28
---

## The problem

The shaded pictures on this site are made of dots in one color. A dot is either filled or empty, with no gray in between. So how do you draw a shadow, or make a ball look round?

> [!NOTE]
> This demo was made for this site, to show how its own pictures are drawn.

The obvious rule is a cutoff at the halfway point: past it, a dot is filled, and short of it, the dot stays empty. But then soft shading turns into flat patches with hard edges.

## How it works

Take a grid of sixteen squares and number them. For a shade five sixteenths of the way from empty to full, fill numbers 1 to 5. Make the squares small enough and your eye mixes them into one even tone.

<live-figure script="squares.js">

![Sixteen numbered squares with 1 to 5 filled in, spread apart. Beside them, the same pattern repeated small enough to look like one even shade](squares.png)

*The squares fill in the order of their numbers. On the right, the same pattern is repeated so small that it blends into one shade.*

</live-figure>

Each new square goes into one of the biggest gaps left, so the filled ones stay evenly spread.

> [!NOTE]
> This is called [ordered dithering](https://en.wikipedia.org/wiki/Ordered_dithering). Bryce Bayer published this way of numbering the squares in 1973.

For a whole picture, repeat the numbers from edge to edge, so every dot has one. A dot is filled if the shade at that spot reaches its number. Here, shade runs from 0 for empty to 1 for full:

```js
filled = shade * 16 >= number
```

<live-figure script="ball.js">

![A ball on a floor with a line down the middle. To the left of the line it is flat patches with hard edges. To the right, dots shade it smoothly](ball.png)

*One ball, drawn with two rules. Left of the line, every dot has the same cutoff, halfway. Right of it, each dot’s number sets its own cutoff.*

</live-figure>

The ball and the site’s other shaded pictures use sixty-four numbers instead of sixteen, for finer steps between shades. In dark mode the dots stand for light, and shadows are left empty.

## What it costs

Up close you can see the grid, and faint detail smaller than a few dots can get lost. Another method, error diffusion, avoids the grid. Filling or emptying a dot makes it a little too strong or too weak, and the difference is passed on to its neighbors. But then each dot depends on the ones before it, and one small change can ripple across the picture.

With numbers, each dot is worked out alone. When the light moves in [the picture on the home page](/), a dot can only change if its own shade does.
