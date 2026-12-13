/** Audit generated HTML/CSS references against dist/. Use after a production build.
 * PORTFOLIO_TEST_BASE permits isolated checks for project-site prefixes.
 */
import { readdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import deployment from '../site.config.mjs';

const root = path.resolve('dist');
const base = (process.env.PORTFOLIO_TEST_BASE || deployment.base).replace(/\/$/, '');
const failures = [];
let checked = 0;
async function walk(directory) {
  const result = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) result.push(...(await walk(file)));
    else result.push(file);
  }
  return result;
}
for (const file of await walk(root)) {
  // Audit emitted text, including metadata and client assets. Grades must be
  // removed from public data, never merely hidden with CSS or collapsed details.
  if (/\.(?:html|css|m?js|json|xml|svg|txt)$/.test(file)) {
    const output = await readFile(file, 'utf8');
    if (
      /\b(?:CGPA|GPA|First Class)\b|A\+\s*(?:\(4\.00\)|in Java)|3\.40\/4\.00|4\.67\/5\.00|4\.56\/5\.00/i.test(
        output,
      )
    )
      failures.push(`${path.relative(root, file)}: academic grades found in public output`);
    if (
      /A personal corner of the internet|A curious mind[.,]|shared curiosity|Made with intention/i.test(
        output,
      )
    )
      failures.push(
        `${path.relative(root, file)}: retired portfolio slogan found in public output`,
      );
  }
  if (!/\.(html|css)$/.test(file)) continue;
  const text = await readFile(file, 'utf8');
  const matches = file.endsWith('.html')
    ? [...text.matchAll(/\b(?:href|src)=["']([^"']+)["']/g)].map((m) => m[1])
    : [...text.matchAll(/url\(\s*["']?([^"')\s]+)["']?\s*\)/g)].map((m) => m[1]);
  for (const reference of matches) {
    if (/^(?:[a-z][a-z0-9+.-]*:|\/\/|#|\?)/i.test(reference)) continue;
    const source = `https://build.invalid${base}/${path.relative(root, file).split(path.sep).join('/')}`;
    const target = new URL(reference.replace(/&amp;/g, '&'), source);
    if (base && target.pathname !== base && !target.pathname.startsWith(base + '/')) {
      failures.push(`${file}: missing base in ${reference}`);
      continue;
    }
    if (base && target.pathname.startsWith(base + base + '/')) {
      failures.push(`${file}: duplicated base in ${reference}`);
      continue;
    }
    let candidate = path.join(root, decodeURIComponent(target.pathname.slice(base.length)));
    try {
      if ((await stat(candidate)).isDirectory()) candidate = path.join(candidate, 'index.html');
      if (!(await stat(candidate)).isFile()) throw new Error('Not a file');
      checked++;
    } catch {
      failures.push(`${path.relative(root, file)}: missing destination ${reference}`);
    }
  }
}
await stat(path.join(root, 'index.html'));
await stat(path.join(root, '404.html'));
if (failures.length) {
  console.error(failures.join('\n'));
  process.exit(1);
}
console.log(
  `Verified ${checked} local page, image, script, stylesheet, and font references under ${base || '/'}.`,
);
