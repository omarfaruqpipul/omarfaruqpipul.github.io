/** Test the real rendered constellation: multiple motion layers, pointer depth,
 * responsive density, and all pause/static states. No image snapshots required.
 */
import { test, expect, type Page } from '@playwright/test';
const base = process.env.PORTFOLIO_TEST_BASE || '';
const root = (page: Page) => page.locator('[data-hero-constellation]');
const art = (page: Page) => page.locator('.constellation-drawing:visible');
const node = (page: Page) => art(page).locator('[data-constellation-node]').first();
const geometry = (page: Page) => art(page).evaluate((el) => el.innerHTML);
async function openArt(page: Page) {
  await page.goto(`${base}/`);
  await page.locator('.constellation-art').scrollIntoViewIfNeeded();
  await expect(root(page)).toHaveAttribute('data-motion-state', 'running');
}

test('nodes drift, depth changes and multiple light pulses travel; keyboard pause freezes everything', async ({
  page,
  isMobile,
}) => {
  await openArt(page);
  await expect(art(page).locator('[data-constellation-node]')).toHaveCount(isMobile ? 28 : 48);
  await expect(art(page).locator('[data-constellation-pulse]')).toHaveCount(isMobile ? 5 : 8);
  const position = await node(page).getAttribute('transform');
  const depth = await node(page).getAttribute('opacity');
  const pulses = await art(page)
    .locator('[data-pulse-point]')
    .evaluateAll((elements) => elements.map((el) => el.getAttribute('transform')));
  await expect.poll(() => node(page).getAttribute('transform')).not.toBe(position);
  await expect.poll(() => node(page).getAttribute('opacity')).not.toBe(depth);
  await expect
    .poll(async () => {
      const current = await art(page)
        .locator('[data-pulse-point]')
        .evaluateAll((elements) => elements.map((el) => el.getAttribute('transform')));
      return current.filter((position, index) => position !== pulses[index]).length;
    })
    .toBeGreaterThan(2);
  await page.getByRole('button', { name: 'Pause animation' }).press('Enter');
  await expect(root(page)).toHaveAttribute('data-motion-state', 'paused');
  const frozen = await geometry(page);
  await page.waitForTimeout(200);
  expect(await geometry(page)).toBe(frozen);
  await page.getByRole('button', { name: 'Resume animation' }).press('Enter');
  await expect.poll(() => geometry(page)).not.toBe(frozen);
});

test('offscreen and hidden documents stop drawing; manual pause survives returning', async ({
  page,
}) => {
  await openArt(page);
  await page.locator('.site-footer').scrollIntoViewIfNeeded();
  await expect(root(page)).toHaveAttribute('data-motion-state', 'paused');
  const frozen = await geometry(page);
  await page.waitForTimeout(200);
  expect(await geometry(page)).toBe(frozen);
  await page.locator('.constellation-art').scrollIntoViewIfNeeded();
  await expect(root(page)).toHaveAttribute('data-motion-state', 'running');
  // Model the browser visibility signal explicitly; headless tabs otherwise
  // do not consistently become hidden when another tab is activated.
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await expect(root(page)).toHaveAttribute('data-motion-state', 'paused');
  const hidden = await geometry(page);
  await page.waitForTimeout(200);
  expect(await geometry(page)).toBe(hidden);
  await page.evaluate(() => {
    Reflect.deleteProperty(document, 'hidden');
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await expect(root(page)).toHaveAttribute('data-motion-state', 'running');
  await page.getByRole('button', { name: 'Pause animation' }).click();
  await page.locator('.site-footer').scrollIntoViewIfNeeded();
  await page.locator('.constellation-art').scrollIntoViewIfNeeded();
  await expect(page.getByRole('button', { name: 'Resume animation' })).toBeVisible();
  await expect(root(page)).toHaveAttribute('data-motion-state', 'paused');
});

test('desktop pointer adds perspective and eases back; touch never tilts', async ({
  page,
  isMobile,
}) => {
  await openArt(page);
  const box = (await page.locator('.constellation-art').boundingBox())!;
  await page.mouse.move(box.x + box.width * 0.85, box.y + box.height * 0.25);
  if (isMobile) {
    await page.waitForTimeout(200);
    await expect(root(page)).toHaveAttribute('data-pointer-x', '0.000');
    await expect(root(page)).toHaveAttribute('data-pointer-y', '0.000');
  } else {
    await expect
      .poll(async () => Number(await root(page).getAttribute('data-pointer-x')))
      .toBeGreaterThan(0.5);
    await expect
      .poll(async () => Number(await root(page).getAttribute('data-pointer-y')))
      .toBeLessThan(-0.3);
    await page.mouse.move(0, 0);
    await expect
      .poll(async () => Math.abs(Number(await root(page).getAttribute('data-pointer-x'))))
      .toBeLessThan(0.01);
    await expect
      .poll(async () => Math.abs(Number(await root(page).getAttribute('data-pointer-y'))))
      .toBeLessThan(0.01);
  }
});

test('responsive density changes keep the art bounded and preserve manual pause', async ({
  page,
}) => {
  await openArt(page);
  await page.getByRole('button', { name: 'Pause animation' }).click();
  for (const width of [390, 1440, 320, 768]) {
    await page.setViewportSize({ width, height: 1000 });
    await expect(art(page)).toHaveCount(1);
    await expect(art(page).locator('[data-constellation-node]')).toHaveCount(
      width <= 600 ? 28 : 48,
    );
    await expect(page.getByRole('button', { name: 'Resume animation' })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
    expect(
      await art(page).evaluate((svg) =>
        [...svg.querySelectorAll('[data-constellation-node]')].every((node) => {
          const box = (node as SVGGraphicsElement).getBBox();
          const matrix = (node as SVGGraphicsElement).transform.baseVal.consolidate()!.matrix;
          return (
            Number.isFinite(matrix.e + matrix.f) &&
            matrix.e + box.x >= 0 &&
            matrix.e + box.x + box.width <= 640 &&
            matrix.f + box.y >= 0 &&
            matrix.f + box.y + box.height <= 460
          );
        }),
      ),
    ).toBe(true);
  }
});

test('reduced motion and print use a complete static constellation, including preference changes', async ({
  page,
}) => {
  await openArt(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(root(page)).toHaveAttribute('data-motion-state', 'reduced');
  await expect(page.getByRole('button', { name: 'Motion reduced' })).toBeDisabled();
  const frozen = await geometry(page);
  await page.waitForTimeout(200);
  expect(await geometry(page)).toBe(frozen);
  expect(
    await page
      .locator('.hero')
      .evaluate(
        (el) => el.getAnimations({ subtree: true }).filter((a) => a.playState === 'running').length,
      ),
  ).toBe(0);
  await page.reload();
  await expect(page.locator('.hero-title')).toBeVisible();
  await expect(art(page)).toBeVisible();
  await page.emulateMedia({ reducedMotion: 'no-preference', media: 'print' });
  await expect(root(page)).toHaveAttribute('data-motion-state', 'paused');
  const printed = await geometry(page);
  await page.waitForTimeout(200);
  expect(await geometry(page)).toBe(printed);
  await expect(page.locator('.hero-motion-toggle')).toBeHidden();
});

test('static SVG and hero links work without JavaScript, with no diagram captions', async ({
  browser,
  isMobile,
}) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto(`${process.env.TEST_URL || 'http://127.0.0.1:4321'}${base}/`);
  await expect(art(page)).toBeVisible();
  await expect(art(page).locator('[data-constellation-node]')).toHaveCount(isMobile ? 28 : 48);
  await expect(root(page)).not.toContainText(
    /Browser|API|Database|React|MongoDB|architecture|Request/,
  );
  await expect(page.locator('.hero-motion-toggle')).toBeHidden();
  await expect(page.locator('.hero-description')).toHaveCSS('opacity', '1');
  await page.getByRole('link', { name: 'View Projects', exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`${base}/projects/$`));
  await context.close();
});

test('long identity text fits small screens and both themes give the network distinct colors', async ({
  page,
}) => {
  await openArt(page);
  await page
    .locator('.hero-title')
    .evaluate(
      (el) =>
        (el.textContent =
          'A long professional name that should wrap without clipping the interface'),
    );
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
  }
  const before = await art(page)
    .locator('.constellation-pulse-core')
    .first()
    .evaluate((el) => getComputedStyle(el).fill);
  await page.getByRole('button', { name: /Switch to .* theme/ }).click();
  const after = await art(page)
    .locator('.constellation-pulse-core')
    .first()
    .evaluate((el) => getComputedStyle(el).fill);
  expect(after).not.toBe(before);
});
