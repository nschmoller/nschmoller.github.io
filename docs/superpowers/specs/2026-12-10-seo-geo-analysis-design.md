# SEO / GEO / Lighthouse analysis + fixes for schmoller.nl — design

Date: 2026-12-10 · Branch: `001-seo-geo-analysis` · Size: small change (short design)

## Intent

More inbound leads from mkb owners who search for *maatwerksoftware* (Google) or ask an
AI assistant (ChatGPT, Perplexity, Google AI Overviews) for a custom-software builder.
The feature produces an analysis **and** fixes what can be fixed on the existing page.

## Goals

- Lighthouse baseline of the live site (mobile + desktop): Performance, Accessibility,
  Best Practices, SEO — and a re-run on the local production build after the fixes.
- A written, ranked report (SEO, GEO, Lighthouse) aimed at the lead goal.
- Fix the technical and on-page issues on the current one-page site.

## Non-goals

- New content pages (e.g. `/maatwerksoftware-mkb`, FAQ, cases) — listed as
  recommendations for a follow-up feature.
- Link building, paid ads, Google Business Profile changes (recommendations only).

## Anti-goals

- Visible copy that reads as keyword-stuffed or changes Niek's voice.
- Structured data that claims things not visible on the page (e.g. FAQ markup
  without an FAQ section) — Google penalises that.
- Regressions in layout, contact form or Lighthouse scores.

## Approaches (picked: 2)

1. Report only — fast, but no lead impact until a follow-up.
2. **Report + technical/on-page fixes on the existing page** — picked: real impact now,
   stays within the one-page site.
3. Report + fixes + new content pages — biggest SEO lever, but needs copy input and
   makes the site multi-page; deferred.

## What gets built

**Report** — `docs/seo-geo/2026-12-10-report.md` (committed), with: Lighthouse scores
before/after, SEO findings, GEO findings, a short SERP/competitor snapshot for
"maatwerksoftware mkb"-type queries, and a ranked recommendation list (impact × effort),
including the deferred content pages. Also published as a private artifact for easy reading.

**Fixes** (known so far; the analysis may add Lighthouse-specific ones):
- `og:image` 404 → a 1200×630 share image in `public/`, plus `og:image:width/height`,
  `og:site_name` and Twitter card tags.
- `public/robots.txt` (allow all, incl. AI crawlers; points to sitemap).
- `public/sitemap.xml` (home + Algemene Voorwaarden PDF where sensible).
- `<link rel="canonical" href="https://schmoller.nl/">`.
- JSON-LD: `ProfessionalService` (name, url, logo, contact, area served NL, services
  from the "Wat ik voor je bouw" section) + `Person` (Niek, founder, since 2007) +
  `WebSite`. Only facts that are visible on the page.
- `public/llms.txt`: short Dutch summary of who/what/for whom/how to contact.
- `<title>` and meta description tuned to the search intent ("maatwerksoftware mkb").
- Visible copy (headings, intro): **proposed in the report, applied only after Niek
  approves the wording.**

## Constraints

- Vite: only `public/` is copied verbatim to `dist/`; `img/` is only bundled when referenced.
- Verification: `npm run build` (ci slot), DevTools MCP check of the dev server
  (browser slot) — sections render, no console errors, screenshots look professional.
- Lighthouse via the chrome-devtools MCP `lighthouse_audit` (browser slot).

## Left to the builder

- Exact JSON-LD fields, share-image crop, sitemap contents, Lighthouse-driven fixes.
- Optional input from Niek: a Google Search Console query export would make the keyword
  section evidence-based instead of estimated (site is already verified in GSC).
