/** Exercise real motion state, pause/resume and progressive enhancement.
 * The tiny waits compare geometry over time, rather than taking brittle snapshots.
 */
import { test, expect, type Page } from '@playwright/test';
const base = process.env.PORTFOLIO_TEST_BASE || '';
async function openArt(page: Page) {
  await page.goto(`${base}/`);
  await page.locator('.hero-orbit').scrollIntoViewIfNeeded();
  await expect(page.locator('[data-hero-orbit]')).toHaveAttribute('data-motion-state', 'running');
}
const particle = (page: Page) => page.locator('[data-orbit-particle]').first();

test('orbits move and the keyboard pause control freezes and resumes them', async ({ page }) => {
  await openArt(page);
  await expect(page.locator('[data-orbit-particle]')).toHaveCount(6);
  const first = await particle(page).getAttribute('transform');
  await expect.poll(() => particle(page).getAttribute('transform')).not.toBe(first);
  const pause = page.getByRole('button', { name: 'Pause animation' });
  await pause.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('[data-hero-orbit]')).toHaveAttribute('data-motion-state', 'paused');
  const frozen = await particle(page).getAttribute('transform');
  await page.waitForTimeout(200);
  expect(await particle(page).getAttribute('transform')).toBe(frozen);
  await page.getByRole('button', { name: 'Resume animation' }).press('Enter');
  await expect.poll(() => particle(page).getAttribute('transform')).not.toBe(frozen);
});

test('offscreen motion stops and a manual pause survives leaving the hero', async ({ page }) => {
  await openArt(page);
  await page.locator('.site-footer').scrollIntoViewIfNeeded();
  await expect(page.locator('[data-hero-orbit]')).toHaveAttribute('data-motion-state', 'paused');
  const frozen = await particle(page).getAttribute('transform');
  await page.waitForTimeout(200);
  expect(await particle(page).getAttribute('transform')).toBe(frozen);
  await page.locator('.hero-orbit').scrollIntoViewIfNeeded();
  await expect(page.locator('[data-hero-orbit]')).toHaveAttribute('data-motion-state', 'running');
  await page.getByRole('button', { name: 'Pause animation' }).click();
  await page.locator('.site-footer').scrollIntoViewIfNeeded();
  await page.locator('.hero-orbit').scrollIntoViewIfNeeded();
  await expect(page.getByRole('button', { name: 'Resume animation' })).toBeVisible();
  await expect(page.locator('[data-hero-orbit]')).toHaveAttribute('data-motion-state', 'paused');
});

test('fine-pointer artwork tilts and returns; touch never tracks the pointer', async ({
  page,
  isMobile,
}) => {
  await openArt(page);
  const art = page.locator('.hero-art');
  const box = (await art.boundingBox())!;
  await page.mouse.move(box.x + box.width * 0.8, box.y + box.height * 0.3);
  const depth = page.locator('.orbital-depth');
  if (isMobile) {
    await page.waitForTimeout(150);
    await expect(depth).toHaveCSS('transform', 'matrix(1, 0, 0, 1, 0, 0)');
  } else {
    await expect
      .poll(() => depth.evaluate((el) => getComputedStyle(el).transform))
      .toContain('matrix3d');
    await page.mouse.move(0, 0);
    await expect
      .poll(() =>
        depth.evaluate((el) => {
          const matrix = new DOMMatrix(getComputedStyle(el).transform);
          return Math.abs(matrix.m13) + Math.abs(matrix.m23);
        }),
      )
      .toBeLessThan(0.001);
  }
});

test('reduced motion is static, including when the preference changes mid-animation', async ({
  page,
}) => {
  await openArt(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(page.locator('[data-hero-orbit]')).toHaveAttribute('data-motion-state', 'reduced');
  await expect(page.getByRole('button', { name: 'Motion reduced' })).toBeDisabled();
  const frozen = await particle(page).getAttribute('transform');
  await page.waitForTimeout(200);
  expect(await particle(page).getAttribute('transform')).toBe(frozen);
  expect(
    await page
      .locator('.hero')
      .evaluate(
        (el) => el.getAnimations({ subtree: true }).filter((a) => a.playState === 'running').length,
      ),
  ).toBe(0);
  await page.reload();
  await expect(page.locator('.hero-title')).toBeVisible();
  await expect(page.locator('.orbital-core')).toHaveCSS('opacity', '1');
  await expect(page.locator('[data-hero-orbit]')).toHaveAttribute('data-motion-state', 'reduced');
});

test('static SVG and hero links work without JavaScript', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto(`${process.env.TEST_URL || 'http://127.0.0.1:4321'}${base}/`);
  await expect(page.locator('.orbital-drawing')).toBeVisible();
  await expect(page.locator('.hero-motion-toggle')).toBeHidden();
  await expect(page.locator('.hero-description')).toHaveCSS('opacity', '1');
  await page.getByRole('link', { name: 'Explore my work' }).click();
  await expect(page).toHaveURL(new RegExp(`${base}/projects/$`));
  await context.close();
});

test('hero remains within the viewport with long copy and both color themes', async ({ page }) => {
  await page.goto(`${base}/`);
  await page
    .locator('.hero-title')
    .evaluate(
      (el) =>
        (el.textContent =
          'Building thoughtful software, exploring new ideas, and documenting a lifelong journey of learning.'),
    );
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
  }
  await page.locator('.hero-orbit').scrollIntoViewIfNeeded();
  const before = await page
    .locator('.orbital-particle')
    .first()
    .evaluate((el) => getComputedStyle(el).fill);
  await page.getByRole('button', { name: /Switch to .* theme/ }).click();
  const after = await page
    .locator('.orbital-particle')
    .first()
    .evaluate((el) => getComputedStyle(el).fill);
  expect(after).not.toBe(before);
});
