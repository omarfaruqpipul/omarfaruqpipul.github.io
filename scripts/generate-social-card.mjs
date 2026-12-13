/** Generated from the same public identity as the website. No academic grades or
 * slogans are embedded in this asset. Change SVG layout here, identity in YAML.
 */
import { readFile, mkdir } from 'node:fs/promises';
import sharp from 'sharp';
import { parse } from 'yaml';
const profile = parse(await readFile(new URL('../src/data/profile.yaml', import.meta.url), 'utf8'));
const xml = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[char],
  );
// Adapt long public names to the reserved width without clipping exported cards.
const nameSize = Math.min(64, 1030 / Math.max(profile.name.length * 0.58, 1));
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
<rect width="1200" height="630" fill="#f8fafc"/>
<rect x="70" y="76" width="56" height="56" rx="12" fill="#eaf0ff"/>
<text x="98" y="111" text-anchor="middle" font-family="sans-serif" font-size="23" font-weight="600" fill="#245bd7">${xml(profile.monogram)}</text>
<text x="70" y="254" font-family="sans-serif" font-weight="600" font-size="${nameSize}" letter-spacing="-2" fill="#17243b">${xml(profile.name)}</text>
<text x="70" y="315" font-family="sans-serif" font-size="28" fill="#245bd7">${xml(profile.role)}</text>
<path d="M70 374H1130" stroke="#dce3ec"/>
<g fill="#fff" stroke="#dce3ec"><rect x="70" y="425" width="260" height="110" rx="12"/><rect x="470" y="425" width="260" height="110" rx="12"/><rect x="870" y="425" width="260" height="110" rx="12"/></g>
<path d="M330 480H470M730 480H870" stroke="#245bd7" stroke-width="2"/>
<g font-family="sans-serif" font-size="25" text-anchor="middle" fill="#17243b"><text x="200" y="473">Browser</text><text x="600" y="473">API</text><text x="1000" y="473">Database</text></g>
<g font-family="monospace" font-size="17" text-anchor="middle" fill="#5f6b7c"><text x="200" y="507">React</text><text x="600" y="507">Node.js / Express</text><text x="1000" y="507">MongoDB</text></g></svg>`;
await mkdir(new URL('../public/', import.meta.url), { recursive: true });
await sharp(Buffer.from(svg))
  .png()
  .toFile(new URL('../public/social-card.png', import.meta.url).pathname);
console.log('Generated social preview from public profile data.');
