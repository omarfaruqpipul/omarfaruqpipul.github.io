/** Build a local 1200×630 social image from profile.yaml. Adjust the SVG below to
 * change its composition. It runs before astro build; output is generated, not hand-edited.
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
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
<defs><radialGradient id="sphere" cx="30%" cy="25%"><stop stop-color="#eff5ff"/><stop offset=".6" stop-color="#789ff2"/><stop offset="1" stop-color="#245bd7"/></radialGradient></defs>
<rect width="1200" height="630" fill="#f8fafc"/><path d="M70 90H1130M70 540H1130" stroke="#dce3ec"/>
<text x="70" y="62" font-family="sans-serif" font-weight="600" font-size="25" fill="#17243b">${xml(profile.name.slice(0, 45))}</text>
<text x="70" y="160" font-family="monospace" font-size="15" letter-spacing="3" fill="#657187">A PERSONAL CORNER OF THE INTERNET</text>
<text x="67" y="270" font-family="sans-serif" font-weight="600" font-size="70" letter-spacing="-3" fill="#17243b">A curious mind.</text>
<text x="67" y="358" font-family="serif" font-style="italic" font-size="77" letter-spacing="-2" fill="#245bd7">A work in progress.</text>
<text x="70" y="445" font-family="sans-serif" font-size="22" fill="#5f6b7c">Projects, experiences, and notes along the way.</text>
<g stroke="#a2bbed" fill="none"><circle cx="940" cy="305" r="156"/><ellipse cx="940" cy="305" rx="177" ry="65" transform="rotate(45 940 305)"/><ellipse cx="940" cy="305" rx="177" ry="65" transform="rotate(-45 940 305)"/><ellipse cx="940" cy="305" rx="65" ry="177"/></g>
<circle cx="940" cy="305" r="58" fill="url(#sphere)"/><circle cx="940" cy="128" r="5" fill="#245bd7"/>
<text x="70" y="582" font-family="monospace" font-size="15" fill="#657187">LEARN / BUILD / SHARE / REPEAT</text>
<text x="1110" y="585" font-family="sans-serif" font-size="30" fill="#245bd7">+</text></svg>`;
await mkdir(new URL('../public/', import.meta.url), { recursive: true });
await sharp(Buffer.from(svg))
  .png()
  .toFile(new URL('../public/social-card.png', import.meta.url).pathname);
console.log('Generated social preview from profile data.');
