# A curious mind, a work in progress

A personal portfolio built with Astro, TypeScript, and Tailwind CSS. It includes a homepage, about page, career and education timeline, project case studies, blog, contact page, and printable résumé. Everything builds to static files for GitHub Pages.

The design includes responsive layouts, light/dark themes, reduced-motion support, keyboard navigation, local fonts, original project illustrations, and client-side search and tag filters. Core content remains available without JavaScript.

## Start locally

Use Node.js 24 (the latest 24.x release) and npm. If you use nvm, run `nvm use`.

```sh
npm ci
npm run dev
```

Open the local URL printed by Astro, normally `http://localhost:4321`.

```sh
npm run check       # TypeScript, Astro, and content schemas
npm test           # URL behavior tests
npm run build      # Generate social image and build static output to dist/
npm run preview    # Preview the production build
npm run check:output # Check every generated local page/asset reference
npm run test:content # Isolated empty-state, publishing, and metadata checks
```

## Where content lives

| Edit                                                                                | Location                                     |
| ----------------------------------------------------------------------------------- | -------------------------------------------- |
| Name, biography, email, links, skills, interests, current focus                     | `src/data/profile.yaml`                      |
| Résumé section order, headline, summary, print defaults                             | `src/data/resume.yaml`                       |
| Employment, education, volunteering, research, certifications, awards, publications | `src/data/journey.yaml`                      |
| Project case studies                                                                | `src/content/projects/*.md`                  |
| Blog articles                                                                       | `src/content/blog/*.md`                      |
| Portrait, résumé PDF, general downloadable assets                                   | `public/`                                    |
| Optimized article and project images                                                | `src/assets/` (create this folder as needed) |
| GitHub Pages origin and base path                                                   | `site.config.mjs`                            |
| Colors, typography, spacing, motion, responsive design                              | `src/styles/global.css`                      |

Edit these files locally or with GitHub’s file editor. Once Pages is configured, committing to `main` automatically rebuilds and deploys the portfolio. There is no database, CMS, API key, or runtime service to manage.

### Personalize the profile

Start with `src/data/profile.yaml`. Update your name, initials, biography, interests, and current focus. Use the comments beside each field for editing instructions. YAML uses spaces for indentation and supports comments.

```yaml
email: you@example.com
location: Dhaka, Bangladesh
portrait: /images/portrait.webp
portraitAlt: Portrait of your name
portraitDemo: false
portraitPosition: 50% 35%
resumePdf: /resume.pdf
socials:
  - id: github
    label: GitHub
    icon: github
    showOnResume: true
    url: https://github.com/your-username
  - id: linkedin
    label: LinkedIn
    icon: linkedin
    showOnResume: true
    url: https://www.linkedin.com/in/your-handle/
```

Merge those fields into the existing profile; this snippet is not the entire file. Local asset paths start with `/`, and external links use `https://`. Put the portrait at `public/images/portrait.webp` and the PDF at `public/resume.pdf`. Empty email and PDF values hide their controls. Empty portraits use the monogram; empty social URLs become non-clickable placeholders only in sample mode. The Contact page does not pretend to submit a form.

The résumé reads the same profile, skills, career entries, projects, and writing as the rest of the site. Customize headings, section order, short summaries, and default selections in `src/data/resume.yaml`. **Print / Save PDF** opens a section-and-entry selector with an A4 preview. It preserves selected content, allows one or two pages, and asks you to trim anything larger. Browser print settings should use A4, 100% scale, and no browser headers/footers. The optional uploaded PDF is a separate file that you maintain yourself.

### Remove sample content

The initial portfolio deliberately uses **clearly labeled examples** instead of invented personal credentials. To replace them:

1. Add your real content and set `sample: false` on each real entry (or omit it on new entries).
2. Set `showSamples` to `false` in `src/data/profile.yaml`.
3. Replace the sample skill groups or mark your verified groups `sample: false`.

That single setting hides all sample projects, articles, skills, and journey entries, including their detail pages. Empty sections have appropriate fallbacks; optional achievement sections disappear. Draft articles and future-dated articles never get published. Samples are excluded from RSS. Search indexing is disabled while sample mode is on or the deployment origin is empty. Configure the origin and turn sample mode off to enable indexing.

The introduction has a broad CSE-graduate starting point. Review all copy before treating it as your public biography.

### Add a role or degree

Add an entry under `entries:` in `src/data/journey.yaml`:

```yaml
id: first-engineering-role
type: experience
title: Software Engineer
organization: Your Employer
start: 2026-01
description: What you worked on and why it mattered.
highlights:
  - A specific, verifiable contribution.
tags:
  - TypeScript
  - Frontend
sample: false
```

Use `YYYY-MM` dates. Omit `end` for an ongoing role or add `end: '2026-08'`. Entries sort newest-first. Types are `experience`, `education`, `volunteering`, `research`, `certification`, `award`, and `publication`. Use `links: [{ label: DOI, url: https://your-real-url, icon: publication }]` for one or more labeled resources. The older single `url` field remains compatible. Use `start` as its issue/publication month. New career entries automatically appear in the timeline and résumé; the homepage displays the two newest employment/education milestones.

### Add a project

Create `src/content/projects/my-project.md`:

```md
---
title: My project
description: A concise explanation of what it does and who it helps.
category: Web application
year: '2026'
tags: [Astro, TypeScript]
featured: true
sample: false
draft: false
order: 1
visual: notes
role: Design and development
status: Released
repository: https://github.com/your-username/my-project
demo: https://example.com
---

## The problem

Explain the situation and the people you wanted to help.

## My contribution

Describe your own work, choices, and tradeoffs.

## Outcomes and lessons

Share verified results and what you would improve next.
```

Remove `demo` or `repository` if they do not exist; never use dummy links in published content. Lower `order` appears first. The homepage shows the first two featured projects. The filename becomes the stable URL, so avoid renaming published files without planning redirects.

Without a screenshot, `visual` selects an original illustration: `notes`, `orbit`, or `signal`. For a real screenshot, use `cover` instead:

```yaml
cover: ../../assets/my-project.webp
coverAlt: A useful description of what the project screenshot shows
```

The path is relative to the Markdown file. Astro validates and optimizes these images. Illustrations and screenshots are presentation assets; the illustrated applications are not interactive demos.

### Write an article

Create `src/content/blog/my-first-post.md`:

```md
---
title: 'My first post: what I learned'
description: A short summary for the blog index and social previews.
date: 2026-12-08
tags: [Learning, Engineering]
sample: false
draft: false
---

Write your introduction here.

## A useful section heading

Your article continues here.
```

Quote YAML strings containing a colon. Use `##` headings for the automatic table of contents. Reading time is calculated from the body. Optional fields include `updated`, `cover`, and `coverAlt`. Code fences receive syntax highlighting. Related articles prioritize shared tags, then recent writing.

`draft: true` or a future `date` excludes an article from all production routes, lists, feeds, and search. A future-dated article becomes visible on the first build after its publication date; GitHub Pages does not schedule that build automatically. Manually run the workflow when needed.

Use site-root paths for internal Markdown links: `[About me](/about/)`. The build adds your repository prefix automatically. Use Markdown image syntax rather than raw HTML images when you want Astro image processing and base-path handling. For raw HTML in Markdown, you must provide the correct deployment path yourself.

### Update optional sections

- Add or remove skill groups in `profile.yaml`; each has `category`, `items`, and optional `sample`.
- Add `researchInterests` strings to show the research-interest section on About.
- Add journey entries of type `certification`, `award`, or `publication` to reveal their sections automatically.
- Update `description` for the homepage and `bio` for About. The hero uses `name` and `role`; constellation density, motion, and glow settings live in `src/lib/hero-motion.ts`.
- Keep education and employment history in the journey data instead of repeating it in layout components.

## GitHub Pages

The destination is configured in `site.config.mjs` for [omarfaruqpipul/omarfaruqpipul.github.io](https://github.com/omarfaruqpipul/omarfaruqpipul.github.io), served at `https://omarfaruqpipul.github.io/` with base path `/`. The deployment workflow is `.github/workflows/deploy-pages.yml`. If you move the site to another repository, update the deployment values as shown below.

For `https://github.com/your-username/portfolio`:

```js
export default {
  origin: 'https://your-username.github.io',
  base: '/portfolio',
};
```

For the owner-site repository `your-username.github.io`:

```js
export default {
  origin: 'https://your-username.github.io',
  base: '/',
};
```

For a custom domain, use its HTTPS origin and `/` base, configure DNS and Pages separately, and add the domain to `public/CNAME` when appropriate. Do not include a trailing slash in `origin`.

1. Set the real deployment values and run `npm run check:deployment`.
2. Run `npm run check`, `npm test`, and `npm run build`.
3. Commit and push the project to your repository’s `main` branch.
4. In GitHub, open **Settings → Pages → Build and deployment → Source → GitHub Actions**.
5. Run the **Deploy portfolio to GitHub Pages** workflow, or push another change.

The workflow installs from `package-lock.json`, validates, builds `dist/`, uploads the `github-pages` artifact, and deploys in a separate job. Change its branch trigger if your deployment branch is not `main`. The workflow deliberately fails with an actionable message while the origin is empty.

The site uses native static pages, including `404.html`; no SPA fallback or server is needed. Navigation, fonts, images, article links, metadata, and error recovery support repository subpaths. RSS and sitemap URLs become meaningful after the origin is configured. A 1200 × 630 PNG social preview is generated from your profile during every build. Run `npm run build` once if you want that generated image available during development.

**No repository has been created, and nothing is committed, pushed, or published by this project setup.**

## Browser checks

The browser tests expect the sample dataset and a running production preview. On a fresh machine:

```sh
npx playwright install chromium
npm run build
npm run preview -- --host 127.0.0.1
# In another terminal:
npm run test:browser
```

You can use an existing Chrome installation through `PLAYWRIGHT_CHROME=/absolute/path/to/chrome`. Tests cover desktop/mobile layouts, navigation, themes, project and blog filters, reduced motion, no-JavaScript access, print styles, and 404 recovery. Update fixture expectations if you replace the sample content.

To test a repository subpath without changing your real configuration:

```sh
PORTFOLIO_TEST_BASE=/portfolio npm run build
PORTFOLIO_TEST_BASE=/portfolio npm run preview -- --host 127.0.0.1
# In another terminal:
PORTFOLIO_TEST_BASE=/portfolio npm run test:browser
```

The test-only override is not needed for deployment. Your production destination always comes from `site.config.mjs`.

## Assets and attribution

Orbital artwork, project concept illustrations, favicon geometry, and social-card composition were created for this project. About includes a locally stored Unsplash demo portrait, explicitly labeled as a demo. Replace it in `profile.yaml`; source/license details are in `public/images/ATTRIBUTION.txt`. Social brand paths are from Simple Icons (CC0), with custom LinkedIn geometry.

Fonts are served locally from Fontsource packages: **Manrope**, **Newsreader**, and **IBM Plex Mono**, distributed under the SIL Open Font License 1.1. Their license files are included in the corresponding installed packages. Preserve applicable licenses if redistributing font binaries separately. Record sources and usage rights for any photographs or screenshots you add later.

There is no analytics, comment provider, or contact-form service by default. Those would require a separate integration decision.
