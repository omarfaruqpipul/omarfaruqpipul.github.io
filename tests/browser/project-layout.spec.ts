import { test, expect, type Page } from '@playwright/test';

const base = process.env.PORTFOLIO_TEST_BASE || '';
const project = (page: Page, name: string) =>
  page.locator('.project-card').filter({ has: page.getByRole('link', { name, exact: true }) });

async function expectPacked(page: Page) {
  await expect
    .poll(() =>
      page.locator('.project-card:visible').evaluateAll((cards) => {
        const [first, second, third] = cards.map((card) => card.getBoundingClientRect());
        const nearGap = (value: number) => value >= 23 && value <= 25;
        if (Math.abs(first.left - second.left) < 1) {
          return nearGap(second.top - first.bottom) && nearGap(third.top - second.bottom);
        }
        const shorter = first.bottom <= second.bottom ? first : second;
        return (
          Math.abs(first.top - second.top) < 1 &&
          Math.abs(third.left - shorter.left) < 1 &&
          nearGap(third.top - shorter.bottom)
        );
      }),
    )
    .toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
}

test('project cards fill the shorter column after independent disclosure changes', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  for (const theme of ['light', 'dark']) {
    await page.goto(`${base}/projects/`);
    await page.evaluate((theme) => {
      document.documentElement.dataset.theme = theme;
    }, theme);
    await page.evaluate(() => document.fonts.ready);
    await expectPacked(page);
    const bus = project(page, 'BD BUS');
    const buddy = project(page, 'MedBuddy');
    await buddy.locator('summary').focus();
    await page.keyboard.press('Enter');
    await expect(buddy.locator('details')).toHaveJSProperty('open', true);
    await expect(bus.locator('details')).toHaveJSProperty('open', false);
    await expectPacked(page);
    await bus.locator('summary').click();
    await expectPacked(page);
    await buddy.locator('summary').click();
    await expectPacked(page);
    await bus.locator('summary').click();
    await expectPacked(page);
  }
  expect(errors).toEqual([]);
});

test('filtering and resizing repack visible project cards without leftover slots', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(`${base}/projects/`);
  await project(page, 'MedBuddy').locator('summary').click();
  await expectPacked(page);
  await page.getByRole('button', { name: 'Java', exact: true }).click();
  await expect(page.locator('.project-card:visible')).toHaveCount(2);
  await expect
    .poll(() =>
      page.locator('.project-card:visible').evaluateAll((cards) => {
        const [first, second] = cards.map((card) => card.getBoundingClientRect());
        return Math.abs(first.left - second.left) < 1
          ? second.top - first.bottom >= 23 && second.top - first.bottom <= 25
          : Math.abs(first.top - second.top) < 1;
      }),
    )
    .toBe(true);
  await page.getByRole('searchbox').fill('Education Management System');
  await expect(page.locator('.project-card:visible')).toHaveCount(1);
  await expect
    .poll(() =>
      page.locator('.project-grid').evaluate((grid) => {
        const card = grid.querySelector<HTMLElement>('.project-card:not([hidden])')!;
        return Math.abs(card.getBoundingClientRect().top - grid.getBoundingClientRect().top);
      }),
    )
    .toBeLessThan(1);
  await page.getByRole('searchbox').fill('no matching project');
  await expect(page.locator('.project-card:visible')).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'No projects found.' })).toBeVisible();
  await expect
    .poll(() =>
      page.locator('.project-grid').evaluate((grid) => grid.getBoundingClientRect().height),
    )
    .toBe(0);
  await page.getByRole('searchbox').fill('');
  await page.getByRole('button', { name: 'All projects', exact: true }).click();
  await expectPacked(page);
  for (const width of [375, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    await expectPacked(page);
  }
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('.project-grid')).toHaveCSS('display', 'block');
  await page.emulateMedia({ media: 'screen' });
  await expectPacked(page);
});

test('collaborator names use ordinary line spacing in cards and sidebars', async ({ page }) => {
  await page.goto(`${base}/projects/`);
  for (const [name, label, count] of [
    ['Education Management System', 'Collaborators', 5],
    ['MedBuddy', 'Contributors', 2],
  ] as const) {
    const card = project(page, name);
    await card.locator('summary').click();
    const value = card
      .locator('.entry-metadata > div')
      .filter({ has: page.locator('dt', { hasText: label }) })
      .locator('dd');
    await expect(value).toBeVisible();
    expect(
      await value.evaluate(
        (el) => el.getBoundingClientRect().height / parseFloat(getComputedStyle(el).lineHeight),
      ),
    ).toBeLessThanOrEqual(count + 0.1);
    await card.locator('summary').click();
  }
  for (const [route, label, count] of [
    ['education-management-system', 'Collaborators', 5],
    ['medbuddy', 'Contributors', 2],
  ] as const) {
    await page.goto(`${base}/projects/${route}/`);
    const value = page
      .locator('.case-meta .entry-metadata > div')
      .filter({ has: page.locator('dt', { hasText: label }) })
      .locator('dd');
    expect(
      await value.evaluate(
        (el) => el.getBoundingClientRect().height / parseFloat(getComputedStyle(el).lineHeight),
      ),
    ).toBeLessThanOrEqual(count + 0.1);
  }
});

test('project cards remain readable and independently expandable without JavaScript', async ({
  browser,
}) => {
  const context = await browser.newContext({
    javaScriptEnabled: false,
    viewport: { width: 1440, height: 1000 },
  });
  const page = await context.newPage();
  await page.goto(`${process.env.TEST_URL || 'http://127.0.0.1:4321'}${base}/projects/`);
  await expect(page.locator('.project-card')).toHaveCount(3);
  expect(await page.locator('.project-grid').getAttribute('data-masonry')).toBeNull();
  await project(page, 'MedBuddy').locator('summary').click();
  await expect(project(page, 'MedBuddy').locator('.entry-expanded')).toBeVisible();
  await expect(project(page, 'BD BUS').locator('details')).toHaveJSProperty('open', false);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await context.close();
});
