/** Render the built résumé in a clean browser context. Fulfill requests from
 * dist under the production origin so PDF links work outside the portfolio
 * without starting a server, calling the live site or reading user preferences.
 */
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve, sep } from 'node:path';
import deployment from '../site.config.mjs';

const root = resolve('dist');
const base = (process.env.PORTFOLIO_TEST_BASE || deployment.base).replace(/\/$/, '') + '/';
const prebuilt = resolve('prebuilt');
const filenamePattern = /^[\p{L}\p{N}_]+_Resume\.pdf$/u;
const checksum = (pdf) => createHash('sha256').update(pdf).digest('hex');

// Keep the snapshot outside public/ so it can never overwrite a fresh build.
// Only an explicit local refresh updates these two repository files.
async function savePrebuilt({ filename, pdf }) {
  const manifest = { filename, sha256: checksum(pdf) };
  await mkdir(prebuilt, { recursive: true });
  await writeFile(resolve(prebuilt, 'resume.pdf'), pdf);
  await writeFile(resolve(prebuilt, 'resume.json'), JSON.stringify(manifest, null, 2) + '\n');
  console.log(
    'Refreshed prebuilt/resume.pdf and prebuilt/resume.json. Include both in your commit.',
  );
}

// Workers Builds lacks Chromium's Linux libraries. Verify the local copy using
// only Node built-ins, before importing Playwright or writing a public file.
async function loadPrebuilt() {
  try {
    const { filename, sha256 } = JSON.parse(
      await readFile(resolve(prebuilt, 'resume.json'), 'utf8'),
    );
    const html = await readFile(resolve(root, 'resume/index.html'), 'utf8');
    if (
      typeof filename !== 'string' ||
      !filenamePattern.test(filename) ||
      !html.includes(`download="${filename}"`)
    ) {
      throw new Error('The saved filename does not match the résumé download.');
    }
    const pdf = await readFile(resolve(prebuilt, 'resume.pdf'));
    if (
      pdf.toString('ascii', 0, 5) !== '%PDF-' ||
      !pdf.subarray(-32).toString('ascii').trimEnd().endsWith('%%EOF') ||
      checksum(pdf) !== sha256
    ) {
      throw new Error('The saved PDF is incomplete or its checksum is incorrect.');
    }
    return { filename, pdf };
  } catch (error) {
    throw new Error(
      'Cloudflare could not verify the résumé. Run npm run resume:refresh locally and commit both files in prebuilt/.',
      { cause: error },
    );
  }
}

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
    if (!filename || !filenamePattern.test(filename)) {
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
  const cloudflare = process.env.WORKERS_CI === '1';
  const refresh = process.argv.includes('--refresh');
  if (refresh && (cloudflare || process.env.PORTFOLIO_TEST_BASE)) {
    throw new Error('Run npm run resume:refresh locally with the production base path.');
  }
  const { filename, pdf } = cloudflare
    ? await loadPrebuilt()
    : await renderResume(new URL(base, deployment.origin || 'http://localhost'), true);
  await writeFile(resolve(root, 'resume', filename), pdf);
  if (refresh) await savePrebuilt({ filename, pdf });
  console.log(`${cloudflare ? 'Copied verified prebuilt' : 'Generated'} ${base}resume/${filename}`);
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
