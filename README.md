# A curious mind, a work in progress

A personal portfolio built with Astro, TypeScript, and Tailwind CSS. It includes a homepage, about page, career and education timeline, project case studies, blog, contact page, and printable résumé. Everything builds to static files for GitHub Pages.

The design includes responsive layouts, light/dark themes, reduced-motion support, keyboard navigation, local fonts, original project illustrations, and project search with technology keywords, and blog search with tag filters. Core content remains available without JavaScript.

## Start locally

Use Node.js 24 (the latest 24.x release) and npm. If you use nvm, run `nvm use`.

```sh
npm ci
npx playwright install chromium --only-shell  # Local PDF generation
npm run dev
```

Open the local URL printed by Astro, normally `http://localhost:4321`.

```sh
npm run check       # TypeScript, Astro, and content schemas
npm test           # Unit and build regression tests
npm run build      # Build the site, social image and default résumé PDF
npm run resume:refresh # Rebuild locally and update the saved Cloudflare PDF
npm run preview    # Preview the production build
npm run check:output # Check every generated local page/asset reference
npm run test:content # Isolated empty-state, publishing, and metadata checks
```

## Where content lives

| Edit                                                                                | Location                                     |
| ----------------------------------------------------------------------------------- | -------------------------------------------- |
| Name, biography, email, links, skills, interests                                    | `src/data/profile.json`                      |
| Résumé section order, headline, summary, print defaults                             | `src/data/resume.json`                       |
| Employment, education, volunteering, research, certifications, awards, publications | `src/data/journey.json`                      |
| Project case studies                                                                | `src/content/projects/*.md`                  |
| Blog articles                                                                       | `src/content/blog/*.md`                      |
| Portrait, résumé PDF, general downloadable assets                                   | `public/`                                    |
| Optimized article and project images                                                | `src/assets/` (create this folder as needed) |
| GitHub Pages origin and base path                                                   | `site.config.mjs`                            |
| Colors, typography, spacing, motion, responsive design                              | `src/styles/global.css`                      |

Edit these files locally or with GitHub’s file editor. Once Pages is configured, committing to `main` automatically rebuilds and deploys the portfolio. There is no database, CMS, API key, or runtime service to manage.

### Personalize the profile

Start with `src/data/profile.json`. Each file in `src/data/` has a `_help` object with editing tips. These notes stay out of the rendered site. Use double quotes for keys and text, separate items with commas, and leave off the final comma. JSON does not support comments.

```json
{
  "email": "you@example.com",
  "location": "Dhaka, Bangladesh",
  "portrait": "/images/portrait.webp",
  "portraitAlt": "Portrait of your name",
  "portraitDemo": false,
  "portraitPosition": "50% 35%",
  "resumePdf": "/resume.pdf",
  "socials": [
    {
      "id": "github",
      "label": "GitHub",
      "icon": "github",
      "showOnResume": true,
      "url": "https://github.com/your-username"
    },
    {
      "id": "linkedin",
      "label": "LinkedIn",
      "icon": "linkedin",
      "showOnResume": true,
      "url": "https://www.linkedin.com/in/your-handle/"
    }
  ]
}
```

Merge those fields into the existing profile; this snippet is not the entire file. Local asset paths start with `/`, and external links use `https://`. Put the portrait at `public/images/portrait.webp` and the PDF at `public/resume.pdf`. Empty email and PDF values hide their controls. Empty portraits use the monogram; empty social URLs become non-clickable placeholders only in sample mode. The Contact page does not pretend to submit a form.

The single-column résumé reuses profile, skills, journey, projects and writing. Configure section order, headings and default selections in `src/data/resume.json`. Only add an approved public number to `profile.json` → `phone`. For AI-assisted updates, follow [RESUME_AGENT.md](RESUME_AGENT.md).

**Download Resume** delivers the default A4 PDF. Local and GitHub Pages builds generate it with Chromium. The development server generates it on demand. Cloudflare serves the saved copy described below. **Customize & Print** lets visitors choose sections, entries and details, with A4 and US Letter previews. Browser choices persist locally. Use matching paper, 100% scale and no browser headers or footers. Keep additional pages when the information needs them. The optional uploaded PDF remains a separate file.

### Remove sample content

1. Set `"sample": false` on real entries and skill groups in JSON. In project and blog Markdown frontmatter, use `sample: false`.
2. Set `"showSamples": false` in `src/data/profile.json`.

That single setting hides all sample projects, articles, skills, and journey entries, including their detail pages. Empty sections have appropriate fallbacks; optional achievement sections disappear. Draft articles and future-dated articles never get published. Samples are excluded from RSS. Search indexing is disabled while sample mode is on or the deployment origin is empty. Configure the origin and turn sample mode off to enable indexing.

The introduction has a broad CSE-graduate starting point. Review all copy before treating it as your public biography.

### Add a role or degree

Add an object to the `entries` array in `src/data/journey.json`. Use a unique ID and keep it stable so saved résumé selections continue to work.

```json
{
  "id": "first-engineering-role",
  "type": "experience",
  "title": "Software Engineer",
  "organization": "Your Employer",
  "start": "2026-01",
  "description": "What you worked on and why it mattered.",
  "highlights": ["A specific, verifiable contribution."],
  "tags": ["TypeScript", "Frontend"],
  "links": [{ "label": "Employer", "url": "https://example.com", "icon": "globe" }],
  "sample": false
}
```

Use date strings in `YYYY` or `YYYY-MM` format. Omit `end` for an ongoing role or add `"end": "2026-08"`. Entries sort newest first. Supported types are `experience`, `education`, `volunteering`, `research`, `certification`, `award`, and `publication`. For credentials and publications, use `start` for the issue date when known. Use `links` for labeled resources or omit it when none are available. The older single `url` field remains compatible. New career entries automatically appear in the timeline and résumé.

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

- Add or remove skill groups in `profile.json`; each has `category`, `items`, and optional `sample`.
- Add `researchInterests` strings to show the research-interest section on About.
- Add journey entries of type `certification`, `award`, or `publication` to reveal their sections automatically.
- Update `description` for the homepage and `bio` for About. The hero uses `name` and `role`; constellation density, motion, and glow settings live in `src/lib/hero-motion.ts`.
- Keep education and employment history in the journey data instead of repeating it in layout components.

## Cloudflare Workers

Use `npm run build` as the Cloudflare build command and `npx wrangler deploy` as the deploy command. The repository's `wrangler.jsonc` serves static files from `dist/`. Workers Builds sets `WORKERS_CI=1`, so the build verifies the saved PDF's name and checksum and copies it into `dist/resume/`. Remove the Playwright installation step from the Cloudflare build command. Keep Chromium installed locally and in GitHub Actions.

After changing résumé content, print defaults, layout or public URLs, run `npm run resume:refresh` locally with the production base path. Review `prebuilt/resume.pdf` and include it and `prebuilt/resume.json` in the same commit as your edits. These files contain the public PDF and its filename and checksum. The checksum detects file damage. It cannot tell whether you have edited the résumé since the last refresh.

To simulate Cloudflare locally, run `WORKERS_CI=1 npm run build` followed by `npm run check:output`. If the saved PDF is missing, damaged or has the wrong filename, run the refresh command again and include both files.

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

You can use an existing Chrome installation through `PLAYWRIGHT_CHROME=/absolute/path/to/chrome`. Tests cover desktop/mobile layouts, navigation, themes, project search and blog filters, reduced motion, no-JavaScript access, print styles, and 404 recovery. Update fixture expectations if you replace the sample content.

To test a repository subpath without changing your real configuration:

```sh
PORTFOLIO_TEST_BASE=/portfolio npm run build
PORTFOLIO_TEST_BASE=/portfolio npm run preview -- --host 127.0.0.1
# In another terminal:
PORTFOLIO_TEST_BASE=/portfolio npm run test:browser
```

The test-only override is not needed for deployment. Your production destination always comes from `site.config.mjs`.

## Assets and attribution

Orbital artwork, project concept illustrations, favicon geometry, and social-card composition were created for this project. About includes a locally stored Unsplash demo portrait, explicitly labeled as a demo. Replace it in `profile.json`; source/license details are in `public/images/ATTRIBUTION.txt`. Social brand paths are from Simple Icons (CC0), with custom LinkedIn geometry.

Fonts are served locally from Fontsource packages: **Manrope**, **Newsreader**, and **IBM Plex Mono**, distributed under the SIL Open Font License 1.1. Their license files are included in the corresponding installed packages. Preserve applicable licenses if redistributing font binaries separately. Record sources and usage rights for any photographs or screenshots you add later.

There is no analytics, comment provider, or contact-form service by default. Those would require a separate integration decision.
