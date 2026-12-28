---
title: Projects
description: Things I’ve made, starting with the ones I’d show you first.
layout: projects
menus:
  main:
    weight: 1
# The first one is worth reading first. The timeline sorts them by date.
# `started` is the day of the first commit in its public repository.
# `page` is optional: a page on this site to read about it, such as /writing/name.
projects:
  - name: Go renderer
    line: I wanted to understand 3D graphics from first principles, so I built a small renderer in Go. It began on the CPU and can now use the graphics card too.
    kind: Graphics
    started: 2025-10-10
    links:
      - https://github.com/Muddl/go_toy_renderer
  - name: Thyme & Place
    line: Estimates which fruit and vegetables are in season where you live, using monthly climate averages for 1991 to 2020. I check the estimates against published seasonal guides. It hasn’t launched yet.
    kind: Web app
    started: 2026-09-25
    links:
      - https://github.com/Muddl/thymeandplace
  - name: Puzzle Nook
    line: A quiet place to play a few puzzles a day, with no accounts and no tracking. It started as a Christmas present for my mom.
    kind: Games
    started: 2026-12-23
    links:
      - https://puzzles.wkaiser.com
      - https://github.com/Muddl/puzzle-nook
  - name: Riot API MCP servers
    line: Two servers that let an AI model look up League of Legends and Teamfight Tactics data. If a change connects parts of the code that should stay separate, the build fails.
    kind: Tool
    started: 2025-03-22
    links:
      - https://github.com/Muddl/riot-api-mcp-server
  - name: Ray tracers
    line: Two small renderers that follow rays of light through a scene. I wrote them by working through Peter Shirley’s first two ray tracing books.
    kind: Graphics
    started: 2022-12-07
    links:
      - https://github.com/Muddl/raytracing-in-weekend
      - https://github.com/Muddl/raytracing-next-weekend
  - name: Just Compiler
    line: An unfinished compiler for Julia, written in Rust for a class. It reads some of the language but can’t run a program. I adapted it from first-step-rust, a compiler for a small example language.
    kind: Class project
    started: 2021-11-14
    links:
      - https://github.com/Muddl/just-compiler
      - https://github.com/pku-minic/first-step-rust
  - name: This site
    line: My portfolio. The writing is kept as plain markdown files, so I can take it with me if I move the site or take it down.
    kind: Website
    started: 2026-12-28
    page: /colophon
    links:
      - https://github.com/Muddl/wkaiser.com
---

You can also see [the same projects by date](/timeline/).
