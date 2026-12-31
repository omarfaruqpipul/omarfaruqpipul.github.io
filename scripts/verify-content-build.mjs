/** Build temporary copies to verify empty states, publication rules, and metadata.
 * Source files in the working project are never changed; fixture directories are cleaned up.
 */
import {
  cp,
  mkdir,
  mkdtemp,
  readdir,
  readFile,
  writeFile,
  symlink,
  access,
  rm,
} from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const fixture = await mkdtemp(path.join(tmpdir(), 'portfolio-content-'));
const read = (file) => readFile(path.join(fixture, 'dist', file), 'utf8');
const absent = async (file) => {
  try {
    await access(path.join(fixture, 'dist', file));
  } catch {
    return;
  }
  throw new Error(`${file} should not be published`);
};
const build = () =>
  execFileSync(process.execPath, [path.join(root, 'node_modules/astro/bin/astro.mjs'), 'build'], {
    cwd: fixture,
    env: { ...process.env, PORTFOLIO_TEST_BASE: '' },
    stdio: 'pipe',
  });
try {
  for (const name of [
    'src',
    'public',
    'astro.config.mjs',
    'scripts/generate-resume.mjs',
    'site.config.mjs',
    'tsconfig.json',
    'package.json',
  ])
    await cp(path.join(root, name), path.join(fixture, name), { recursive: true });
  // Share installed packages, but give this build its own Astro and Vite caches.
  // Sharing the whole directory can bring real posts and projects into empty fixtures.
  const modules = path.join(root, 'node_modules');
  const fixtureModules = path.join(fixture, 'node_modules');
  await mkdir(fixtureModules);
  for (const name of await readdir(modules)) {
    if (!name.startsWith('.'))
      await symlink(path.join(modules, name), path.join(fixtureModules, name), 'dir');
  }
  const profile = JSON.parse(await readFile(path.join(fixture, 'src/data/profile.json'), 'utf8'));
  profile.showSamples = false;
  await writeFile(path.join(fixture, 'src/data/profile.json'), JSON.stringify(profile));
  // Empty-state fixtures must remain empty when real content is added to the site.
  // Change only this temporary copy, preserving all production data and posts.
  await rm(path.join(fixture, 'src/content/projects'), { recursive: true });
  await rm(path.join(fixture, 'src/content/blog'), { recursive: true });
  await cp(
    path.join(root, 'src/content/projects/fieldnotes.md'),
    path.join(fixture, 'src/content/projects/fieldnotes.md'),
    { recursive: true },
  );
  await cp(
    path.join(root, 'src/content/blog/learning-by-building.md'),
    path.join(fixture, 'src/content/blog/learning-by-building.md'),
    { recursive: true },
  );
  const emptyJourney = JSON.parse(
    await readFile(path.join(fixture, 'src/data/journey.json'), 'utf8'),
  );
  emptyJourney.entries = [];
  await writeFile(path.join(fixture, 'src/data/journey.json'), JSON.stringify(emptyJourney));
  build();
  assert.match(await read('projects/index.html'), /No projects published yet/);
  assert.match(await read('blog/index.html'), /No articles published yet/);
  assert.doesNotMatch(
    await read('journey/index.html'),
    /Example Studio|Certifications|Awards &amp; recognition/,
  );
  assert.doesNotMatch(await read('index.html'), /id="writing-heading"/);
  await absent('projects/fieldnotes/index.html');
  await absent('blog/learning-by-building/index.html');

  profile.name = 'Content Fixture';
  profile.email = 'fixture@example.com';
  profile.phone = '+1 (202) 555-0100';
  profile.researchInterests = ['Accessible computing'];
  profile.socials.find((social) => social.id === 'github').url = 'https://github.com/example';
  await writeFile(path.join(fixture, 'src/data/profile.json'), JSON.stringify(profile));
  const role = {
    id: 'verified-role',
    type: 'experience',
    title: 'Fixture Engineer',
    organization: 'Fixture Organization',
    start: '2026-01',
    description: 'A verified fixture.',
    highlights: [],
    tags: [],
    sample: false,
    location: 'Fixture city',
    employmentType: 'Full time',
    links: [
      { label: 'Institution', url: 'https://example.com/institution', icon: 'globe' },
      { label: 'Local resource', url: '/favicon.svg', icon: 'file' },
    ],
    resume: { summary: 'Concise résumé-only wording.', highlights: ['Résumé-only highlight.'] },
  };
  const journey = JSON.parse(await readFile(path.join(fixture, 'src/data/journey.json'), 'utf8'));
  journey.entries = [
    role,
    {
      id: 'paper-fixture',
      type: 'publication',
      title: 'A fixture publication',
      organization: 'Research organization',
      start: '2026-02',
      description: 'Short paper summary.',
      authors: ['Legacy Author', { name: 'Linked Author', url: 'https://example.com/author' }],
      abstract: 'Long website-only abstract.',
      citation: 'A website-only citation.',
      venue: 'Fixture venue',
      links: [{ label: 'Read paper', url: '/favicon.svg', icon: 'publication', primary: true }],
      details: [{ label: 'Research area', value: 'Accessible computing', url: '/about/' }],
    },
    {
      id: 'certificate-fixture',
      type: 'certification',
      title: 'Fixture certificate',
      organization: 'Credential issuer',
      start: '2025-01',
      expires: '2028-01',
      credentialId: 'TEST-123',
      description: 'Credential description.',
    },
  ];
  journey.page.title = 'My customized journey';
  journey.sections.find((section) => section.id === 'publications').description =
    'Custom research introduction.';
  journey.sections.find((section) => section.id === 'publications').links = [
    { label: 'My research profile', url: 'https://example.com/research', icon: 'research' },
  ];
  await writeFile(path.join(fixture, 'src/data/journey.json'), JSON.stringify(journey));
  const resume = JSON.parse(await readFile(path.join(fixture, 'src/data/resume.json'), 'utf8'));
  // Array order determines the reading order on screen and in print.
  const summary = resume.sections.find((section) => section.id === 'summary');
  summary.label = 'Career snapshot';
  resume.sections.sort((a, b) => Number(b.id === 'experience') - Number(a.id === 'experience'));
  resume.sections.push({
    id: 'extra',
    label: 'Languages spoken',
    source: 'custom',
    icon: 'globe',
    entries: [{ id: 'spoken', title: 'Languages', summary: 'Bengali and English' }],
  });
  await writeFile(path.join(fixture, 'src/data/resume.json'), JSON.stringify(resume));
  await writeFile(
    path.join(fixture, 'site.config.mjs'),
    "export default { origin: 'https://example.com', base: '/portfolio' };\n",
  );
  const frontmatter = (extra = '') =>
    `---\ntitle: Visible fixture\ndescription: An integration check\ndate: 2020-01-01\nsample: false\n${extra}---\n\n## A section\n\n[About](/about/)\n`;
  await writeFile(
    path.join(fixture, 'src/content/blog/visible-fixture.md'),
    frontmatter(
      'links:\n  - label: Dataset\n    url: https://example.com/data\n    icon: research\n',
    ),
  );
  await writeFile(
    path.join(fixture, 'src/content/blog/draft-fixture.md'),
    frontmatter('draft: true\n'),
  );
  await writeFile(
    path.join(fixture, 'src/content/blog/future-fixture.md'),
    frontmatter().replace('2020-01-01', '2999-01-01'),
  );
  await writeFile(
    path.join(fixture, 'src/content/projects/rich-fixture.md'),
    `---
title: Rich project fixture
description: Structured project metadata
year: '2026'
category: Research software
role: Developer
status: Active
team: Two contributors
contributions: [A documented contribution]
outcomes: [A verified outcome]
details:
  - label: Documentation
    value: Project guide
    url: /about/
demo: https://example.com/demo
repository: https://example.com/code
links:
  - label: Dataset
    url: /favicon.svg
    primary: true
---

## Project context

Fixture body.
`,
  );
  build();
  assert.match(await read('index.html'), /id="writing-heading"/);
  for (const page of ['index.html', 'journey/index.html', 'resume/index.html'])
    assert.match(await read(page), /Fixture Engineer/);
  assert.match(await read('contact/index.html'), /mailto:fixture@example.com/);
  assert.match(await read('about/index.html'), /Accessible computing/);
  assert.match(await read('journey/index.html'), /My customized journey/);
  assert.match(await read('journey/index.html'), /Fixture city/);
  assert.match(await read('journey/index.html'), /href="\/portfolio\/favicon.svg"/);
  const journeyPage = await read('journey/index.html');
  assert.match(journeyPage, /Legacy Author/);
  assert.match(journeyPage, /href="https:\/\/example.com\/author"/);
  assert.match(journeyPage, /Custom research introduction/);
  assert.match(journeyPage, /My research profile/);
  assert.match(journeyPage, /Long website-only abstract/);
  assert.match(journeyPage, /TEST-123/);
  assert.match(journeyPage, /Jan 2028/);
  assert.match(journeyPage, /resource-primary/);
  assert.match(journeyPage, /href="\/portfolio\/about\/"/);
  assert.doesNotMatch(await read('journey/index.html'), /Concise résumé-only wording/);
  assert.match(await read('blog/index.html'), /class="filter-tags"/);
  assert.doesNotMatch(await read('projects/index.html'), /class="filter-tags"/);
  const resumePage = await read('resume/index.html');
  assert.match(resumePage, /href="tel:\+12025550100"/);
  assert.match(resumePage, /Fixture Organization · Full time · Fixture city/);
  assert.match(resumePage, /Concise résumé-only wording/);
  assert.match(resumePage, /Résumé-only highlight/);
  assert.match(resumePage, /Bengali and English/);
  assert.match(resumePage, /Authors: Legacy Author, Linked Author/);
  assert.doesNotMatch(
    resumePage,
    /Long website-only abstract|A website-only citation|\[object Object\]/,
  );
  for (const projectPage of ['projects/index.html', 'projects/rich-fixture/index.html']) {
    const output = await read(projectPage);
    assert.match(output, /A documented contribution/);
    assert.match(output, /Two contributors/);
    assert.match(output, /A verified outcome/);
    assert.match(output, /href="https:\/\/example.com\/demo"/);
    assert.match(output, /href="https:\/\/example.com\/code"/);
    assert.match(output, /href="\/portfolio\/favicon.svg"/);
  }
  assert.ok(resumePage.indexOf('Fixture Engineer') < resumePage.indexOf('Career snapshot'));
  assert.match(await read('about/index.html'), /href="https:\/\/github.com\/example"/);
  assert.doesNotMatch(await read('about/index.html'), /class="social-profile social-placeholder"/);
  assert.match(await read('blog/visible-fixture/index.html'), /href="https:\/\/example.com\/data"/);
  assert.match(await read('blog/visible-fixture/index.html'), /href="\/portfolio\/about\/"/);
  assert.match(
    await read('blog/visible-fixture/index.html'),
    /https:\/\/example.com\/portfolio\/blog\/visible-fixture\//,
  );
  assert.doesNotMatch(await read('blog/visible-fixture/index.html'), /noindex/);
  assert.match(await read('rss.xml'), /https:\/\/example.com\/portfolio\/blog\/visible-fixture\//);
  assert.match(
    await read('sitemap.xml'),
    /https:\/\/example.com\/portfolio\/blog\/visible-fixture\//,
  );
  for (const name of ['draft-fixture', 'future-fixture', 'learning-by-building']) {
    await absent(`blog/${name}/index.html`);
    for (const index of ['blog/index.html', 'rss.xml', 'sitemap.xml'])
      assert.ok(!(await read(index)).includes(name));
  }
  // Validate failure messages against a real bad edit, rather than only schemas.
  journey.entries[0].links[0].url = 'javascript:alert(1)';
  await writeFile(path.join(fixture, 'src/data/journey.json'), JSON.stringify(journey));
  let invalidError;
  try {
    build();
  } catch (error) {
    invalidError = String(error.stderr || '') + String(error.stdout || '');
  }
  assert.ok(invalidError?.includes('src/data/journey.json'));
  assert.ok(invalidError?.includes('http(s) URL'));
  console.log(
    'Verified empty states, centralized career updates, real content, optional fields, draft/future/sample exclusion, Markdown base paths, canonical URLs, RSS, and sitemap in isolated builds.',
  );
} catch (error) {
  if (error.stdout) console.error(error.stdout.toString());
  if (error.stderr) console.error(error.stderr.toString());
  throw error;
} finally {
  await rm(fixture, { recursive: true, force: true });
}
