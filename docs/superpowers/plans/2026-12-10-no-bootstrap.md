# schmoller.nl without Bootstrap — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild the page markup and styles with own class names, without Bootstrap or Google Fonts, with all CSS inlined into the HTML, and keep it visually identical.

**Architecture:** Static Vite site. One `index.html`, SCSS partials in `scss/` (one block per partial), `src/main.js` imports SCSS and the scripts in `js/`. A dependency-free Vite plugin in `vite.config.js` inlines the built CSS. Fonts are served from `public/fonts/`.

**Tech Stack:** Vite 8, Sass, plain JS. No runtime dependencies.

**Spec:** `docs/superpowers/specs/2026-12-10-no-bootstrap-design.md`

## Global Constraints

- No visible change in layout, copy or behaviour at 390, 768 and 1440 px. Any drift is a bug.
- No new npm packages. Remove `bootstrap` from `package.json`.
- The built `dist/index.html` loads nothing from other hosts (no googleapis, gstatic, cdn) and has no `<link rel="stylesheet">`.
- Keep every existing id (`#page-top`, `#mainNav`, `#aanbod`, `#werkwijze`, `#waarom`, `#ervaring`, `#contact`, form field ids/names) and every existing check in `scripts/check-seo.mjs` green.
- Contact form: same endpoint, fields, `seconds_on_page` logic and no-JS notice. Never submit for real during testing.
- Slots: `browser` for screenshots/Lighthouse, `ci` for the final full `npm run build`. Release right after use.
- Commit messages in Dutch, ending with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

1. Mobile menu: opens and closes by button, closes on link click and on Escape, `aria-expanded` is kept in sync, and it is not shown open on desktop after a resize.
2. Navbar shrink on scroll (`navbar-shrink` / `nav-scrolled` behaviour) and the masthead logo fade still work.
3. Font fallback: the page stays readable while the fonts load (swap), with no large layout jump (CLS ≤ 0.05).
4. Form controls keep focus styles and placeholders; validation states (required) still look right.
5. Print and no-JS: the page is fully readable without JS (menu links visible or reachable).

---

### Task 1: Baseline screenshots

- [ ] Request the `browser` slot. Build the current HEAD (`npx vite build`), serve `dist` with `npx vite preview --port 4317 --strictPort`, and screenshot every section (topbar+nav+masthead, aanbod, werkwijze, cta-band, waarom, ervaring, contact, footer) at 390, 768 and 1440 px into `/private/tmp/claude-501/s/688320476069/scratchpad/parity/before/`. Also open the mobile menu at 390 and screenshot it. Stop the preview and release the slot.

### Task 2: Checks first (RED)

**Files:** Modify `scripts/check-seo.mjs`.

- [ ] Add checks: `no-bootstrap` (package.json deps contain no `bootstrap`, and the built HTML/CSS/JS contain no `bootstrap` string), `no-external-hosts` (the built `index.html` has no `https?://` in any `src=`/`href=` of `<link>`/`<script>`/`<img>`, except `<a href>`, canonical, og/twitter meta and JSON-LD), `css-inlined` (no `<link rel="stylesheet">`, at least one `<style>` in `<head>`), `fonts-self-hosted` (`dist/fonts/` has the Montserrat and Inter woff2, and there is a `<link rel="preload" as="font" type="font/woff2" crossorigin>` for Montserrat).
- [ ] Build and run `npm run check:seo` → the 4 new checks FAIL. Commit: "Checks: geen Bootstrap, geen externe hosts, CSS inline, eigen fonts".

### Task 3: Self-hosted fonts

**Files:** Create `public/fonts/montserrat-latin.woff2`, `public/fonts/inter-latin.woff2` (variable, latin subset; plus `montserrat-italic-latin.woff2` only if italic is actually used on the page). Create `scss/_fonts.scss`. Modify `index.html` head (remove the Google Fonts link and preconnects, add the preload).

- [ ] Download the latin variable woff2 files once from Google Fonts' CSS2 API (`curl` with a modern browser User-Agent; take the `/* latin */` block's URL) into `public/fonts/`. Add `@font-face` with `font-display: swap` and the matching `unicode-range` and weight range.
- [ ] `fonts-self-hosted` PASS. Commit.

### Task 4: Markup and SCSS rewrite with own classes

**Files:** Modify `index.html` (body markup), all `scss/*.scss` (rename or rewrite per block; delete dead partials such as portfolio/team if unused), `scss/agency.scss`, `src/main.js` (drop the Bootstrap import and `window.bootstrap`), `js/agency.js` (own menu toggle; drop the modal and Bootstrap code), `package.json` + `package-lock.json` (`npm uninstall bootstrap`).

- [ ] Replace every Bootstrap class (container, row, col-*, d-*, text-*, ms-auto, mb-*, btn*, form-*, navbar*, nav-*, collapse, list-inline*, fixed-top, visually-hidden, align-items-*) with own block classes, plus a minimal own reset/base: box-sizing, body margin, img max-width, a `.sr-only` utility, and the button and field styles the page used from Bootstrap.
- [ ] The mobile menu toggle in `js/agency.js` meets Review Focus 1.
- [ ] `no-bootstrap` PASS; all earlier checks still PASS. Commit: "Site zonder Bootstrap: eigen classes, layout en menu".

### Task 5: Inline CSS at build

**Files:** Create `vite.config.js`.

- [ ] Plugin `inlineCss()` with `apply: 'build'`, `enforce: 'post'`. In `generateBundle`, for each `.css` asset referenced from `index.html`: put its source in a `<style>` before `</head>`, remove the `<link rel="stylesheet">`, and delete the asset from the bundle. Keep the url() asset references working (they are absolute `/assets/...`).
- [ ] `css-inlined` and `no-external-hosts` PASS. Commit.

### Task 6: Parity, behaviour, speed

- [ ] Request the `browser` slot. Take the same screenshots as Task 1 into `parity/after/`, compare each pair side by side, and fix every drift (back to Task 4 files). Test the menu (Review Focus 1), shrink on scroll, and the form: intercept the submit with a `fetch`/form-submit override via `evaluate_script`, so nothing is sent. Check no-JS readability by disabling JS with an `initScript` that is impossible to bypass, or by checking the markup reasoning. Console has no errors.
- [ ] Lighthouse mobile and desktop on the preview, plus a DevTools trace (mobile, Slow 4G, 4× CPU). Record LCP. Release the slot.
- [ ] Request the `ci` slot: `npm run build && npm run check:seo` → all PASS. Release it. Commit `dist/` as well — "Nameting zonder Bootstrap; dist opnieuw gebouwd".
