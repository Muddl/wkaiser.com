---
name: add-a-page
description: Sets up a new page or write-up on this site. Use when Wade wants to add, start or publish a page, post, note or project write-up.
---

# Add a page

You set up the page. Wade supplies what it says. Read `AGENTS.md` first: it has the markdown for each kind of picture.

## 1. Ask

Ask these together, and skip any that Wade has already answered:

1. What is the page about, and what should it be called?
2. **Is it for everyone, or for people only?** Everyone is the usual choice. People only asks AI to leave it alone, but it's a request and not a lock.
3. Where is the material: notes, a repository, past sessions, or Wade's own words in chat?

If the answer to 2 is people only, say that its markdown will still be public in this repository and stay in its history, and ask if that's all right **before the first commit**. If it isn't, stop. That page needs a private place for its markdown, which this site doesn't have yet.

## 2. Set it up

- A write-up: a folder in `content/writing/` with a short name in lowercase and dashes, and `index.md` inside. `content/writing/sample-write-up/` shows every kind of block, and stays a draft. With the first real write-up, take `draft: true` out of `content/writing/_index.md`.
- Any other page: one file in `content/`. The menu holds five links at most, so link to it from another page unless Wade wants it there.
- A blog post: a folder in `content/blog/`, set up the same way. It needs no particular sections. `tests/samples/blog/every-kind-of-block/` shows what it can hold.
- A demo: a folder in `content/demos/`, set up like a write-up. `content/demos/shading-with-dots/` is one to copy from. It isn't finished until it has scenarios in `tests/features/demos.feature` and the `test-demos` skill has passed.
- Fill in `title`, `description` and `date`. Add `audience: people` only if that was the answer.
- In a write-up, put in the section headings: The problem, How it works, What I decided, What I'd change.

## 3. Fill it with Wade's material

- Use what Wade gave you, in Wade's order and words where you can. Work through it with Wade in rounds.
- **Never make up** a fact, number, reason, lesson or feeling. Where something is missing, write "Placeholder:" and the question that would fill it.
- Suggest a picture only where it shows what the words can't. The first of these that does the job: none, a diagram, a table, a photo, a clip, a live figure.

## 4. Finish

Run the `check-before-shipping` skill, then open a pull request into `develop` that says who the page is for and lists any placeholders left.
