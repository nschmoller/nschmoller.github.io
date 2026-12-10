# schmoller.nl without Bootstrap or external runtime dependencies — design

Date: 2026-12-10 · Branch: `001-seo-geo-analysis` (round 2 of the SEO/speed feature) · Size: small project (short design)

## Intent

Faster first paint, so LCP is under 1 s on real connections and as low as possible in
Lighthouse's throttled mobile test (target ≈ 1.1 s; the HTML alone takes ~0.56 s there).
The site ships nothing from other servers and no third-party code.

## Goals

- Remove Bootstrap (CSS and JS) and the Google Fonts dependency.
- Rewrite the markup with Schmoller's own class names (Niek chose this over keeping Bootstrap class names).
- Inline all CSS into `index.html`, so there are no render-blocking requests.
- Self-host Montserrat and Inter as latin-subset variable woff2 in `public/fonts/`.
  Preload the masthead font and use `font-display: swap`.
- The page looks and behaves the same at 390, 768 and 1440 px: masthead, sections, navbar
  shrink on scroll, mobile menu, smooth scroll, active nav link, contact form and its status messages.

## Non-goals / anti-goals

- No redesign or copy changes. A visible layout difference compared with the current site is a bug.
- No new npm packages. Vite and Sass stay as build-only tools.
- Do not break the contact form (Buildroom endpoint, time-on-page field, no-JS notice).

## Approaches (picked: 2)

1. Keep Bootstrap class names and replace what's behind them. Least churn.
2. **Rewrite with own class names** — picked by Niek: cleaner markup to build on.

## How

- New class scheme: block-style names per section (`site-nav`, `hero`, `section`, `grid`,
  `card`, `btn`, `field` …). Each SCSS partial owns one block. Dead template CSS goes
  (portfolio modal, team, unused `agency.min.js` reference if unused).
- Layout uses CSS grid/flex instead of Bootstrap's grid. Breakpoints are 768 and 992 px, the
  same as the current `md`/`lg`.
- Mobile menu: a `<button aria-expanded aria-controls>` toggles a class with a height
  transition. It closes on link click and on Escape. About 20 lines in `js/agency.js`;
  `window.bootstrap` goes away.
- `visually-hidden` becomes our own `.sr-only` utility.
- Inline CSS: a small Vite plugin in `vite.config.js` (no dependency). On build it replaces
  the stylesheet `<link>` with a `<style>` block. Dev keeps the normal link.
- Fonts: `@font-face` in SCSS pointing to `/fonts/*.woff2`, plus `<link rel=preload>` for
  Montserrat. Remove the googleapis/gstatic preconnects.

## Verification

- `npm run check:seo` gains checks: no `bootstrap` in package.json or the built output, no
  `<link rel="stylesheet">` and no external hosts in the built HTML, fonts preloaded and served from `/fonts/`.
- Visual parity: screenshots of the current build and the new build at 390, 768 and 1440 px,
  per section, compared side by side. Mobile menu opened and closed and tested by click.
  Contact form submit is tested against an intercepted request; nothing is sent for real.
- Lighthouse mobile and desktop, plus a DevTools trace (Slow 4G, 4× CPU), before and after.
- Full `npm run build` under the ci slot.
