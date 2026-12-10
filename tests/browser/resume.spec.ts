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

test('default preview produces two actual A4 pages with selected content and links', async ({
  page,
}) => {
  await openBuilder(page);
  await expect(page.locator('#resume-print-output')).toHaveAttribute('data-pages', '2');
  await expect(page.locator('#print-selected')).toBeEnabled();
  const name = await page.locator('[data-resume-source] .cv-name').textContent();
  const email = await page
    .locator('[data-resume-source] [data-choice="contact:email"]')
    .getAttribute('href');
  const pdf = await pdfContent(page);
  expect(pdf.pages).toBe(2);
  expect(pdf.text).toContain(name!);
  expect(pdf.text).toContain('Software Engineering Intern');
  expect(pdf.text).toContain('Fieldnotes');
  expect(pdf.text).toContain('Student Community Volunteer');
  expect(pdf.text).not.toContain('Choose what to include');
  expect(pdf.text).not.toContain('Demo photo');
  expect(pdf.urls).toContain(email);
});

test('section, entry, and individual detail selections produce a faithful one-page PDF', async ({
  page,
}) => {
  await openBuilder(page);
  for (const section of [
    'experience',
    'projects',
    'research',
    'certifications',
    'awards',
    'volunteering',
  ])
    await page.locator(`[data-selection="section:${section}"]`).uncheck();
  await page.locator('[data-selection="entry:skills:web"]').uncheck();
  const details = page.locator('[data-control-entry="education:cse-degree"] details');
  await details.locator('summary').click();
  await details.locator('[data-selection^="description:"]').uncheck();
  await details.locator('[data-selection^="highlight:"]').uncheck();
  await page.locator('[data-selection="contact:location"]').uncheck();
  await expect(page.locator('#resume-print-output')).toHaveAttribute('data-pages', '1');
  const pdf = await pdfContent(page);
  expect(pdf.pages).toBe(1);
  expect(pdf.text).toContain('Computer Science');
  expect(pdf.text).toContain('Your University');
  expect(pdf.text).not.toContain('Software Engineering Intern');
  expect(pdf.text).not.toContain('Web & interfaces');
  expect(pdf.text).not.toContain('Add relevant coursework');
  expect(pdf.text).not.toContain('A place for your degree');
  expect(pdf.text).not.toContain('Sylhet');
});

test('over-limit selections preserve content and require trimming; oversized paragraphs are reported', async ({
  page,
}) => {
  await openBuilder(page);
  await page.evaluate(() => {
    const entry = document.querySelector('[data-resume-source] [data-entry="engineering-intern"]')!;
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
  await expect(page.locator('[data-selection="section:writing"]')).toBeChecked();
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
