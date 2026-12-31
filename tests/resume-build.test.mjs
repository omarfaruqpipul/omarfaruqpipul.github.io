/** Exercise the actual post-build command in isolation. An unavailable browser
 * ensures the Workers path never depends on a local Playwright installation.
 */
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const generator = fileURLToPath(new URL('../scripts/generate-resume.mjs', import.meta.url));
const manifest = JSON.parse(await readFile(new URL('../prebuilt/resume.json', import.meta.url)));
const pdf = await readFile(new URL('../prebuilt/resume.pdf', import.meta.url));

async function fixture(t, { filename = manifest.filename, bytes = pdf } = {}) {
  const cwd = await mkdtemp(join(tmpdir(), 'workers-resume-'));
  t.after(() => rm(cwd, { recursive: true, force: true }));
  const output = join(cwd, 'dist/resume');
  await mkdir(output, { recursive: true });
  await writeFile(
    join(output, 'index.html'),
    `<a download="${filename}" data-resume-download></a>`,
  );
  await mkdir(join(cwd, 'prebuilt'));
  await writeFile(join(cwd, 'prebuilt/resume.json'), JSON.stringify(manifest));
  if (bytes) await writeFile(join(cwd, 'prebuilt/resume.pdf'), bytes);
  const result = spawnSync(process.execPath, [generator], {
    cwd,
    encoding: 'utf8',
    env: { ...process.env, WORKERS_CI: '1', PLAYWRIGHT_CHROME: join(cwd, 'no-browser') },
  });
  return { result, download: join(output, manifest.filename) };
}

test('Workers builds publish the verified PDF without launching Chromium', async (t) => {
  const { result, download } = await fixture(t);
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(await readFile(download), pdf);
});

// Change an interior byte to prove that header and trailer checks alone are insufficient.
const corrupt = Buffer.from(pdf);
corrupt[Math.floor(corrupt.length / 2)] ^= 1;
for (const [reason, options] of [
  ['missing PDF', { bytes: null }],
  ['damaged PDF', { bytes: corrupt }],
  ['different download filename', { filename: 'Changed_Resume.pdf' }],
]) {
  test(`Workers builds explain how to fix a ${reason}`, async (t) => {
    const { result, download } = await fixture(t, options);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /npm run resume:refresh/);
    await assert.rejects(readFile(download), { code: 'ENOENT' });
  });
}
