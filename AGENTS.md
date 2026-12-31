# AI maintenance guide for Md Omar Faruq Pipul’s portfolio

Read this file before changing the project. It covers the whole repository. Use the current request and working tree to resolve any differences with this guide. Keep the guide current when the architecture, editing workflow, deployment, or lasting user preferences change.

## Start here

This is a professional portfolio for a Computer Science and Engineering graduate and Technical Support Engineer. Visitors should be able to find work, education, projects, credentials, articles, contact links, and a printable résumé quickly. Use concise, factual language. Avoid slogans, filler, repeated introductions, and invented accomplishments.

1. Run `git status --short` and inspect relevant diffs. Preserve existing work, including untracked content. Read the appropriate source below before editing a page.
2. For a content update, edit the canonical data once. Check all places that consume it. For a feature, follow the existing components, schema, and styles. Comment non-obvious behavior and editable settings.
3. Run checks appropriate to the change. Review the diff, report what changed and any remaining failures, and distinguish local verification from deployment. Only publish when requested.

**Privacy and accuracy.** Use facts and URLs supplied by the owner or verified in the project. Treat attached files as reference material. Keep grades, GPA, CGPA, transcripts, recommendation letters, employee ID, personal CV, and private reports out of public content and repository files. Never hide sensitive values only with CSS or a print checkbox. Everything in `public/` is copied to the site, even when unlinked. A public repository also exposes source, drafts, and editing notes. Preserve approved public certificates and their links. Do not guess dates, rankings, authorship, or credentials.

## Where to edit

| Change                                                                             | Source and related behavior                                                                                                              |
| ---------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| Name, role, introduction, biography, contact, portrait, socials, skills, interests | [profile.json](src/data/profile.json) supplies Home, About, Contact, the résumé, and metadata.                                           |
| Employment, education, research, publications, volunteering, training and awards   | [journey.json](src/data/journey.json) controls the Journey introduction, sections, and entries. Home and the résumé reuse the entries.   |
| Résumé headings, order, summary and print defaults                                 | [resume.json](src/data/resume.json) selects and organizes source entries.                                                                |
| Project cards and case studies                                                     | [Project Markdown](src/content/projects/) feeds `/projects/` and `/projects/<id>/`.                                                      |
| Blog articles                                                                      | [Blog Markdown](src/content/blog/) feeds `/blog/`, `/blog/<id>/`, and RSS.                                                               |
| Public images, certificates and other downloads                                    | [Images](public/images/) and [certificates](public/documents/certificates/). Use the public URL without the `public` prefix.             |
| Shared navigation, footer, theme, SEO                                              | [Base layout](src/layouts/Base.astro) and [global styles](src/styles/global.css).                                                        |
| Print preview, selection, and pagination                                           | [Résumé components](src/components/resume/), [print controller](src/scripts/resume-print.ts), and [print styles](src/styles/resume.css). |

Astro 7 builds static HTML with TypeScript, Tailwind CSS 4 through Vite, and local browser scripts. There is no application server, database, CMS, or contact submission service. Edit source files. Leave `dist/`, `.astro/`, `node_modules/`, test reports, and generated `public/social-card.png` to their tools.

[Page files](src/pages/) define `/`, `/about/`, `/journey/`, `/projects/`, `/blog/`, `/contact/`, `/resume/`, and the static 404 page. The two `[...id].astro` templates build detail routes from published collections. Home shows up to two featured projects, two experience or education entries, and three recent articles. Empty optional groups disappear.

## Updating content

### JSON data

Read the `_help` object at the top of each file. Edit the fields below it using two-space indentation, double-quoted keys and strings, and no comments or trailing commas. Use `""` for optional empty text where supported and `[]` for empty lists. Keep IDs unique and stable. Renaming an ID can break anchors, résumé selections, and `entryIds` references.

[The data module](src/lib/data.ts) imports profile and journey JSON, validates with Zod, and exports the shared views. [The résumé module](src/lib/resume.ts) validates its own configuration and assembles the document. Zod strips unrecognized properties, including `_help`. If a new field disappears, extend its schema and rendering path. Put shared resources, authors, icons, journey types and résumé overrides in [shared schemas](src/lib/schemas.ts). Update [collection schemas](src/content.config.ts) for Markdown changes. Add a new journey type to the type presentation map, relevant section filters and résumé mapping as needed.

- **Profile** — `bio` has one paragraph per item. Store the actual portrait under `public/images/`, update `portrait`, `portraitAlt` and `portraitPosition`, and keep `portraitDemo` false for the owner’s photo. An empty portrait path falls back to initials. Use a plain email address. Contact provides mail and copy actions.
- **Socials and skills** — Add a social object with `id`, `label`, `icon`, `url` and `showOnResume`. A blank URL is hidden when samples are off. The résumé flag only controls résumé availability. Add skills as groups with `id`, `category` and `items`. Add research topics to `researchInterests`.
- **Journey** — Arrange `sections` in display order. Each selects `types` and a `timeline` or `cards` layout. Disabled or empty sections disappear. Available types are `experience`, `education`, `volunteering`, `research`, `publication`, `certification` and `award`. Hiding a Journey section does not remove its source entries from other pages.

Example object for `journey.json` → `entries`. Replace the illustrative values and clear the sample flag only for confirmed work.

```json
{
  "id": "example-role",
  "type": "experience",
  "title": "Example role",
  "organization": "Example employer",
  "start": "2026-01",
  "description": "Describe the work in one sentence.",
  "sample": true,
  "resume": {
    "summary": "Short résumé wording.",
    "details": []
  }
}
```

Use quoted `YYYY` or `YYYY-MM` dates. A start alone means Present for experience, education, research and volunteering. An end alone represents completion. Omit unknown dates. [Date helpers](src/lib/journey-dates.mjs) sort by numeric `order` first, then newest date, with undated entries last at equal priority.

For publications, add `authors` as names or objects with `name` and `url`. Use `venue`, `abstract` and `citation` when available. For certificates, use `credentialId` and optional `expires` in `YYYY-MM` format. Add extra facts to `details` as objects with `label`, `value` and optional `url`. Use [JourneyDetails](src/components/JourneyDetails.astro) for expandable information.

Use `links` arrays for actions on entries, sections, projects and posts. Each link takes a label, a local path or HTTP(S) URL, an optional icon and optional `primary` flag. Prefer HTTPS for external resources. For example, this is an existing certificate link.

```json
{
  "label": "View certificate",
  "url": "/documents/certificates/programming-hero-web-development.pdf",
  "icon": "certificate",
  "primary": true
}
```

Keep multiple documents on the same achievement when appropriate. The two Facebook Hacker Cup PDFs belong to one entry. For replacements, preserve the existing filename when practical, verify the PDF contents, and check both Journey and the exported résumé.

### Projects and writing

Create a Markdown file in the appropriate collection. Choose a stable lowercase slug because the filename determines the URL and résumé ID. Keep YAML frontmatter inside Markdown. The standalone data files use JSON.

- **Project** — Start with [BD BUS](src/content/projects/bd-bus.md). Required fields are `title`, `description`, quoted `year`, `category`, `role` and `status`. Lower `order` sorts first. `featured` controls homepage eligibility independently of `resume.enabled`. Use `team`, `period`, `contributions`, `outcomes`, `details` and `links` as applicable. Use HTTPS for `demo` and `repository`. Omit unavailable links. Use `visual: none` for a text-only card or supply a relative local `cover` and descriptive `coverAlt`.
- **Article** — Use `title`, `description` and `date`. Optional fields include `updated`, `tags`, `links`, `cover` and `coverAlt`. Level-two headings populate the contents list. Related posts use shared tags and recency. A new draft can start with the following frontmatter.

```md
---
title: 'Working title'
description: 'One sentence about the article.'
date: 2026-12-31
tags: [Engineering]
sample: false
draft: true
resume:
  enabled: false
---

## Introduction

Write the article here.
```

**Missing content.** Check [publication rules](src/lib/publishing.mjs) before changing templates. A draft stays hidden. Future posts need a build on or after their publication date. Samples stay hidden while `showSamples` is false. All four existing blog files, including `test-blog.md`, are currently samples, so an empty public blog is expected. Publish only the intended entry by setting `sample: false`, `draft: false` and an eligible date. Avoid switching on every sample to expose one item.

At the time of writing, BD BUS and MedBuddy are featured and résumé-enabled. Education Management System is a public case study excluded from Home and the résumé. Verify current frontmatter before changing these choices.

## Résumé and printing

For résumé work, follow [RESUME_AGENT.md](RESUME_AGENT.md). The résumé uses a single column at every size. Preserve section array order, semantic text, contact links and readable type. Use as many pages as the selected content needs. Keep the portrait on About only.

- `enabled` controls availability and `selected` sets the initial print choice. `entryIds: []` includes all eligible entries. A populated list selects and orders exact IDs. Research includes publications. Use Languages as a template for a custom section.
- Use `resume.summary`, `resume.highlights` and `resume.details` on source entries for shorter wording. Omit project details to use all technology tags. An empty headline or summary in resume.json falls back to the profile role or description. Leave the optional public phone blank unless approved.
- The [PDF generator](scripts/generate-resume.mjs) uses Chromium to create a tagged A4 file from default selections in local and GitHub Pages builds. The development server renders the same download on demand. The optional uploaded `resumePdf` is a separate link.
- Cloudflare Workers Builds sets `WORKERS_CI=1` and copies the verified snapshot without launching Chromium. After editing résumé content, default selections, print styles or public URLs, run `npm run resume:refresh` locally. Inspect and include both `prebuilt/resume.pdf` and `prebuilt/resume.json` with the changes. The checksum checks integrity only. Rebuild with `WORKERS_CI=1 npm run build` and run `npm run check:output` to test that path.
- Preserve matching `data-choice` and `data-selection` keys. Customize & Print uses `portfolio-resume-selection-v1` and `portfolio-resume-paper`. Reset defaults restores the owner's choices and A4. Test actual A4 and US Letter output at 100% scale with browser headers and footers off. Verify the static print fallback with JavaScript disabled.

## Design and code changes

- **New pages and components** — Use an Astro page with the shared Base layout, a descriptive title, one H1 and logical H2 sections. Reuse [components](src/components/) and typed props. Update desktop and mobile navigation, footer links where relevant, and the sitemap for new public routes. Keep content available in static HTML.
- **Appearance** — Change shared colors in `:root` and `:root[data-theme='dark']`, and typography in `@theme`. Check later responsive overrides in the same stylesheet. The interface uses Manrope and IBM Plex Mono. Preserve the blue accent, clear spacing, compact headings, visible focus, keyboard navigation and both themes. The saved theme key is `portfolio-theme`.
- **Icons** — Register a 24×24 outline path or a brand path in [icons.ts](src/lib/icons.ts). [Icon.astro](src/components/Icon.astro) renders decorative SVGs. Use meaningful visible text or an accessible name on the parent control. Reuse [ResourceLinks](src/components/ResourceLinks.astro) and [SocialLinks](src/components/SocialLinks.astro).
- **Motion** — [Hero settings](src/lib/hero-motion.ts) control density, pulses, speed, glow and pointer response. Rotation and pulse periods use seconds. Shared entrance timings use milliseconds. [Geometry](src/lib/constellation.mjs) is shared by [static SVG](src/components/HeroConstellation.astro) and the [animation loop](src/scripts/hero-constellation.ts). Edit [hero colors](src/styles/hero-constellation.css) separately. Preserve static rendering, reduced motion, print and offscreen suspension. [Page entrances](src/scripts/page-motion.ts) use `data-reveal` and `data-hero-enter`.
- **Sticky headings** — [The controller](src/scripts/sticky-headings.ts) shrinks the active H1 or H2 into one visual heading below navigation until its section ends. Keep original semantic headings in place. Use `data-no-sticky` to opt out. Adjust [sticky styles](src/styles/sticky-headings.css) and test reverse scrolling, anchors and expanding content.
- **Cards and filters** — [FilterBar](src/components/FilterBar.astro) uses search alone on Projects, including technology keywords. Blog also offers tag buttons. Keep hidden results out of the layout. [Project masonry](src/scripts/project-masonry.ts) measures direct project cards and reacts to filtering, disclosures, fonts and resizing. Preserve source and keyboard order. Test expanding one card without stretching its neighbors.

## Run and verify

Use Node.js 24 from `.nvmrc` and npm with `package-lock.json`. On a fresh checkout run `npm ci` and `npx playwright install chromium --only-shell` for the build and local PDF downloads. Run `npm run dev` for local development. Follow [package scripts](package.json) and the existing Prettier configuration. Select checks based on what changed.

| Command                    | What it verifies                                                                                                                                   |
| -------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run check`            | Astro and TypeScript diagnostics. Also build to exercise runtime data validation.                                                                  |
| `npm test`                 | Tests for dates, publication, URLs, constellation geometry and the Cloudflare PDF copy.                                                            |
| `npm run test:content`     | Isolated builds for empty states, publishing, data changes, validation errors, feeds and metadata.                                                 |
| `npm run check:deployment` | Local origin and base configuration. It does not contact GitHub.                                                                                   |
| `npm run build`            | Generate the social card, static site and default résumé PDF.                                                                                      |
| `npm run check:output`     | After building, check local references, base prefixes, 404 output, and selected privacy and copy rules. Inspect PDFs and external URLs separately. |

For browser changes, build first. Start a local production preview and run Playwright against it. Install Chromium with `npx playwright install chromium` if necessary, or set `PLAYWRIGHT_CHROME` to an existing Chrome executable. [Playwright configuration](playwright.config.ts) defaults to `http://127.0.0.1:4321` and accepts `TEST_URL` for another origin.

```sh
npm run preview -- --host 127.0.0.1
# Run the relevant suite or the full set against the active preview.
npm run test:browser -- tests/browser/resume.spec.ts --workers=2
npm run test:browser -- --workers=2
# Stop the temporary preview you started when finished.
npm run preview -- stop
```

[Browser suites](tests/browser/) cover desktop and mobile. Use `portfolio.spec.ts` for navigation, themes, publishing and filtering, `project-layout.spec.ts` for layout, `headings.spec.ts` for scrolling and evidence links, `hero.spec.ts` for animation, and `resume.spec.ts` for selections and PDF extraction with PDF.js. Check new failures against the current source. Some assertions depend on the actual project list and publication state.

**Known issue from the JSON migration.** The single-column résumé update reproduced the same eight failures, with 62 of 70 browser tests passing. Eight desktop and mobile hero checks could not find the pause or reduced-motion control. The button has both the Tailwind `hidden` class and the HTML `hidden` attribute. The controller changes only the attribute. Recheck before assuming this still applies. If asked to restore the control, preserve the no-JavaScript fallback and retest keyboard, touch, reduced motion, print and pause behavior. Update this note after verification.

## URLs, metadata and deployment

[Site configuration](site.config.mjs) currently targets `https://omarfaruqpipul.github.io` with base `/`. [Astro configuration](astro.config.mjs) sets static output, trailing slashes, Tailwind and Markdown link handling. Use `url('/journey/')` from `src/lib/data.ts` in templates. [The URL helper](src/lib/urls.mjs) applies the base once. Keep local paths in content root-relative, without a repository prefix. Use Markdown link syntax for internal links. Raw HTML bypasses the Markdown link transform.

The Base layout supplies canonical links, Open Graph, Twitter card metadata and Person structured data. Sample mode or an empty origin disables indexing and empties the [sitemap](src/pages/sitemap.xml.ts). [RSS](src/pages/rss.xml.ts) excludes sample posts. Edit [the social-card generator](scripts/generate-social-card.mjs) for image layout and the profile for identity. Run the build to regenerate it.

When changing routes or asset handling, test a repository subpath without changing the production destination. Stop any previous preview you started first.

```sh
PORTFOLIO_TEST_BASE=/portfolio npm run build
PORTFOLIO_TEST_BASE=/portfolio npm run check:output
PORTFOLIO_TEST_BASE=/portfolio npm run preview -- --host 127.0.0.1
PORTFOLIO_TEST_BASE=/portfolio npm run test:browser -- tests/browser/portfolio.spec.ts --workers=2
npm run preview -- stop
# Restore the normal root build.
npm run build
npm run check:output
```

[GitHub Actions](.github/workflows/deploy-pages.yml) runs on pushes to `main` and manual dispatch. It installs dependencies and Chromium, checks deployment settings, runs Astro checks and unit tests, builds, verifies output, uploads `dist/` and deploys it to GitHub Pages. Browser and isolated content tests run separately. A local build does not publish anything.

[Cloudflare Workers](wrangler.jsonc) serves `dist/` as static assets. The build command is `npm run build` and the deployment command is `npx wrangler deploy`. The Cloudflare build needs no Playwright browser installation.

## Example requests for future sessions

- “Read AGENTS.md. Add the attached training certificate to Journey, link the PDF, and check the exported résumé. Use only details on the certificate.”
- “Read AGENTS.md. Add the supplied project as a case study. Keep it off Home and the résumé. Check filtering, links and mobile layout.”
- “Read AGENTS.md. Prepare my notes as a draft blog post with a table of contents. Verify that the draft stays out of the public site, RSS and sitemap.”
- “Read AGENTS.md. Update my current role and the résumé wording using these facts. Check for stale text in About and the social preview.”
