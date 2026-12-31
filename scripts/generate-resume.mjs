/** Render the built résumé in a clean browser context. Fulfill requests from
 * dist under the production origin so PDF links work outside the portfolio
 * without starting a server, calling the live site or reading user preferences.
 */
import { writeFile } from 'node:fs/promises';
import { resolve, sep } from 'node:path';
import deployment from '../site.config.mjs';

const root = resolve('dist');
const base = (process.env.PORTFOLIO_TEST_BASE || deployment.base).replace(/\/$/, '') + '/';
async function renderResume(site, fromBuild) {
  const { chromium } = await import('@playwright/test');
  const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROME });
  try {
    const page = await browser.newPage({ reducedMotion: 'reduce', colorScheme: 'light' });
    await page.route('**/*', async (route) => {
      const url = new URL(route.request().url());
      if (url.origin !== site.origin || !url.pathname.startsWith(base)) return route.abort();
      if (!fromBuild) return route.continue();
      const path = decodeURIComponent(url.pathname.slice(base.length));
      const file = resolve(root, path.endsWith('/') ? path + 'index.html' : path);
      if (!file.startsWith(root + sep)) return route.abort();
      await route.fulfill({ path: file });
    });
    await page.goto(new URL('resume/', site).href);
    const output = page.locator('#resume-print-output[data-valid]');
    await output.waitFor({ state: 'attached' });
    if ((await output.getAttribute('data-valid')) !== 'true') {
      throw new Error('Select at least one default résumé section in src/data/resume.json.');
    }
    // The download attribute is the single source of truth for the filename.
    const filename = await page.locator('[data-resume-download]').getAttribute('download');
    if (!filename || !/^[\p{L}\p{N}_]+_Resume\.pdf$/u.test(filename)) {
      throw new Error('Missing or invalid résumé download filename.');
    }
    const pdf = await page.pdf({
      preferCSSPageSize: true,
      displayHeaderFooter: false,
      printBackground: true,
      tagged: true,
    });
    return { filename, pdf };
  } finally {
    await browser.close();
  }
}

// The npm build runs this script after Astro has finished writing every asset.
if (import.meta.main) {
  const site = new URL(base, deployment.origin || 'http://localhost');
  const { filename, pdf } = await renderResume(site, true);
  await writeFile(resolve(root, 'resume', filename), pdf);
  console.log(`Generated ${base}resume/${filename}`);
}

// During local editing there is no dist artifact yet. Generate on demand
// from the running dev server, using its bound address (never the Host header).
export function resumeDevDownload(server) {
  let pending;
  server.middlewares.use(async (request, response, next) => {
    if (request.url !== base + 'resume/download.pdf') return next();
    const address = server.httpServer?.address();
    if (!address || typeof address === 'string') return next();
    const host = address.family === 'IPv6' ? '[::1]' : '127.0.0.1';
    try {
      const site = new URL(base, `http://${host}:${address.port}`);
      pending ??= renderResume(site, false).finally(() => {
        pending = undefined;
      });
      const { pdf } = await pending;
      response.setHeader('Content-Type', 'application/pdf');
      response.setHeader('Cache-Control', 'no-store');
      response.end(pdf);
    } catch (error) {
      next(error);
    }
  });
}
