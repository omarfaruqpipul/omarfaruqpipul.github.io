/** Regression checks for public behavior. Keep fixture assertions aligned with
 * intentional content changes; do not weaken pagination or publishing guarantees.
 */
import { test, expect } from '@playwright/test';
const base = process.env.PORTFOLIO_TEST_BASE || '';
const path = (value: string) => base + value;

test('pages, theme, and responsive layout', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  for (const route of [
    '/',
    '/about/',
    '/journey/',
    '/projects/',
    '/blog/',
    '/contact/',
    '/resume/',
    '/projects/fieldnotes/',
    '/blog/learning-by-building/',
  ]) {
    const response = await page.goto(path(route));
    expect(response?.status()).toBe(200);
    await expect(page.locator('h1')).toHaveCount(1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
  }
  await page.getByRole('button', { name: /Switch to .* theme/ }).click();
  const theme = await page.locator('html').getAttribute('data-theme');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', theme!);
  expect(errors).toEqual([]);
});

test('search and tag filters compose and recover from no results', async ({ page }) => {
  await page.goto(path('/projects/'));
  await page.getByRole('searchbox').fill('orbit');
  await expect(page.locator('.project-card:visible')).toHaveCount(1);
  await page.getByRole('button', { name: 'Python', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'No projects found.' })).toBeVisible();
  await page.getByRole('searchbox').fill('');
  await expect(page.locator('.project-card:visible')).toHaveCount(1);
  await page.getByRole('button', { name: 'All projects', exact: true }).click();
  await expect(page.locator('.project-card:visible')).toHaveCount(3);
  await page.goto(path('/blog/'));
  await page.getByRole('searchbox').fill('learning');
  await expect(page.locator('.post-row:visible')).toHaveCount(2);
  await page.getByRole('button', { name: 'Personal', exact: true }).click();
  await expect(page.locator('.post-row:visible')).toHaveCount(1);
});

test('navigation, article anchors, and reduced motion', async ({ page, isMobile }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(path('/'));
  expect(
    await page.locator('.orbital-lines').evaluate((el) => getComputedStyle(el).animationName),
  ).toBe('none');
  if (isMobile) {
    const button = page.getByRole('button', { name: 'Open navigation' });
    await button.click();
    await expect(page.getByRole('navigation', { name: 'Mobile navigation' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(button).toHaveAttribute('aria-expanded', 'false');
    await button.click();
    await page
      .getByRole('navigation', { name: 'Mobile navigation' })
      .getByRole('link', { name: 'Blog', exact: true })
      .click();
  } else {
    await page
      .getByRole('navigation', { name: 'Main navigation' })
      .getByRole('link', { name: 'Blog', exact: true })
      .click();
  }
  await page.getByRole('link', { name: 'Learning by building small things' }).click();
  await page
    .getByRole('navigation', { name: 'Table of contents' })
    .getByRole('link', { name: 'Give the experiment one question' })
    .click();
  await expect(page).toHaveURL(/#give-the-experiment-one-question$/);
});

test('content remains available without JavaScript', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto((process.env.TEST_URL || 'http://127.0.0.1:4321') + path('/projects/'));
  await expect(page.locator('.project-card:visible')).toHaveCount(3);
  await page.getByRole('link', { name: 'Fieldnotes', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'A little space to think' })).toBeVisible();
  await context.close();
});

test('print layout and unknown-route recovery', async ({ page }) => {
  await page.goto(path('/resume/'));
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('.site-header')).toBeHidden();
  await expect(page.locator('.resume-toolbar')).toBeHidden();
  // CSS media emulation does not dispatch beforeprint; verify the full-source
  // fallback here. resume.spec.ts tests the actual paginated PDF lifecycle.
  await expect(page.locator('.resume-document')).toBeVisible();
  await page.emulateMedia({ media: 'screen' });
  const response = await page.goto(path('/known-page/missing-segment/'));
  expect(response?.status()).toBe(404);
  await expect(page.getByRole('link', { name: 'Back to home', exact: true })).toHaveAttribute(
    'href',
    path('/'),
  );
});
