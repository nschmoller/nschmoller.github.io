# SEO / GEO / Lighthouse Analysis + Fixes Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Measure schmoller.nl (Lighthouse, SEO, GEO), fix the technical/on-page issues on the one-page site, and deliver a ranked report aimed at leads from mkb owners searching "maatwerksoftware".

**Architecture:** Static Vite site; only `public/` is copied verbatim into `dist/`. All head-level fixes go in `index.html`, crawler files in `public/`. A small Node check script (`scripts/check-seo.mjs`, no dependencies) asserts every fix against the built `dist/` and is the test for Tasks 2–5.

**Tech Stack:** Vite 8, Bootstrap 5, plain HTML; Node ≥20 for the check script; chrome-devtools MCP `lighthouse_audit`; macOS `sips` for image resizing.

**Spec:** `docs/superpowers/specs/2026-12-10-seo-geo-analysis-design.md`

## Global Constraints

- Site URL: `https://schmoller.nl/` (canonical, with trailing slash). Language `nl`.
- Visible copy is NOT changed without Niek's approval — proposals go in the report.
- Structured data only states facts visible on the page. No FAQPage markup.
- Contact facts on the page: `info@schmoller.nl`, `06 13 38 36 56` (`+31613383656`), owner Niek Schmoller, building software since 2007.
- Slots: `npm run build` full run → `ci` slot once at the end; Lighthouse / dev server / DevTools → `browser` slot, released right after.
- Commit messages in Dutch, like existing history; end with the Co-Authored-By line.

## Review Focus

1. Share image must be absolute URL and actually served from `dist/` (the current bug) — check script asserts file exists in `dist/` at the path the tag names.
2. JSON-LD must parse; a single bad comma silently drops all of it — check script `JSON.parse`s every `ld+json` block.
3. robots.txt must not block CSS/JS or AI crawlers (GPTBot, ClaudeBot, PerplexityBot, Google-Extended) — check script asserts no `Disallow: /` line.
4. Title ≤ 60 chars and meta description ≤ 160 chars, otherwise Google truncates — check script asserts lengths.
5. Layout and contact form unchanged after edits — DevTools visual check in Task 7 (mobile 390px + desktop 1440px), no console errors.

---

### Task 1: Baseline measurement (no code changes)

**Files:**
- Create: `docs/seo-geo/baseline/lighthouse-live-mobile.json`, `lighthouse-live-desktop.json` (scores + failed audit ids only, trimmed)
- Create: `docs/seo-geo/baseline/notes.md` (raw findings: Lighthouse failures, SERP snapshot, GEO observations)

- [ ] **Step 1:** Request `browser` slot. Run `lighthouse_audit` on `https://schmoller.nl/` mobile and desktop. Save scores (perf, a11y, best-practices, seo) and every failing/warning audit id + title. Release slot.
- [ ] **Step 2:** WebSearch (standard) for: "maatwerksoftware mkb", "maatwerk software laten maken", "freelance software ontwikkelaar mkb", "klantportaal laten bouwen". Note who ranks top-10, whether schmoller.nl appears, and what competitors show (FAQ, prices, cases, location).
- [ ] **Step 3:** GEO checks: is the page content readable without JS (curl + grep key sentences), are entity facts (who, what, where, since when, contact) stated plainly in text, any third-party mentions (LinkedIn, KvK, directories) found via search "Schmoller Agile Development".
- [ ] **Step 4:** Commit `docs/seo-geo/baseline/` — "SEO/GEO: nulmeting Lighthouse en zoekresultaten".

### Task 2: Check script + share image, OG/Twitter, canonical

**Files:**
- Create: `scripts/check-seo.mjs`; Modify: `package.json` (add `"check:seo": "node scripts/check-seo.mjs"`)
- Create: `public/og-image.jpg` (1200×630, from `img/header.jpg` 1551×875, centre crop via `sips`)
- Modify: `index.html` head (lines 6–22)

**Interfaces:**
- Produces: `check-seo.mjs` reads `dist/index.html` + `dist/*`, runs named checks, prints `PASS/FAIL <name>` per check, exits 1 on any FAIL. Later tasks add checks to the same `checks` array: `{ name: string, run: (ctx) => true | string }` where `ctx = { html: string, dist: string }` and a string return is the failure reason.

- [ ] **Step 1:** Write checks: `og-image-served` (og:image is `https://schmoller.nl/og-image.jpg` and `dist/og-image.jpg` exists), `og-image-size` (`og:image:width` = 1200, `og:image:height` = 630), `og-site-name` present, `twitter-card` = `summary_large_image`, `canonical` = `https://schmoller.nl/`.
- [ ] **Step 2:** `npx vite build --logLevel error && npm run check:seo` → expect those 5 FAIL. (Quick single build, no slot needed.)
- [ ] **Step 3:** Create `public/og-image.jpg`; add/replace the tags in `index.html`.
- [ ] **Step 4:** Rebuild + check → all PASS.
- [ ] **Step 5:** Commit — "SEO: werkende deelafbeelding, canonical en social tags".

### Task 3: robots.txt, sitemap.xml, llms.txt

**Files:** Create `public/robots.txt`, `public/sitemap.xml`, `public/llms.txt`; Modify `scripts/check-seo.mjs`.

- [ ] **Step 1:** Add checks: `robots` (exists, contains `Sitemap: https://schmoller.nl/sitemap.xml`, no line matching `^Disallow:\s*/\s*$`), `sitemap` (exists, contains `<loc>https://schmoller.nl/</loc>`), `llms` (exists, starts with `# Schmoller Agile Development`, contains `info@schmoller.nl`).
- [ ] **Step 2:** Rebuild + check → 3 new FAIL.
- [ ] **Step 3:** Write the files. robots: `User-agent: *` / `Allow: /` + Sitemap line. sitemap: home (`lastmod` today) + `algemene-voorwaarden-v1.0.pdf`. llms.txt (llmstxt.org format, Dutch): H1 name, `>` one-line summary, sections Diensten (the three services), Werkwijze (the five steps, one line each), Over (Niek, since 2007, AI with control), Contact.
- [ ] **Step 4:** Rebuild + check → PASS. Commit — "SEO/GEO: robots.txt, sitemap en llms.txt".

### Task 4: Structured data (JSON-LD)

**Files:** Modify `index.html` (one `<script type="application/ld+json">` with `@graph` before `</head>`), `scripts/check-seo.mjs`.

**Interfaces:** `@id`s: `https://schmoller.nl/#business`, `https://schmoller.nl/#niek`, `https://schmoller.nl/#website`.

- [ ] **Step 1:** Add checks: `jsonld-parses` (every ld+json block `JSON.parse`s), `jsonld-types` (graph contains `ProfessionalService`, `Person`, `WebSite`), `jsonld-business` (ProfessionalService has `url`, `telephone` `+31613383656`, `email`, `areaServed` NL, `founder` → `#niek`, `knowsAbout` or `hasOfferCatalog` with the three service names exactly as the h3s on the page).
- [ ] **Step 2:** Rebuild + check → FAIL.
- [ ] **Step 3:** Add the JSON-LD. Person: name, jobTitle "Softwareontwikkelaar", `worksFor` → `#business`, `image` → og-image, `sameAs` only for profiles found in Task 1 Step 3 (omit if none confirmed). Logo: `https://schmoller.nl/favicon.svg` unless a public logo URL exists in `dist/`.
- [ ] **Step 4:** Rebuild + check → PASS. Commit — "SEO: gestructureerde data voor bedrijf en persoon".

### Task 5: Title and meta description

**Files:** Modify `index.html` (`<title>`, meta description, og:title/description), `scripts/check-seo.mjs`.

- [ ] **Step 1:** Add checks: `title` (≤ 60 chars, contains "Maatwerksoftware" and "mkb"), `meta-description` (≤ 160 chars, contains "maatwerksoftware").
- [ ] **Step 2:** Rebuild + check. The current title (59 chars) and description likely PASS already; these checks are guardrails for Step 3 (case-insensitive match).
- [ ] **Step 3:** Only if Task 1 SERP shows better-matching wording: rewrite title/description, keeping the Buildroom/controle angle that differentiates; mirror into og:title/og:description. Otherwise leave as-is and note why in `notes.md`.
- [ ] **Step 4:** Rebuild + check → PASS. Commit — "SEO: titel en beschrijving gericht op maatwerksoftware mkb".

### Task 6: Lighthouse-driven fixes

**Files:** Depend on Task 1 findings (likely `index.html`, `scss/*`, font loading).

- [ ] **Step 1:** For each failing Lighthouse audit from Task 1 that is fixable without changing visible copy or design: fix it. Typical: image `width`/`height` attrs, `loading="lazy"` below the fold, font `preconnect`, contrast, link names. List skipped ones with reason in `notes.md`.
- [ ] **Step 2:** Rebuild + `npm run check:seo` → still all PASS. Commit — "Lighthouse: <wat er opgelost is>".

### Task 7: After-measurement, visual check, report

**Files:** Create `docs/seo-geo/2026-12-10-report.md`; `docs/seo-geo/after/lighthouse-local-{mobile,desktop}.json`; rebuild `dist/` (committed in this repo).

- [ ] **Step 1:** Request `ci` slot: `npm run build && npm run check:seo` → all PASS. Release slot.
- [ ] **Step 2:** Request `browser` slot. `npm run preview`; Lighthouse mobile + desktop on the preview URL; DevTools snapshot + screenshots at 390px and 1440px: masthead, aanbod, werkwijze, ervaring, contact, footer render, no console errors. Close pages, stop preview, release slot.
- [ ] **Step 3:** Write the report (Dutch): summary for Niek; Lighthouse before/after table; SEO findings; GEO findings; SERP/competitor snapshot; what was fixed; proposed visible-copy changes (headings/intro with "maatwerksoftware"), awaiting approval; ranked recommendations (impact × effort) including new pages (landing, FAQ+FAQPage schema, cases), Google Business Profile, directory listings, GSC monitoring.
- [ ] **Step 4:** Commit report + after-data + `dist/` — "SEO/GEO: rapport en nameting". Publish report as private artifact; share link.
