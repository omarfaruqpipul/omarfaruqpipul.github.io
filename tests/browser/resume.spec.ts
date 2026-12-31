/** Print regression tests exercise the real measured document, then parse the
 * generated PDF. Page count alone is insufficient: selected text, links, and
 * page bounds must survive, while deselected information must be absent.
 */
import { test, expect, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import deployment from '../../site.config.mjs';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
const base = process.env.PORTFOLIO_TEST_BASE || '';

async function openBuilder(page: Page) {
  await page.goto(`${base}/resume/`);
  await page.locator('#open-print-dialog').click();
  await expect(page.locator('#print-status')).not.toHaveText('Preparing your résumé…');
}
async function pdfContent(page: Page, letter = false) {
  await page
    .locator('#resume-print-dialog')
    .evaluate((element: HTMLDialogElement) => element.close());
  const buffer = await page.pdf({
    preferCSSPageSize: true,
    printBackground: true,
    displayHeaderFooter: false,
  });
  return parsePdf(buffer, letter);
}

async function parsePdf(buffer: Buffer, letter = false) {
  const task = getDocument({ data: new Uint8Array(buffer), useSystemFonts: true });
  const pdf = await task.promise;
  let text = '';
  const urls: string[] = [];
  for (let number = 1; number <= pdf.numPages; number++) {
    const sheet = await pdf.getPage(number);
    const content = await sheet.getTextContent();
    const viewport = sheet.getViewport({ scale: 1 });
    expect(viewport.width).toBeCloseTo(letter ? 612 : 595.28, 0);
    expect(viewport.height).toBeCloseTo(letter ? 792 : 841.89, 0);
    expect(content.items.some((item) => 'str' in item && item.str.trim())).toBe(true);
    let previous = viewport.height;
    for (const item of content.items)
      if ('str' in item) {
        text += item.str + ' ';
        // PDF uses bottom-up coordinates. No content may escape the page bounds.
        if (item.str.trim()) {
          expect(item.transform[5]).toBeGreaterThanOrEqual(36);
          expect(item.transform[5]).toBeLessThanOrEqual(viewport.height - 36);
          expect(item.transform[4]).toBeGreaterThanOrEqual(36);
          expect(item.transform[4] + item.width).toBeLessThanOrEqual(viewport.width - 36);
          // Baselines must progress monotonically down each single-column sheet.
          expect(item.transform[5]).toBeLessThanOrEqual(previous + 2);
          previous = item.transform[5];
        }
      }
    for (const annotation of await sheet.getAnnotations())
      if (annotation.url) urls.push(annotation.url);
  }
  const pages = pdf.numPages;
  await task.destroy();
  return { pages, text: text.replace(/\s+/g, ' '), urls };
}

test('default A4 preview matches the two-page PDF with verified content and links', async ({
  page,
}) => {
  await openBuilder(page);
  await expect(page.locator('#resume-print-output')).toHaveAttribute('data-pages', '2');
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

test('large selections and oversized paragraphs continue without truncation', async ({ page }) => {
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
  await expect(page.locator('#print-selected')).toBeEnabled();
  const expanded = await pdfContent(page);
  expect(expanded.pages).toBeGreaterThan(2);
  expect(expanded.text).toContain('Overflow fixture 23');
  expect(expanded.text).toContain('English');
  await expect(page.locator('#resume-print-output')).toContainText('Overflow fixture 23');
  await page.reload();
  await page.locator('#open-print-dialog').click();
  await page.evaluate(() => {
    document.querySelector('[data-resume-source] .cv-summary')!.textContent =
      'Oversized paragraph. '.repeat(700);
  });
  await page.getByRole('button', { name: 'Reset defaults' }).click();
  await expect(page.locator('#print-selected')).toBeEnabled();
  const long = await pdfContent(page);
  expect(long.text.match(/Oversized paragraph\./g)).toHaveLength(700);
  expect(long.text).toContain('English');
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
 * few headings. Measure each sheet before printing to catch overflow.
 */
test('Select all retains every detail and link in reading order without a portrait', async ({
  page,
}) => {
  await openBuilder(page);
  await page.getByRole('button', { name: 'Select all', exact: true }).click();
  await expect(page.locator('#resume-print-output')).toHaveAttribute('data-pages', '2');
  await expect(
    page.locator('#resume-print-output img, [data-selection="contact:portrait"]'),
  ).toHaveCount(0);
  const expected = await page.locator('#resume-print-output').evaluate((root) => ({
    text: [
      ...root.querySelectorAll(
        '.cv-name, .cv-headline, .cv-contact > *, h2, h3, .cv-date, .cv-subtitle, .cv-summary, .cv-detail, .cv-bullet, .cv-resource',
      ),
    ].map((el) => el.textContent!.replace(/\s+/g, '')),
    urls: [...root.querySelectorAll('a')].map((el) => el.href),
  }));
  expect(
    await page.locator('#resume-print-output .resume-sheet-content').evaluateAll((sheets) =>
      sheets.every((sheet) => {
        const bounds = sheet.getBoundingClientRect();
        return [...sheet.querySelectorAll('.cv-entry, .cv-section-title')].every((el) => {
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
  expect(pdf.pages).toBe(2);
  let remaining = pdf.text.replace(/\s+/g, '');
  for (const text of expected.text) {
    expect(remaining).toContain(text);
    remaining = remaining.slice(remaining.indexOf(text) + text.length);
  }
  for (const url of expected.urls) expect(pdf.urls).toContain(url);
});

test('future entries flow across as many sheets as needed', async ({ page }) => {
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
  const count = Number(await page.locator('#resume-print-output').getAttribute('data-pages'));
  await expect(page.locator('#print-selected')).toBeEnabled();
  const pdf = await pdfContent(page);
  expect(pdf.pages).toBe(count);
  for (const id of ['technext-support', 'cse-degree']) {
    for (let i = 0; i < 3; i++) expect(pdf.text).toContain(`Future ${id} ${i}`);
  }
  expect(pdf.text).toContain('English');
});

test('no-JavaScript print includes the complete résumé with safe margins', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto(`${process.env.TEST_URL || 'http://127.0.0.1:4321'}${base}/resume/`);
  await page.evaluate(() => document.fonts.ready);
  const pdf = await pdfContent(page);
  expect(pdf.pages).toBe(2);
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

test('responsive résumé stays single-column, keyboard accessible and legible in both themes', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(`${base}/resume/`);
  const doc = page.locator('[data-resume-source]');
  await expect(doc.locator('img, table, aside')).toHaveCount(0);
  await expect(doc.locator('ul li')).toHaveCount(3);
  await expect(doc.getByRole('heading', { level: 2 })).toHaveText([
    'Professional Summary',
    'Work Experience',
    'Projects',
    'Education',
    'Technical Skills',
    'Certifications',
    'Awards and Achievements',
    'Languages',
  ]);
  for (const width of [320, 768, 1024, 1600]) {
    await page.setViewportSize({ width, height: 850 });
    for (const theme of ['light', 'dark']) {
      await page.evaluate((theme) => (document.documentElement.dataset.theme = theme), theme);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
        true,
      );
      expect(
        await doc.evaluate((root) => {
          const header = root.querySelector('header')!.getBoundingClientRect();
          let bottom = header.bottom;
          return [...root.querySelectorAll('section')].every((el) => {
            const box = el.getBoundingClientRect();
            const stacked =
              box.top >= bottom && box.width === header.width && box.left === header.left;
            bottom = box.bottom;
            return stacked && el.scrollWidth <= el.clientWidth;
          });
        }),
      ).toBe(true);
    }
  }
  await page.evaluate(() => (document.documentElement.style.fontSize = '200%'));
  await page.setViewportSize({ width: 640, height: 900 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.locator('#open-print-dialog').focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('#open-print-dialog')).toBeFocused();
});

test('US Letter persists and reset returns to A4', async ({ page }) => {
  await openBuilder(page);
  await page.getByLabel('Paper size').selectOption('Letter');
  await expect(page.locator('[data-preview-count]')).toContainText('US Letter');
  const pdf = await pdfContent(page, true);
  expect(pdf.pages).toBe(2);
  expect(pdf.text).toContain('Languages');
  await openBuilder(page);
  await expect(page.getByLabel('Paper size')).toHaveValue('Letter');
  await page.getByRole('button', { name: 'Reset defaults' }).click();
  await expect(page.getByLabel('Paper size')).toHaveValue('A4');
});

test('direct download uses owner defaults and public links even after visitor changes', async ({
  page,
}) => {
  await openBuilder(page);
  await page.locator('[data-selection="section:projects"]').uncheck();
  await page.keyboard.press('Escape');
  const link = page.getByRole('link', { name: 'Download Resume', exact: true });
  const downloadPromise = page.waitForEvent('download');
  await link.click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe('Md_Omar_Faruq_Pipul_Resume.pdf');
  const pdf = await parsePdf(await readFile(await download.path()));
  expect(pdf.pages).toBe(2);
  expect(pdf.text).toContain('MedBuddy');
  expect(pdf.text).not.toMatch(/Customize|Download Resume|GPA|CGPA|Education Management System/);
  expect(pdf.urls.filter((url) => url.includes('/documents/certificates/'))).toHaveLength(6);
  const hrefs = await page
    .locator('[data-resume-source] a')
    .evaluateAll((links) => links.map((a) => a.getAttribute('href')!));
  for (const href of hrefs) {
    expect(pdf.urls).toContain(new URL(href, deployment.origin).href);
    if (href.startsWith('/')) expect((await page.request.get(href)).ok()).toBe(true);
  }
  expect(pdf.urls.join(' ')).not.toMatch(/localhost|127\.0\.0\.1/);
});
