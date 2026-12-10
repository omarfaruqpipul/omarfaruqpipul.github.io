/** Behavioral checks for section-bounded headings and the richer card content.
 * Use real layout positions instead of hardcoded scroll distances so these tests
 * also exercise mobile, longer content and GitHub Pages repository paths.
 */
import { test, expect, type Page } from '@playwright/test';
const base = process.env.PORTFOLIO_TEST_BASE || '';
async function pin(page: Page, selector: string) {
  await page
    .locator(selector)
    .first()
    .evaluate((heading) => {
      const nav = document.querySelector('.site-header')!.getBoundingClientRect();
      window.scrollTo({
        top: scrollY + heading.getBoundingClientRect().top - nav.bottom + 30,
        behavior: 'instant',
      });
    });
}

test('one smaller heading follows the current section and restores on reverse scroll', async ({
  page,
}) => {
  await page.goto(`${base}/journey/`);
  const rail = page.locator('.sticky-title-rail');
  await expect(rail).toBeHidden();
  await pin(page, 'h1');
  await expect(rail).toHaveAttribute('data-heading', 'The journey so far.');
  await pin(page, '#heading-timeline');
  await expect(rail).toHaveAttribute('data-heading', 'Experience & education.');
  await expect(page.locator('[data-sticky-active]')).toHaveCount(1);
  await expect
    .poll(() =>
      page
        .locator('.sticky-title-label')
        .evaluate(
          (label) =>
            parseFloat(getComputedStyle(label).fontSize) <
            parseFloat(getComputedStyle(document.querySelector('#heading-timeline')!).fontSize),
        ),
    )
    .toBe(true);
  // A stable pin sits directly under the site navigation.
  await expect
    .poll(() =>
      rail.evaluate((el) =>
        Math.abs(
          el.getBoundingClientRect().top -
            document.querySelector('.site-header')!.getBoundingClientRect().bottom,
        ),
      ),
    )
    .toBeLessThan(2);
  await pin(page, '#heading-publications');
  await expect(rail).toHaveAttribute('data-heading', 'Publications.');
  await pin(page, '#heading-timeline');
  await expect(rail).toHaveAttribute('data-heading', 'Experience & education.');
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await expect(rail).toBeHidden();
  await expect(page.locator('[data-sticky-active]')).toHaveCount(0);
  await expect(page.locator('h1')).toHaveCSS('opacity', '1');
});

test('section ending pushes its heading away and the footer has no pinned title', async ({
  page,
}) => {
  await page.goto(`${base}/journey/`);
  await pin(page, '#heading-timeline');
  await expect(page.locator('.sticky-title-rail')).toHaveAttribute(
    'data-heading',
    'Experience & education.',
  );
  await page.evaluate(() => {
    const bottom = document.querySelector('#timeline')!.getBoundingClientRect().bottom;
    const nav = document.querySelector('.site-header')!.getBoundingClientRect().bottom;
    window.scrollTo({ top: scrollY + bottom - nav - 20, behavior: 'instant' });
  });
  await expect
    .poll(() =>
      page
        .locator('.sticky-title-rail')
        .evaluate(
          (el) =>
            el.hasAttribute('hidden') ||
            el.getBoundingClientRect().top <
              document.querySelector('.site-header')!.getBoundingClientRect().bottom,
        ),
    )
    .toBe(true);
  // Give the footer enough height to scroll the final section completely past
  // the navigation. At the natural page bottom it can still be in view.
  await page.evaluate(() => {
    const footer = document.querySelector<HTMLElement>('.site-footer')!;
    footer.style.minHeight = '120vh';
    window.scrollTo({ top: scrollY + footer.getBoundingClientRect().top, behavior: 'instant' });
  });
  await expect(page.locator('.sticky-title-rail')).toBeHidden();
});

test('article headings, anchors, long titles, and reduced motion remain usable', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(`${base}/blog/learning-by-building/`);
  const first = page.locator('.article-prose > h2').first();
  await first.evaluate(
    (el) =>
      (el.textContent =
        'A long section title that should wrap naturally without covering navigation or overflowing on a small phone'),
  );
  await pin(page, '.article-prose > h2');
  await expect(page.locator('.sticky-title-rail')).toContainText('A long section title');
  expect(
    await page.locator('.sticky-title-label').evaluate((el) => el.getAnimations().length),
  ).toBe(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  // Direct hashes preserve existing Markdown IDs and leave their target visible.
  await page.goto(`${base}/blog/learning-by-building/#give-the-experiment-one-question`);
  await expect
    .poll(() =>
      page
        .locator('#give-the-experiment-one-question')
        .evaluate(
          (el) =>
            el.getBoundingClientRect().top >=
            document.querySelector('.site-header')!.getBoundingClientRect().bottom,
        ),
    )
    .toBe(true);
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('.sticky-title-rail')).toBeHidden();
});

test('richer cards show working evidence actions and expandable information', async ({ page }) => {
  await page.goto(`${base}/journey/`);
  const paper = page.locator('[data-journey-entry="research-note"]');
  await expect(paper).toContainText('Example Author');
  await expect(paper).toContainText('Demonstration proceedings');
  await expect(paper.locator('.entry-expanded')).toBeHidden();
  await paper.locator('summary').click();
  await expect(paper.locator('.entry-expanded')).toBeVisible();
  await paper.getByRole('link', { name: 'Read paper' }).click();
  await expect(
    page.getByRole('heading', { name: 'An example research contribution' }),
  ).toBeVisible();
  await page.goto(`${base}/journey/`);
  const certificate = page.locator('[data-journey-entry="web-certificate"]');
  await expect(certificate).toContainText('DEMO-ONLY');
  await expect(certificate.getByRole('link', { name: 'View certificate' })).toHaveAttribute(
    'href',
    `${base}/documents/sample-certificate.svg`,
  );
  await page.goto(`${base}/projects/`);
  const project = page
    .locator('.project-card')
    .filter({ has: page.getByRole('link', { name: 'Fieldnotes', exact: true }) });
  await expect(project).toContainText('Product design & development');
  await project.locator('summary').click();
  await expect(project.locator('.entry-expanded')).toContainText('no measured product results');
  await expect(project.getByRole('link', { name: 'Case study', exact: true })).toHaveAttribute(
    'href',
    `${base}/projects/fieldnotes/`,
  );
});

test('expanded information works without JavaScript', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto(`${process.env.TEST_URL || 'http://127.0.0.1:4321'}${base}/journey/`);
  await page.locator('[data-journey-entry="research-note"] summary').click();
  await expect(page.locator('[data-journey-entry="research-note"] .entry-citation')).toBeVisible();
  await expect(page.locator('.sticky-title-rail')).toHaveCount(0);
  await context.close();
});
