import { expect } from '@playwright/test';
import { Given, When, Then } from './setup.mjs';

const figure = (page) => page.locator('live-figure');
const canvas = (page) => figure(page).locator('canvas');
const drawn = (page) => canvas(page).evaluate((c) => c.toDataURL());
// A place on the figure, as a part of its width and height.
async function place(page, x, y) {
  await canvas(page).scrollIntoViewIfNeeded();
  const box = await canvas(page).boundingBox();
  return [box.x + box.width * x, box.y + box.height * y];
}

Given('the script for the triangle gets lost on the way', async ({ page }) => {
  await page.route('**/triangle.js', (route) => route.abort());
});

When('I drag the top corner of the triangle', async ({ page, kept }) => {
  kept.before = await drawn(page);
  await page.mouse.move(...await place(page, 0.5, 0.12));
  await page.mouse.down();
  await page.mouse.move(...await place(page, 0.7, 0.3), { steps: 5 });
  await page.mouse.up();
});
When('I press Reset', async ({ page }) => { await page.getByRole('button', { name: 'Reset' }).click(); });
When('I pick corner {int} with the keyboard', async ({ page, kept }, corner) => {
  kept.before = await drawn(page);
  await canvas(page).focus();
  await page.keyboard.press(String(corner));
});
When('I press the {word} arrow key', async ({ page, kept }, way) => {
  kept.light = Number(await canvas(page).getAttribute('aria-valuenow'));
  await canvas(page).press(way === 'left' ? 'ArrowLeft' : 'ArrowRight');
});
When('I point at the middle of the triangle', async ({ page }) => { await page.mouse.move(...await place(page, 0.5, 0.55)); });
When('I point outside the triangle', async ({ page }) => { await page.mouse.move(...await place(page, 0.05, 0.1)); });
When('I move across the picture to the right', async ({ page }) => { await page.mouse.move(...await place(page, 0.9, 0.5)); });

Then('the triangle changes shape', async ({ page, kept }) => { await expect.poll(() => drawn(page)).not.toBe(kept.before); });
Then('the triangle is back as it was', async ({ page, kept }) => { await expect.poll(() => drawn(page)).toBe(kept.before); });
Then('the figure says {string}', async ({ page }, words) => { await expect(figure(page).locator('[aria-live]')).toHaveText(words); });
Then('the figure says how much each corner counts there', async ({ page }) => {
  const line = figure(page).locator('[aria-live]');
  await expect(line).toHaveText(/^\s*Weights here: 0\.\d\d, 0\.\d\d, 0\.\d\d\.$/);
  const sum = (await line.textContent()).match(/0\.\d\d/g).reduce((all, one) => all + Number(one), 0);
  expect(sum, 'the three together make a whole').toBeCloseTo(1, 1);
});
Then('the light is on the right', async ({ page }) => { await expect(canvas(page)).toHaveAttribute('aria-valuenow', '80'); });
Then('the light moves a little to the left', async ({ page, kept }) => { await expect(canvas(page)).toHaveAttribute('aria-valuenow', String(kept.light - 10)); });
Then('I see a picture of the triangle and its caption', async ({ page }) => {
  await figure(page).scrollIntoViewIfNeeded();
  await page.waitForTimeout(300); // long enough for the figure to have tried
  await expect(figure(page).getByRole('img', { name: /triangle/ })).toBeVisible();
  await expect(figure(page).locator('figcaption')).toBeVisible();
  await expect(canvas(page)).toHaveCount(0);
});
