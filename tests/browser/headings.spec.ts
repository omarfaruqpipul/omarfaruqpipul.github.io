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
  await expect(rail).toHaveAttribute('data-heading', 'Journey');
  await pin(page, '#heading-timeline');
  await expect(rail).toHaveAttribute('data-heading', 'Experience & Education');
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
  await pin(page, '#heading-certifications');
  await expect(rail).toHaveAttribute('data-heading', 'Training & Certifications');
  await pin(page, '#heading-timeline');
  await expect(rail).toHaveAttribute('data-heading', 'Experience & Education');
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
    'Experience & Education',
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
  await page.goto(`${base}/projects/bd-bus/`);
  const first = page.locator('.prose > h2').first();
  await first.evaluate(
    (el) =>
      (el.textContent =
        'A long section title that should wrap naturally without covering navigation or overflowing on a small phone'),
  );
  await pin(page, '.prose > h2');
  await expect(page.locator('.sticky-title-rail')).toContainText('A long section title');
  expect(
    await page.locator('.sticky-title-label').evaluate((el) => el.getAnimations().length),
  ).toBe(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  // Direct hashes preserve existing Markdown IDs and leave their target visible.
  await page.goto(`${base}/projects/bd-bus/#booking-workflow`);
  await expect
    .poll(() =>
      page
        .locator('#booking-workflow')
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
  const education = page.locator('[data-journey-entry="cse-degree"]');
  await expect(education.locator('.entry-expanded')).toBeHidden();
  await education.locator('summary').click();
  await expect(education.locator('.entry-expanded')).toContainText('152');
  await education.getByRole('link', { name: 'View BD BUS project' }).click();
  await expect(page.getByRole('heading', { name: 'Project overview' })).toBeVisible();
  await page.goto(`${base}/journey/`);
  const certificate = page.locator('[data-journey-entry="programming-hero-web"]');
  await expect(certificate).toContainText('WEB5-0329');
  await expect(certificate.getByRole('link', { name: 'View certificate' })).toHaveAttribute(
    'href',
    `${base}/documents/certificates/programming-hero-web-development.pdf`,
  );
  // All six evidence files must resolve through the current deployment base.
  const files = page.locator('a[href$=".pdf"]');
  await expect(files).toHaveCount(6);
  for (const href of await files.evaluateAll((links) =>
    links.map((link) => (link as HTMLAnchorElement).href),
  )) {
    const response = await page.request.get(href);
    expect(response.status()).toBe(200);
    expect(response.headers()['content-type']).toContain('application/pdf');
    expect((await response.body()).subarray(0, 5).toString()).toBe('%PDF-');
  }
  await expect(certificate.locator('.timeline-date')).toHaveCount(0);
  await expect(page.locator('[data-journey-entry="ssc-science"] .timeline-date')).toHaveText(
    '2016',
  );
  await page.goto(`${base}/projects/`);
  const project = page
    .locator('.project-card')
    .filter({ has: page.getByRole('link', { name: 'BD BUS', exact: true }) });
  await expect(project).toContainText('Full-stack developer');
  await project.locator('summary').click();
  await expect(project.locator('.entry-expanded')).toContainText('6 March 2024');
  await expect(project.getByRole('link', { name: 'Case study', exact: true })).toHaveAttribute(
    'href',
    `${base}/projects/bd-bus/`,
  );
});

test('expanded information works without JavaScript', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto(`${process.env.TEST_URL || 'http://127.0.0.1:4321'}${base}/journey/`);
  await page.locator('[data-journey-entry="programming-hero-web"] summary').click();
  await expect(
    page.locator('[data-journey-entry="programming-hero-web"] .entry-expanded'),
  ).toBeVisible();
  await expect(page.locator('.sticky-title-rail')).toHaveCount(0);
  await context.close();
});
