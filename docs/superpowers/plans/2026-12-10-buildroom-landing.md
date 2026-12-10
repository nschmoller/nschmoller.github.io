# Buildroom Landing Page Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Serve Buildroom's marketing page as static pages `schmoller.nl/buildroom/` (NL) and `/en/buildroom/` (EN), built and inlined like the homepage, with all schmoller.nl links, sitemap, `llms.txt` and structured data updated.

**Architecture:** Vite multi-page build: three HTML entries (`index.html`, `buildroom/index.html`, `en/buildroom/index.html`). The homepage keeps `src/main.js` → `scss/agency.scss`; the Buildroom pages load `src/buildroom.js` → `scss/buildroom.scss`, so Buildroom CSS never reaches the homepage. The `inlineCss` plugin inlines each page's own CSS. `scripts/check-seo.mjs` is the test suite: every task adds its failing checks first.

**Tech Stack:** Vite 8, Sass, plain HTML/JS, Node script checks (`npm run check:seo`), chrome-devtools MCP for visual checks.

**Spec:** `docs/superpowers/specs/2026-12-10-buildroom-landing-design.md` (read it, including the "Approved mockup" and "Decisions" sections).

## Global Constraints

- The approved mockup in the working tree is the visual spec: `buildroom/index.html`, `scss/_buildroom.scss`, `img/buildroom/*`, and the nav/masthead edits in `index.html`, `scss/_navbar.scss`, `scss/_masthead.scss`. Don't restyle it; only restructure.
- No external requests from any page; CSS inlined in `<head>`; fonts self-hosted; no new npm packages; no JS beyond `src/main.js` / `src/buildroom.js`.
- Body copy word for word from Buildroom's locales: `/Users/nschmoller/personal/buildroom/config/locales/{nl,en}.yml` (`home.landing.*`). Only exceptions: titles (D14), "Inloggen"/"Log in", English nav/footer labels (D15).
- Titles: NL `Buildroom: controle over je maatwerksoftware · Schmoller Agile Development`; EN `Buildroom: control over your custom software · Schmoller Agile Development`.
- URLs: `https://schmoller.nl/buildroom/` and `https://schmoller.nl/en/buildroom/`, always with trailing slash. x-default → NL.
- Login link: `https://buildroom.schmoller.nl/session/new`. EN contact target: `https://buildroom.schmoller.nl/contact?lang=en&topic=project`. NL contact target: `/#contact`.
- Buildroom colours: mark/accent `#1d4e89`. Do not touch the Buildroom repo (separate feature, D16).
- Quick `npx vite build` runs inside tasks need no slot. The final full `npm run build && npm run check:seo` (Task 5) runs under the board's `ci` slot; browser checks under the `browser` slot (see AGENTS.md / feature briefing).
- Every implementation decision a reviewer might disagree with goes into the spec's Decisions table (D17+).

## Review Focus

1. **Asset paths under a sub-directory:** a relative `img/...` that works on `/` breaks on `/buildroom/`. Expect every `<img>`/`<source>` in the built Buildroom pages to resolve to a file in `dist/` → check `buildroom-assets-exist` (Task 1).
2. **Homepage regression:** Buildroom CSS leaking into the homepage's inline `<style>` slows the page that earns the leads. Expect the homepage CSS to contain no `.br-`/`.example-frame` rules → check `home-css-clean` (Task 1).
3. **Trailing slash:** `/buildroom` without slash costs a GitHub Pages redirect and splits signals. Expect every internal link to the page to be exactly `/buildroom/` or `/en/buildroom/` → check `buildroom-links-slashed` (Task 4).
4. **hreflang reciprocity:** each language page must list both pages plus x-default, and the sitemap the same pairs, or Google ignores them → checks `<page>-hreflang` (Tasks 2, 3) and `sitemap-buildroom` (Task 4).
5. **No-JS visitors:** without JS the mobile menu is open and the nav sits in the flow; the Buildroom page overrides the nav's `top`. Expect the page to stay readable with JS off → manual DevTools check in Task 5 (disable JS via `emulate`/reload with `html` lacking `.js`).

---

## File Structure

| File | Responsibility |
|---|---|
| `vite.config.js` | three HTML inputs; `inlineCss` inlines per page |
| `src/buildroom.js` (new) | entry for Buildroom pages: imports `scss/buildroom.scss`, `js/agency.js` |
| `scss/buildroom.scss` (new) | CSS entry for Buildroom pages: shared partials + `buildroom` |
| `scss/agency.scss` | homepage entry; drops `@use "buildroom"` |
| `scss/_buildroom.scss` | page styles (from mockup) |
| `buildroom/index.html` | NL page |
| `en/buildroom/index.html` (new) | EN page |
| `img/buildroom/harbour-{home,booking}-{nl,en}.webp` | screenshots |
| `index.html` | homepage links (topbar, werkwijze, footer) |
| `public/sitemap.xml`, `public/llms.txt` | SEO/GEO |
| `scripts/check-seo.mjs` | checks for all three pages |

---

### Task 1: Multi-page build with per-page CSS

**Files:**
- Modify: `vite.config.js`, `scss/agency.scss`, `buildroom/index.html` (script tag), `scripts/check-seo.mjs`
- Create: `src/buildroom.js`, `scss/buildroom.scss`

**Interfaces:**
- Produces: `readPage(rel: string): string` and `pageCss(html: string): string` (inline `<style>` contents) in `check-seo.mjs`, used by Tasks 2–4. Produces `dist/buildroom/index.html` and `dist/en/buildroom/index.html` (EN from Task 3).

- [ ] **Step 1: Commit the approved mockup as the baseline**

```bash
git add buildroom/ img/buildroom/ scss/_buildroom.scss scss/agency.scss scss/_navbar.scss scss/_masthead.scss index.html
git commit -m "Buildroom page: approved mockup (002)"
```

- [ ] **Step 2: Add failing checks** to `check-seo.mjs` (add `readPage`, `pageCss` helpers):
  - `buildroom-built`: `dist/buildroom/index.html` exists.
  - `buildroom-css-inlined`: that file has no `<link rel="stylesheet">` and has a `<style>` in `<head>` containing `.example-frame`.
  - `home-css-clean`: `pageCss(index.html)` contains none of `.br-`, `.example-frame`, `.plan-list`.
  - `buildroom-assets-exist`: every `src`/`srcset` URL in `<img>`/`<source>` of the built Buildroom page(s) is absolute (`/…`) and exists under `dist/`.
  - Generalise the existing `no-bootstrap` file scan to include the new HTML files.

- [ ] **Step 3:** Run `npx vite build && npm run check:seo` → expect FAIL on `buildroom-built` (and the others).

- [ ] **Step 4: Implement**
  - `scss/buildroom.scss`: `@use` the same partials as `agency.scss` that the Buildroom page uses (variables, mixins, fonts, base, global, navbar, footer) plus `buildroom`. Remove `@use "buildroom"` from `agency.scss`; keep the `.site-nav__item--product` styles in `_navbar.scss` (both pages need them).
  - `src/buildroom.js`: `import '../scss/buildroom.scss'; import '../js/agency.js';`
  - `buildroom/index.html`: `<script type="module" src="/src/buildroom.js">`; image paths absolute (`/img/buildroom/...`).
  - `vite.config.js`: `build.rollupOptions.input = { main: 'index.html', buildroom: 'buildroom/index.html' }` (Task 3 adds `en`). Change `inlineCss.generateBundle` to loop over every `.html` asset, inline each CSS asset its `<link>` references, and delete the CSS assets only after the loop.

- [ ] **Step 5:** `npx vite build && npm run check:seo` → all PASS (existing homepage checks still green).

- [ ] **Step 6: Commit** `git commit -am "Build Buildroom page as its own Vite entry with its own inlined CSS"` (add new files).

---

### Task 2: Dutch page: head, structured data, language switch, footer

**Files:** Modify `buildroom/index.html`, `scripts/check-seo.mjs`

**Interfaces:**
- Consumes: `readPage`, `pageCss` (Task 1).
- Produces: `pageChecks(page: {file, lang, url, title, ogLocale}) → check[]` in `check-seo.mjs`, reused by Task 3.

- [ ] **Step 1: Failing checks** via `pageChecks({file:'buildroom/index.html', lang:'nl', url:'https://schmoller.nl/buildroom/', title:'Buildroom: controle over je maatwerksoftware · Schmoller Agile Development', ogLocale:'nl_NL'})`, each named `<file>-<check>`:
  - `lang`: `<html lang="nl">`; `title` exact; `description` non-empty, ≤160 chars; `canonical` = url; `og:url` = url; `og:image` = `https://schmoller.nl/og-image.jpg`; `og:locale`; `twitter:card` = `summary_large_image`.
  - `hreflang`: exactly `nl`→`https://schmoller.nl/buildroom/`, `en`→`https://schmoller.nl/en/buildroom/`, `x-default`→`https://schmoller.nl/buildroom/`.
  - `jsonld`: parses; has `WebPage` with `url`, `inLanguage` = lang, `isPartOf.@id` and `about.@id` equal to the `WebSite` / `ProfessionalService` `@id`s used in `index.html`; has `BreadcrumbList` with 2 items (`https://schmoller.nl/`, url).
  - `main-landmark`, `no-external-hosts` (reuse the homepage logic as a function of `html`), `no-mockup-marker` (no `MOCKUP` comment).
  - `login-link`: an `<a>` with href `https://buildroom.schmoller.nl/session/new`.
  - `lang-switch`: links to `/buildroom/` and `/en/buildroom/` with `hreflang` attributes and the current one `aria-current="true"`.
  - `footer`: contains `/buildroom/` ("Over Buildroom") and `https://buildroom.schmoller.nl/` ("Buildroom klantportaal").

- [ ] **Step 2:** build + `check:seo` → FAIL on these.

- [ ] **Step 3: Implement** in `buildroom/index.html`: remove the MOCKUP comment; add hreflang links, twitter tags, JSON-LD (`@graph` with `WebPage` + `BreadcrumbList`, `@id`s matching the homepage's); a small NL/EN switch in the nav (after the Buildroom group, before Inloggen; on phones inside the menu under the Buildroom group); footer "Over Buildroom" link in the "Voor klanten" column (same in `index.html` in Task 4).

- [ ] **Step 4:** build + `check:seo` → PASS.

- [ ] **Step 5: Commit** `"Buildroom page: SEO head, structured data, language switch"`.

---

### Task 3: English page

**Files:** Create `en/buildroom/index.html`, `img/buildroom/harbour-{home,booking}-en.webp` (copy from `/Users/nschmoller/personal/buildroom/app/assets/images/landing/`); modify `vite.config.js` (add `en: 'en/buildroom/index.html'`), `scripts/check-seo.mjs`.

**Interfaces:** Consumes `pageChecks` (Task 2).

- [ ] **Step 1: Failing checks:** `pageChecks({file:'en/buildroom/index.html', lang:'en', url:'https://schmoller.nl/en/buildroom/', title:'Buildroom: control over your custom software · Schmoller Agile Development', ogLocale:'en_GB'})`, plus:
  - `en-contact-target`: every "contact" CTA and the nav Contact link point to `https://buildroom.schmoller.nl/contact?lang=en&topic=project`; no `href="/#contact"`.
  - `en-screens`: uses `harbour-home-en.webp` and `harbour-booking-en.webp`, not `-nl`.
  - `en-no-dutch-nav`: nav has no `Aanbod`/`Werkwijze`/`Ervaring`; has `Log in`.
  - extend `buildroom-assets-exist` and `buildroom-css-inlined` to this file.

- [ ] **Step 2:** build + `check:seo` → FAIL.

- [ ] **Step 3: Implement** by copying the NL page and replacing copy with `en.yml` `home.landing.*` strings; nav per spec (logo → `/`, Contact, │ ▣ Buildroom (current), NL/EN switch, Log in); footer with translated labels (D15), Dutch-content links unchanged; `src/buildroom.js` as entry. Record the English labels you chose in the spec as D17.

- [ ] **Step 4:** build + `check:seo` → PASS.

- [ ] **Step 5: Commit** `"Buildroom page in English at /en/buildroom/"`.

---

### Task 4: Homepage links, sitemap, llms.txt

**Files:** Modify `index.html`, `public/sitemap.xml`, `public/llms.txt`, `scripts/check-seo.mjs`

- [ ] **Step 1: Failing checks:**
  - `home-buildroom-links`: topbar links (`.availability-topbar__text` and `__cta`) and the `.workflow-more` link have href `/buildroom/`; nav has `/buildroom/` in `.site-nav__item--product`.
  - update `footer` check: required links add `/buildroom/`, keep `https://buildroom.schmoller.nl/`.
  - `buildroom-links-slashed`: in all three built pages, no `href` equal to `/buildroom`, `/en/buildroom`, `https://schmoller.nl/buildroom` (without slash).
  - `sitemap-buildroom`: sitemap has `<loc>` for both URLs, declares `xmlns:xhtml`, and each of the two `<url>` blocks has `xhtml:link` alternates nl/en/x-default matching the pages' hreflang.
  - update `llms` check: contains `https://schmoller.nl/buildroom/` and `https://schmoller.nl/en/buildroom/`; no `https://buildroom.schmoller.nl/)` as the Buildroom explainer link.

- [ ] **Step 2:** build + `check:seo` → FAIL.

- [ ] **Step 3: Implement:** topbar + "Zo werkt het" + "Meer over Buildroom, met een voorbeeldproject →" → `/buildroom/` (drop `js-scroll-trigger` from those links); footer "Over Buildroom" → `/buildroom/` above "Buildroom klantportaal"; sitemap entries (lastmod = build date); `llms.txt` Buildroom link → new page, plus one line for the English page.

- [ ] **Step 4:** build + `check:seo` → PASS.

- [ ] **Step 5: Commit** `"Link schmoller.nl, sitemap and llms.txt to the Buildroom page"`.

---

### Task 5: Full verification

- [ ] **Step 1:** Take the `ci` slot; run `npm run build && npm run check:seo` → all PASS; release the slot. Commit the rebuilt `dist/` if the repo tracks it (it does: see commit `07a577e`).
- [ ] **Step 2:** Take the `browser` slot. On the dev server, check `/`, `/buildroom/`, `/en/buildroom/` at 1440, 1000 and 375px: no horizontal scroll (`scrollWidth == clientWidth`), no console errors, nav on one line on desktop, mobile menu opens with the Buildroom group under a divider, logo visible in the mobile header, language switch works both ways. Screenshot each page once (viewport-sized).
- [ ] **Step 3:** With JS disabled (Review Focus 5): `/buildroom/` on 375px is readable, menu open in the flow, nothing overlaps.
- [ ] **Step 4:** `npm run preview`; Lighthouse mobile on `/buildroom/` and `/`: performance in line with the homepage (LCP ≤ ~1s), accessibility 100, SEO 100; homepage scores unchanged vs. `docs/seo-geo/` baseline. Release the `browser` slot.
- [ ] **Step 5:** Record results and any deviations in the spec's Decisions table; commit.
