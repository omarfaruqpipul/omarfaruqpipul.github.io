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
    '/projects/bd-bus/',
    '/projects/medbuddy/',
    '/projects/education-management-system/',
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
  await page.getByRole('searchbox').fill('BD BUS');
  await expect(page.locator('.project-card:visible')).toHaveCount(1);
  await page.getByRole('button', { name: 'React', exact: true }).click();
  await expect(page.locator('.project-card:visible')).toHaveCount(1);
  await page.getByRole('searchbox').fill('no matching project');
  await expect(page.getByRole('heading', { name: 'No projects found.' })).toBeVisible();
  await page.getByRole('searchbox').fill('');
  await expect(page.locator('.project-card:visible')).toHaveCount(1);
  await page.getByRole('button', { name: 'All projects', exact: true }).click();
  await expect(page.locator('.project-card:visible')).toHaveCount(3);
  await page.goto(path('/blog/'));
  await expect(page.getByRole('heading', { name: 'No articles published yet.' })).toBeVisible();
  await expect(page.locator('.post-row')).toHaveCount(0);
});

test('navigation and reduced motion', async ({ page, isMobile }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(path('/'));
  await expect(page.locator('[data-hero-constellation]')).toHaveAttribute(
    'data-motion-state',
    'reduced',
  );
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
  await expect(page).toHaveURL(/\/blog\/$/);
  await expect(page.getByRole('heading', { name: 'No articles published yet.' })).toBeVisible();
});

test('content remains available without JavaScript', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto((process.env.TEST_URL || 'http://127.0.0.1:4321') + path('/projects/'));
  await expect(page.locator('.project-card:visible')).toHaveCount(3);
  await page.getByRole('link', { name: 'BD BUS', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Project overview' })).toBeVisible();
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

test('project disclosures keep neighboring cards at their own height', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const route of ['/', '/projects/']) {
    await page.goto(path(route));
    await page.evaluate(() => document.fonts.ready);
    for (const theme of ['light', 'dark']) {
      await page.evaluate((value) => {
        document.documentElement.dataset.theme = value;
      }, theme);
      const cards = page.locator('.project-card');
      const count = route === '/' ? 2 : 3;
      await expect(cards).toHaveCount(count);
      const pairs = Array.from({ length: count }, (_, first) =>
        Array.from({ length: count }, (_, second) => [first, second]),
      )
        .flat()
        .filter(([first, second]) => first !== second);
      for (const [first, second] of pairs) {
        const active = cards.nth(first);
        const neighbor = cards.nth(second);
        const activeDetails = active.locator('details');
        const neighborDetails = neighbor.locator('details');
        const activeHeight = await active.evaluate((el) => el.getBoundingClientRect().height);
        const neighborHeight = await neighbor.evaluate((el) => el.getBoundingClientRect().height);

        await active.locator('summary').focus();
        await page.keyboard.press('Enter');
        await expect(activeDetails).toHaveJSProperty('open', true);
        await expect(neighborDetails).toHaveJSProperty('open', false);
        await expect(active.locator('.entry-expanded')).toBeVisible();
        await expect
          .poll(async () =>
            Math.abs(
              (await neighbor.evaluate((el) => el.getBoundingClientRect().height)) - neighborHeight,
            ),
          )
          .toBeLessThan(1);
        const expandedHeight = await active.evaluate((el) => el.getBoundingClientRect().height);
        expect(expandedHeight).toBeGreaterThan(activeHeight);

        await neighbor.locator('summary').click();
        await expect(neighborDetails).toHaveJSProperty('open', true);
        await expect(activeDetails).toHaveJSProperty('open', true);
        await expect
          .poll(async () =>
            Math.abs(
              (await active.evaluate((el) => el.getBoundingClientRect().height)) - expandedHeight,
            ),
          )
          .toBeLessThan(1);
        const expandedNeighborHeight = await neighbor.evaluate(
          (el) => el.getBoundingClientRect().height,
        );

        await active.locator('summary').click();
        await expect(activeDetails).toHaveJSProperty('open', false);
        await expect(neighborDetails).toHaveJSProperty('open', true);
        await expect
          .poll(async () =>
            Math.abs(
              (await active.evaluate((el) => el.getBoundingClientRect().height)) - activeHeight,
            ),
          )
          .toBeLessThan(1);
        await expect
          .poll(async () =>
            Math.abs(
              (await neighbor.evaluate((el) => el.getBoundingClientRect().height)) -
                expandedNeighborHeight,
            ),
          )
          .toBeLessThan(1);

        for (const label of await neighbor.locator('.project-details dt, .metadata-label').all()) {
          await expect(label).toHaveCSS('font-weight', '700');
        }
        for (const value of await neighbor
          .locator('.project-details dd, .project-details li')
          .all()) {
          await expect(value).toHaveCSS('font-size', '14px');
        }
        await neighbor.locator('summary').focus();
        await page.keyboard.press('Enter');
        await expect(neighborDetails).toHaveJSProperty('open', false);
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
          true,
        );
      }
    }
  }
});

test('project sidebars use bold labels and compact values', async ({ page }) => {
  for (const route of [
    '/projects/medbuddy/',
    '/projects/bd-bus/',
    '/projects/education-management-system/',
  ]) {
    await page.goto(path(route));
    for (const label of await page.locator('.case-meta dt, .case-meta .metadata-label').all()) {
      await expect(label).toHaveCSS('font-weight', '700');
    }
    for (const value of await page.locator('.case-meta dd, .project-full-details li').all()) {
      await expect(value).toHaveCSS('font-size', '14px');
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
  }
});

test('education project has a credited case study without changing homepage or resume', async ({
  page,
}) => {
  const title = 'Education Management System';
  await page.goto(path('/'));
  await expect(page.locator('.project-card')).toHaveCount(2);
  await expect(page.getByRole('link', { name: title, exact: true })).toHaveCount(0);

  await page.goto(path('/projects/'));
  await expect(page.locator('.project-card')).toHaveCount(3);
  await page.getByRole('searchbox').fill(title);
  await expect(page.locator('.project-card:visible')).toHaveCount(1);
  const card = page
    .locator('.project-card')
    .filter({ has: page.getByRole('link', { name: title, exact: true }) });
  await expect(card).toBeVisible();
  await page.getByRole('searchbox').fill('');
  await page.getByRole('button', { name: 'Java Swing', exact: true }).click();
  await expect(page.locator('.project-card:visible')).toHaveCount(1);
  await expect(card).toBeVisible();
  await page.getByRole('button', { name: 'All projects', exact: true }).click();
  await expect(page.locator('.project-card:visible')).toHaveCount(3);

  await card.locator('summary').click();
  for (const name of [
    'Tajwar Elahi Chowdhury',
    'Piyank Deb Nath Pujan',
    'Dewan Abir Mahmud',
    'Prokash Paul Pollob',
    'Md. Istiaque Khalique',
  ]) {
    await expect(card.locator('.entry-expanded')).toContainText(name);
  }
  await expect(card.locator('.entry-expanded')).toContainText('October 29, 2021');
  await expect(card.locator('.resource-links a')).toHaveCount(1);
  await card.getByRole('link', { name: 'Case study', exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`${path('/projects/education-management-system/')}$`));
  await expect(page.getByRole('heading', { name: title, exact: true })).toBeVisible();
  await expect(page.locator('.prose')).toContainText('Md Omar Faruq Pipul');
  await expect(page.locator('main')).not.toContainText('Pipul Boddyo');
  await expect(page.locator('.case-meta')).toContainText('Team Aunirban — six members');
  await expect(page.locator('.case-meta')).toContainText('Md. Saidur Rahman Kohinoor');
  await expect(page.locator('.case-meta')).toContainText('CSE-2214');
  await expect(page.locator('.case-meta a, .prose a')).toHaveCount(0);
  for (const heading of [
    'Users and features',
    'Scientific calculator and unit converter',
    'Technology and architecture',
    'Future development',
  ]) {
    await expect(page.getByRole('heading', { name: heading, exact: true })).toBeAttached();
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);

  await page.goto(path('/resume/'));
  await expect(page.locator('.resume-document')).not.toContainText(title);
});
