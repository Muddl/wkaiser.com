---
name: check-before-shipping
description: Checks a change to this site before it goes in a pull request or is merged. Use after changing any page, style, template or figure, or when asked whether the site is ready.
---

# Check before shipping

## 1. Let the scripts look

```sh
npm run lint
npm test
```

They cover links, headings, captions, share previews, structured data, crawlers and pages for people, color contrast, five screen widths, light and dark, and pages without scripts. `CHROMIUM=/path/to/chromium` uses a browser you already have.

If one fails, fix the page. After a fix, run only what failed: `npx playwright test -g "its name"` after `npm run build:drafts && npx bddgen`. A change in what a visitor can do needs a scenario in `tests/features/`.

## 2. Look at it yourself

Run `hugo server -D` and look at each page you changed on a phone width and a wide one, in light and in dark. Answer each with yes or no, and say what you saw:

1. Cover the pictures. Does the page still make sense?
2. Read only the captions. Do they tell the story by themselves?
3. Would the first paragraph make sense to someone outside the field?
4. Is there exactly one thing in the signal color in each figure?
5. In dark mode, does it look designed, or only switched?
6. Does everything work with the keyboard alone?
7. Can anything be taken away?

## 3. Check the words

- Is every fact something Wade said, or something you can point to? List any that aren't.
- Search the change for "Placeholder". Say which are left.
- Is there anything private: an email address, a phone number, an employer's internal details?
- Is the `audience` line what Wade chose?

## 4. Report

Say what passed, what didn't and what needs Wade's eye, in a few lines. Don't call it ready with a failing check or an unanswered question.
