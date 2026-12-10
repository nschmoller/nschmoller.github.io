# Buildroom landing page on schmoller.nl — design

Feature 002-buildroom-landing. Builds on 001-seo-geo-analysis (no-Bootstrap rewrite,
new footer, `npm run check:seo`), already in master.

## Intent

Buildroom's marketing page lives in the Rails app at https://buildroom.schmoller.nl/
(`home#show`, signed out; `/nl` and `/en` fix the language). Move it to a static page
on schmoller.nl so that:

- it gets schmoller.nl's speed (CSS inlined, self-hosted fonts, no external
  requests, mobile LCP ~0.85s) instead of Rails with 8 stylesheets and ~15 scripts;
- its search ranking builds up on the main domain instead of a subdomain.

buildroom.schmoller.nl becomes only the client portal.

## Goals

- `https://schmoller.nl/buildroom/` (Dutch) and `https://schmoller.nl/en/buildroom/`
  (English) with the full content of the current landing page: hero with the example
  proposal, the five steps each with an example screen, the comparison table, the AI
  block and the closing call to action.
- The look matches schmoller.nl (nav, footer, fonts, navy/green), while the example
  screens and the Buildroom logo keep Buildroom's own design (navy `#1d4e89`, its grays
  and badges): they are screens *from* Buildroom.
- Every link to "Buildroom as a product" on schmoller.nl points to the new page; the
  sitemap, `llms.txt` and structured data know about it.
- Signed-out visitors to the portal end up where they belong (see Buildroom changes).

## Non-goals

- No change to Buildroom's portal itself, its contact form or its emails.
- No Cloudflare (or other proxy) in front of Buildroom: decided against earlier —
  little speed gain, and client data would pass through a US processor.
- The rest of schmoller.nl stays Dutch-only; the English page is the only English page.
- No new page copy: section text comes word for word from Buildroom's locale files
  (nl/en). Exceptions, all short labels: the page titles (D14), "Inloggen"/"Log in",
  and the English nav/footer labels (D15).

## Anti-goals

- The new page must not slow schmoller.nl down: no external requests, CSS inlined,
  no JS beyond the existing `src/main.js`.
- Signed-in clients must never be bounced away from their projects (no cached 301 on
  the portal root).

## Approved mockup (the visual spec)

The approved Dutch page is the uncommitted mockup in this worktree:
`buildroom/index.html`, `scss/_buildroom.scss`, `img/buildroom/harbour-{home,booking}-nl.webp`,
plus nav/masthead edits in `index.html`, `scss/_navbar.scss`, `scss/_masthead.scss`.
Approved by the user on 2026-12-10 after five rounds of comments:

1. Hero on schmoller.nl's dark navy, a white "Buildroom" chip with the navy Buildroom
   mark, h1, lead, green "Neem contact op", "Buildroom is een product van Schmoller
   Agile Development", and the labelled example proposal (with the two Harbour
   screenshots) on the right.
2. Five steps in the original layout: every step text (number, title, text) on the
   left, its example screen on the right from 64rem; stacked on smaller screens; the
   numbers line up in one column. No zigzag.
3. Example screens styled as in Buildroom (ported from Buildroom's `04-components.css`
   and `00-tokens.css`), scoped under `.example-frame` so nothing leaks into the site.
4. Comparison table on a light band; on phones each row becomes a card.
5. "Sneller door AI…" as a full-width dark navy band (as the hero), white heading with
   a short green rule.
6. "Heb je een idee voor software?" as a contained rounded box in Buildroom navy with
   a white button.
7. Spacing of the last blocks tighter than the site's default 150px section padding.
8. Nav on both pages: Aanbod · Werkwijze · Ervaring · Contact │ ▣ Buildroom — Buildroom
   in its own group after a short divider, with its mark; on the Buildroom page it is
   the current page and followed by an "Inloggen" button
   (`https://buildroom.schmoller.nl/session/new`). On phones the group sits under a
   thin line in the menu.
9. On phones and tablets (<992px) the nav shows the logo from the start on every page;
   the homepage's large masthead logo is hidden there (it would repeat it). Desktop
   keeps the masthead-to-nav logo hand-off.
10. The Buildroom page has no green availability topbar.

## Pages and links on schmoller.nl

| Where | Now | New |
|---|---|---|
| Nav (both pages) | — | "Buildroom" → `/buildroom/` (own group, see 8) |
| Topbar "Nieuw: Buildroom…" + "Zo werkt het" | `#werkwijze` | `/buildroom/` |
| Werkwijze "Meer over Buildroom, met een voorbeeldproject →" | `https://buildroom.schmoller.nl/` | `/buildroom/` |
| Footer "Voor klanten: Buildroom klantportaal" | `https://buildroom.schmoller.nl/` | unchanged (it is the portal); add "Over Buildroom" → `/buildroom/` |
| `llms.txt` Buildroom link | `https://buildroom.schmoller.nl/` | `https://schmoller.nl/buildroom/` |

The homepage's short five-step "Zo houd je controle over je software" section stays
as a teaser (user's choice).

### Dutch page `/buildroom/`

- CTAs "Neem contact op" → `/#contact` (schmoller.nl's own form, which already posts
  to Buildroom's `/contact_requests`).
- `<head>`: title "Buildroom: controle over je maatwerksoftware · Schmoller Agile
  Development", meta description from `home.landing.meta_description` (nl),
  canonical `https://schmoller.nl/buildroom/`, `hreflang` nl / en / x-default (→ nl),
  OG/Twitter tags like the homepage (`og:image` = the existing `og-image.jpg`),
  `og:locale` nl_NL.
- JSON-LD: a `WebPage` (`inLanguage` nl, `isPartOf` the site's `WebSite`, `about` the
  existing `Organization` `@id`) plus a `BreadcrumbList` (Home › Buildroom). No
  `SoftwareApplication`: Buildroom is not sold as a standalone product.

### English page `/en/buildroom/`

Same layout and components, copy from Buildroom's `en` locale, `<html lang="en">`,
English Harbour screenshots (`harbour-{home,booking}-en.webp`).

- Nav: the section links point to Dutch content, so the English page gets a short nav:
  logo → `/`, "Contact" → Buildroom's English contact form (same target as the CTAs,
  D9), │ ▣ Buildroom (current), "Log in".
- A language switch NL / EN in the nav on both Buildroom pages (plain links).
- CTAs "Get in touch" → Buildroom's existing English form
  `https://buildroom.schmoller.nl/contact?lang=en&topic=project` (schmoller.nl's form is
  Dutch).
- Footer: same structure, labels translated (D15). Links that lead to Dutch content
  (homepage sections, the Dutch terms PDF) stay as they are.
- `<head>`: title "Buildroom: control over your custom software · Schmoller Agile
  Development" (D14), description from the `en` locale, canonical
  `https://schmoller.nl/en/buildroom/`, the same hreflang set, `og:locale` en_GB.

## Build changes

- `vite.config.js`: add `buildroom/index.html` and `en/buildroom/index.html` as
  `build.rollupOptions.input` entries next to `index.html`.
- The `inlineCss` plugin currently inlines CSS only into `index.html` and then deletes
  the CSS file. Change it to inline into every emitted HTML page that links a CSS
  asset, and delete the CSS asset only after all pages are processed.
- CSS weight: the Buildroom styles (~800 lines of SCSS) would otherwise be inlined into
  the homepage too. Split them into their own entry (e.g. `scss/buildroom.scss` that
  `@use`s the shared partials, loaded from a small `src/buildroom.js` entry), so the
  homepage's inline CSS does not grow beyond the nav additions. Exact mechanism is the
  builder's call; the requirement is: homepage inline CSS grows by at most a few KB.

## SEO / GEO

- `public/sitemap.xml`: add both URLs, with `xhtml:link` hreflang alternates.
- `public/llms.txt`: Buildroom link → `https://schmoller.nl/buildroom/`, plus a line
  for the English page.
- `scripts/check-seo.mjs`: extend the checks to the two new pages (title, description,
  canonical, hreflang trio, OG tags, JSON-LD parses, no external requests, CSS inlined),
  and update the allowed-links list (`https://buildroom.schmoller.nl/` is still allowed
  in the footer; `/buildroom/` is new).

## Buildroom changes (separate repo)

Not part of this feature: a separate Buildroom feature, started from the control room,
builds this after 002 is merged and pushed (D16). Listed here so that feature has the spec.

In `/Users/nschmoller/personal/buildroom` (`HomeController#show`, `config/routes.rb`):

- `/` signed out → **302** to the login page (`new_session_path`). Not a 301: signed-in
  clients use the same `/`, and browsers cache a 301 forever.
- `/nl` → **301** to `https://schmoller.nl/buildroom/`; `/en` → **301** to
  `https://schmoller.nl/en/buildroom/` (signed in or not: these URLs are only the
  landing page).
- Login page: a small "Wat is Buildroom?" / "What is Buildroom?" link to the matching
  schmoller.nl page.
- Everything else in Buildroom that sends a signed-out visitor to the landing page
  must point at schmoller.nl instead: the brand link in `layouts/_site_header` (signed
  out → `https://schmoller.nl/buildroom/`), the "home" button on
  `contact_confirmations/show` (→ the matching-language schmoller.nl page), and
  `LocalesController`'s use of `landing_path`. The contact form itself is unchanged.
- The landing views (`home/landing*`) and their locale keys and images can be removed
  afterwards, or in the same change.

**Order:** the Buildroom redirects may only go live after schmoller.nl's new pages are
live, or `/nl` and `/en` point at a 404.

## Decisions

| # | Question | Options | Decision | Why | Easy to reverse? |
|---|---|---|---|---|---|
| D1 | Languages | NL only / NL + EN | NL + EN (`/buildroom/`, `/en/buildroom/`) | User's choice; English copy exists; keeps `/en` links working | Yes |
| D2 | Signed-out portal root | 302 to login / 302 to new page | 302 to login, with a "Wat is Buildroom?" link | User's choice: clients with an expired session go straight to logging in | Yes |
| D3 | Redirect status codes | 301 everywhere / 302 root + 301 `/nl` `/en` | 302 root, 301 `/nl` `/en` | A cached 301 on `/` would bounce signed-in clients | Yes |
| D4 | Homepage five-step section | Keep / shrink to teaser | Keep, link to `/buildroom/` | User's choice | Yes |
| D5 | Look | schmoller.nl style / 1:1 Buildroom | schmoller.nl style, examples and logo in Buildroom's own design | User's choice after mockup rounds | Yes |
| D6 | Nav placement | Between section links / own group | Own group after a divider, with mark | User's comment: it is not a page section | Yes |
| D7 | Mobile header | Logo fades in on scroll / logo from the start | From the start (<992px); masthead logo hidden there | User's comment; masthead logo would repeat it | Yes |
| D8 | Dutch CTA target | Buildroom `/contact` / schmoller.nl `#contact` | `/#contact` | One form on the main domain; it already posts to Buildroom | Yes |
| D9 | English CTA target | Dutch form / Buildroom English form / mailto | Buildroom's English contact form | schmoller.nl's form is Dutch; Buildroom's is bilingual and stays | Yes |
| D10 | English nav | Full Dutch nav / short English nav | Short English nav (logo, Contact, Buildroom, Log in) | The section links lead to Dutch content | Yes |
| D11 | CSS split | One bundle / separate Buildroom stylesheet | Separate entry | Keeps the homepage's inlined CSS (and LCP) unchanged | Yes |
| D12 | OG image | New Buildroom image / reuse `og-image.jpg` | Reuse | No new asset needed; can add one later | Yes |
| D14 | Page titles | Locale title only / prefix "Buildroom:" | Prefix "Buildroom:" on both NL and EN titles | The brand name in the title is the point of moving the page for search | Yes |
| D15 | English nav/footer labels | Leave Dutch / translate | Translate the short labels myself (no new body copy) | An English page with a Dutch footer looks broken; labels are trivial | Yes |
| D16 | Who builds the Buildroom change | This session / separate Buildroom feature | Separate feature from the control room, after 002 is live | User's choice; its own repo, tests and deploy order | Yes |
| D13 | Structured data | `SoftwareApplication` / `WebPage` + breadcrumb | `WebPage` + `BreadcrumbList` | Buildroom is not sold on its own | Yes |
| D17 | NL meta description | Locale text (166 chars) / trimmed | "…je ziet elk onderdeel vóór de bouw en krijgt…" (153 chars) | Google cuts off around 160 chars; meaning unchanged, body copy untouched | No |
| D18 | CSS entry file name | `scss/buildroom.scss` / `scss/buildroom-page.scss` | `buildroom-page.scss` | Sass resolved `@use "buildroom"` to the entry itself (module loop) | No |
| D19 | Language switch look | Flags / text links | Plain "NL EN" text links after the Buildroom group, current one white and bold, other dimmed | Flags mean countries, not languages; smallest thing that fits the nav | No |
| D20 | English nav/footer labels (D15) | — | Nav: Contact, Buildroom, NL/EN, Log in; toggle "Open menu". Footer: Navigation, Services/How I work/Experience/FAQ each with "(Dutch)" and `hreflang="nl"`, Contact, For clients, About Buildroom, Buildroom client portal, Terms and conditions (Dutch), Back to top; blurb "Custom software for small and medium-sized businesses. Based in Enschede, working across the Netherlands."; "Enschede, the Netherlands" | Tells English visitors which links go to Dutch content | No |
| D21 | English footer "Contact" | `/#contact` (Dutch form) / Buildroom's English form | English form, same as nav and CTAs | One contact target per page; the plan's check forbids `/#contact` on the English page | No |
| D22 | After rebasing onto master (003 terms page) | — | Buildroom pages link `scss/buildroom-page.scss` in `<head>` like the other pages (master's convention, its `css-linked-in-source-head` check now covers them); footers link `/algemene-voorwaarden/` instead of the old PDF (EN: "Terms and conditions (Dutch)"); the terms page footer gets "Over Buildroom" like the homepage | Keeps all four pages' footers and CSS loading consistent | No |

## Verification

- `npm run build` then `npm run check:seo`: all checks green, including the new pages.
- DevTools on the dev server: both pages and the homepage at 1440, 1000 and 375px,
  no horizontal scroll, no console errors, nav on one line, mobile menu works.
- Lighthouse (mobile) on the built `/buildroom/`: performance comparable to the
  homepage (LCP target ≤ ~1s), a11y 100, SEO 100. Homepage scores unchanged.
- (Buildroom feature) After its change is live: `curl -I` on `buildroom.schmoller.nl/` (302 →
  login when signed out), `/nl` and `/en` (301 → the new pages).


### Results (2026-12-10)

- `npm run build && npm run check:seo`: 62/62 pass.
- DevTools: 1440px (EN), 1000px (NL, nav on one line, tight), 375px all three pages: no horizontal scroll, logo in mobile header, mobile menu shows the Buildroom group, NL/EN and Log in under the divider; no console errors.
- JS off (`.js` removed) on `/buildroom/` at 375px: menu open in the flow, nothing overlaps.
- Lighthouse mobile (preview build): `/`, `/buildroom/`, `/en/buildroom/` all 100 accessibility, best practices, SEO. Trace on `/buildroom/`: LCP 78 ms unthrottled, CLS 0, no render-blocking CSS. Only hint: the 960px screenshots could save ~85 kB with smaller variants.
- Review minors fixed after review (user: "fix the minor issues"): 480w screenshot variants with `srcset`/`sizes` (phones load ~14–19 kB instead of ~39–55 kB per image); `og:locale:alternate` on both pages; hero top padding 48px when JS is off on phones; stale MOCKUP comment removed; `buildroom-assets-exist` now also requires both screenshots with 480w/960w; redundant `buildroom-built` check dropped. 63/63 pass.

## Left to the builder

- Exact file layout of the English page and the shared partial structure (the site has
  no templating; duplicated nav/footer markup across three HTML files is acceptable).
- How the `inlineCss` plugin is generalised, within the requirement above.
- Copying the English Harbour screenshots from Buildroom's `app/assets/images/landing/`.
