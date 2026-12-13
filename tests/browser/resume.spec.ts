/** Print regression tests exercise the real measured document, then parse the
 * generated PDF. Page count alone is insufficient: selected text, links, and
 * page bounds must survive, while deselected information must be absent.
 */
import { test, expect, type Page } from '@playwright/test';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
const base = process.env.PORTFOLIO_TEST_BASE || '';

async function openBuilder(page: Page) {
  await page.goto(`${base}/resume/`);
  await page.locator('#open-print-dialog').click();
  await expect(page.locator('#print-status')).not.toHaveText('Preparing your résumé…');
}
async function pdfContent(page: Page) {
  await page
    .locator('#resume-print-dialog')
    .evaluate((element: HTMLDialogElement) => element.close());
  const buffer = await page.pdf({
    preferCSSPageSize: true,
    printBackground: true,
    displayHeaderFooter: false,
  });
  const task = getDocument({ data: new Uint8Array(buffer), useSystemFonts: true });
  const pdf = await task.promise;
  let text = '';
  const urls: string[] = [];
  for (let number = 1; number <= pdf.numPages; number++) {
    const sheet = await pdf.getPage(number);
    const content = await sheet.getTextContent();
    const viewport = sheet.getViewport({ scale: 1 });
    expect(viewport.width).toBeCloseTo(595.28, 0);
    expect(viewport.height).toBeCloseTo(841.89, 0);
    for (const item of content.items)
      if ('str' in item) {
        text += item.str + ' ';
        // PDF uses bottom-up coordinates. No content may escape the page bounds.
        if (item.str.trim()) {
          expect(item.transform[5]).toBeGreaterThanOrEqual(0);
          expect(item.transform[5]).toBeLessThanOrEqual(viewport.height);
          expect(item.transform[4]).toBeGreaterThanOrEqual(0);
          expect(item.transform[4] + item.width).toBeLessThanOrEqual(viewport.width + 1);
        }
      }
    for (const annotation of await sheet.getAnnotations())
      if (annotation.url) urls.push(annotation.url);
  }
  const pages = pdf.numPages;
  await task.destroy();
  return { pages, text: text.replace(/\s+/g, ' '), urls };
}

test('all default entries fit one actual A4 page with verified content and links', async ({
  page,
}) => {
  await openBuilder(page);
  await expect(page.locator('#resume-print-output')).toHaveAttribute('data-pages', '1');
  const previewPages = Number(
    await page.locator('#resume-print-output').getAttribute('data-pages'),
  );
  await expect(page.locator('[data-selection="entry:education:hsc-science"]')).toBeChecked();
  await expect(page.locator('[data-selection="entry:education:ssc-science"]')).toBeChecked();
  await expect(page.locator('#print-selected')).toBeEnabled();
  const name = await page.locator('[data-resume-source] .cv-name').textContent();
  const email = await page
    .locator('[data-resume-source] [data-choice="contact:email"]')
    .getAttribute('href');
  const pdf = await pdfContent(page);
  expect(pdf.pages).toBe(previewPages);
  expect(pdf.text).toContain(name!);
  expect(pdf.text).toContain('Technical Support Engineer');
  expect(pdf.text).toContain('BD BUS');
  expect(pdf.text).toContain('Leading University');
  expect(pdf.text).not.toMatch(
    /\b(?:GPA|CGPA|First Class)\b|A\+|3\.40\/4\.00|4\.67\/5\.00|4\.56\/5\.00/i,
  );
  expect(pdf.text).toContain('Batch Topper');
  expect(pdf.text).toContain('Brindaban');
  expect(pdf.text).toContain('Govt. High School');
  expect(pdf.text).not.toContain('Example');
  expect(pdf.text).not.toContain('Choose what to include');
  expect(pdf.text).not.toContain('Demo photo');
  expect(pdf.urls).toContain(email);
});

test('section, entry, and individual detail selections produce a faithful one-page PDF', async ({
  page,
}) => {
  await openBuilder(page);
  for (const section of ['experience', 'projects', 'certifications', 'awards'])
    await page.locator(`[data-selection="section:${section}"]`).uncheck();
  await page.locator('[data-selection="entry:skills:web"]').uncheck();
  const details = page.locator('[data-control-entry="education:cse-degree"] details');
  await details.locator('summary').click();
  await details.locator('[data-selection^="description:"]').uncheck();
  await page.locator('[data-selection="contact:location"]').uncheck();
  await expect(page.locator('#resume-print-output')).toHaveAttribute('data-pages', '1');
  const pdf = await pdfContent(page);
  expect(pdf.pages).toBe(1);
  expect(pdf.text).toContain('Computer Science');
  expect(pdf.text).toContain('Leading University');
  expect(pdf.text).not.toContain('ThemeWagon, Technext Limited');
  expect(pdf.text).not.toContain('Frontend');
  expect(pdf.text).not.toContain('152-credit undergraduate degree.');
  expect(pdf.text).not.toContain('Sylhet');
});

test('over-limit selections preserve content and require trimming; oversized paragraphs are reported', async ({
  page,
}) => {
  await openBuilder(page);
  await page.evaluate(() => {
    const entry = document.querySelector('[data-resume-source] [data-entry="technext-support"]')!;
    for (let i = 0; i < 24; i++) {
      const copy = entry.cloneNode(true) as HTMLElement;
      copy.querySelector('h3')!.textContent = `Overflow fixture ${i}`;
      entry.parentElement!.append(copy);
    }
  });
  await page.getByRole('button', { name: 'Reset defaults' }).click();
  await expect(page.locator('#print-selected')).toBeDisabled();
  await expect(page.locator('#print-status')).toContainText('fit within two pages');
  await expect(page.locator('#resume-print-output')).toContainText('Overflow fixture 23');
  await page.reload();
  await page.locator('#open-print-dialog').click();
  await page.evaluate(() => {
    document.querySelector('[data-resume-source] .cv-summary')!.textContent =
      'Oversized paragraph. '.repeat(700);
  });
  await page.getByRole('button', { name: 'Reset defaults' }).click();
  await expect(page.locator('#print-status')).toContainText('oversized block');
  await expect(page.locator('#print-selected')).toBeDisabled();
});

test('preferences persist, reset works, and Escape restores focus', async ({ page }) => {
  await openBuilder(page);
  await page.locator('[data-selection="section:projects"]').uncheck();
  await page.keyboard.press('Escape');
  await expect(page.locator('#open-print-dialog')).toBeFocused();
  await page.reload();
  await page.locator('#open-print-dialog').click();
  await expect(page.locator('[data-selection="section:projects"]')).not.toBeChecked();
  await page.getByRole('button', { name: 'Reset defaults' }).click();
  await expect(page.locator('[data-selection="section:projects"]')).toBeChecked();
  await page.getByRole('button', { name: 'Clear', exact: true }).click();
  await expect(page.locator('#print-status')).toHaveText('Choose at least one section to print.');
  await expect(page.locator('#print-selected')).toBeDisabled();
  await page.getByRole('button', { name: 'Select all', exact: true }).click();
  await expect(page.locator('[data-selection="section:languages-spoken"]')).toBeChecked();
  await expect(page.locator('[data-selection="entry:education:hsc-science"]')).toBeChecked();
  await expect(page.locator('[data-selection="entry:education:ssc-science"]')).toBeChecked();
});

test('dialog survives unavailable storage and a canceled native print', async ({ page }) => {
  await page.addInitScript(() => {
    Storage.prototype.getItem = () => {
      throw new Error('Storage unavailable');
    };
    Storage.prototype.setItem = () => {
      throw new Error('Storage unavailable');
    };
    // Simulate the native dialog lifecycle without opening an OS modal in CI.
    window.print = () => {
      window.dispatchEvent(new Event('beforeprint'));
      window.dispatchEvent(new Event('afterprint'));
    };
  });
  await openBuilder(page);
  await expect(page.locator('#print-selected')).toBeEnabled();
  await page.locator('#print-selected').click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await expect(page.locator('body')).not.toHaveClass(/resume-printing/);
  await expect(page.locator('[data-selection="section:education"]')).toBeChecked();
});

/** Compare every selected text block and URL with the actual PDF, not only a
 * few headings. Column bounds also catch overlaps that page counts cannot.
 */
test('Select all including portrait retains every detail and link on one page', async ({
  page,
}) => {
  await openBuilder(page);
  await page.getByRole('button', { name: 'Select all', exact: true }).click();
  await expect(page.locator('#resume-print-output')).toHaveAttribute('data-pages', '1');
  await expect(page.locator('#resume-print-output .cv-portrait')).toBeAttached();
  const expected = await page.locator('#resume-print-output').evaluate((root) => ({
    text: [
      ...root.querySelectorAll(
        '.cv-name, .cv-headline, .cv-contact > *, h3, .cv-date, .cv-subtitle, .cv-summary, .cv-detail, .cv-bullet, .cv-resource',
      ),
    ].map((el) => el.textContent!.replace(/\s+/g, '')),
    urls: [...root.querySelectorAll('a')].map((el) => el.href),
  }));
  expect(
    await page.locator('#resume-print-output .cv-column').evaluateAll((columns) =>
      columns.every((column) => {
        const bounds = column.getBoundingClientRect();
        return [...column.querySelectorAll('.cv-entry, .cv-section-title')].every((el) => {
          const box = el.getBoundingClientRect();
          return (
            box.left >= bounds.left - 1 &&
            box.right <= bounds.right + 1 &&
            box.bottom <= bounds.bottom + 1
          );
        });
      }),
    ),
  ).toBe(true);
  const pdf = await pdfContent(page);
  expect(pdf.pages).toBe(1);
  for (const text of expected.text) expect(pdf.text.replace(/\s+/g, '')).toContain(text);
  for (const url of expected.urls) expect(pdf.urls).toContain(url);
});

test('future additions continue both columns onto a readable second page', async ({ page }) => {
  await openBuilder(page);
  await page.evaluate(() => {
    for (const id of ['technext-support', 'cse-degree']) {
      const original = document.querySelector(`[data-resume-source] [data-entry="${id}"]`)!;
      for (let i = 0; i < 3; i++) {
        const copy = original.cloneNode(true) as HTMLElement;
        copy.querySelector('h3')!.textContent = `Future ${id} ${i}`;
        original.parentElement!.append(copy);
      }
    }
  });
  await page.getByRole('button', { name: 'Reset defaults' }).click();
  await expect(page.locator('#resume-print-output')).toHaveAttribute('data-pages', '2');
  await expect(page.locator('#print-selected')).toBeEnabled();
  const pdf = await pdfContent(page);
  expect(pdf.pages).toBe(2);
  for (const id of ['technext-support', 'cse-degree']) {
    for (let i = 0; i < 3; i++) expect(pdf.text).toContain(`Future ${id} ${i}`);
  }
  expect(pdf.text).toContain('English');
});

test('no-JavaScript print includes the complete résumé on one A4 page', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto(`${process.env.TEST_URL || 'http://127.0.0.1:4321'}${base}/resume/`);
  await page.evaluate(() => document.fonts.ready);
  const pdf = await pdfContent(page);
  expect(pdf.pages).toBe(1);
  for (const text of [
    'BD BUS',
    'Brindaban',
    'Govt. High School',
    'CyberSAFE',
    'English',
    'Batch Topper',
  ])
    expect(pdf.text).toContain(text);
  await context.close();
});

test('screen columns stack on mobile and remain legible in both themes', async ({
  page,
  isMobile,
}) => {
  await page.goto(`${base}/resume/`);
  const columns = page.locator('[data-resume-source] .cv-columns');
  await expect(columns).toHaveCSS('display', isMobile ? 'block' : 'grid');
  for (const theme of ['light', 'dark']) {
    await page.evaluate((theme) => (document.documentElement.dataset.theme = theme), theme);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
    await expect(
      page.locator('[data-resume-source] [data-entry="spoken-languages"]'),
    ).toBeVisible();
  }
});
