# Nulmeting schmoller.nl — 2026-12-10

## Lighthouse (live, https://schmoller.nl/)

| | Mobile | Desktop |
|---|---|---|
| Accessibility | 91 | 91 |
| Best Practices | 100 | 100 |
| SEO | 100 | 100 |
| Agentic Browsing | 100 | 100 |

Failing audits (both devices):
- `color-contrast` — 23 nodes. Green tags (#1a9a49 on #edfaf2, 3.39:1), "CASE STUDY" label (3.64:1), "EERDERE ERVARING" grid label (#9ca3af on white, 2.53:1). Needs 4.5:1.
- `landmark-one-main` — no `<main>` element.
- `target-size` — footer contact links are 16px high with 22.8px spacing (need 24px).

Lighthouse SEO 100 only means the basics are present (title, description, crawlable, lang).
It does not check structured data, share image, sitemap or content fit.

## Performance (DevTools trace, mobile, Slow 4G, 4× CPU)

- LCP 3.04 s (target < 2.5 s): TTFB 564 ms + render delay 2,479 ms. CLS 0.03 (good). No CrUX field data (too little traffic).
- Render-blocking: `index-*.css` 325 kB raw (Bootstrap full + all of Font Awesome), 1.66 s download; Google Fonts CSS 0.6 s. Est. saving 577 ms.
- Font Awesome woff2 fonts (solid 115 kB, brands 110 kB) use `font-display: block` → invisible icons up to 3 s. Only 7 icons are used (6 solid, 1 brand: LinkedIn).
- Images: `header.jpg` 245 kB (WebP/AVIF would save ~149 kB), `map-image.png` 364 kB (contact background), `edition.png` 238 kB.
- Cache: GitHub Pages serves `max-age=600`; cannot be changed on GitHub Pages (hashed assets would allow a year).

## SERP snapshot (WebSearch, US-based index → indicative only)

- "maatwerksoftware mkb": results are glossaries (Lenovo), trade press (Computable, MT Sprout), buyer guides (techsy.io "maatwerksoftware inkoop gids"), agencies (Innowise, ITR Connect), directories (telefoonboek.nl). schmoller.nl not in top results.
- "maatwerk software laten maken": Brixxs ("Waarom maatwerksoftware laten ontwikkelen als ondernemer?" + FAQ pages), Innowise (guide incl. "wat het kost"), Salesforce guide, Fiverr. Winners have explanatory content: when is maatwerk worth it, cost, process, code ownership, FAQ.
- "Schmoller Agile Development" (exact brand): zero results about the business → weak entity presence; AI assistants have little to cite.

## GEO observations

- Content is in the static HTML (curl finds "Webapplicaties en portalen") → readable for AI crawlers without JS. Good.
- No structured data, no llms.txt, no robots.txt/sitemap → crawlers and assistants have no machine-readable facts (who, what, where, contact).
- Plain-text facts present: owner (Niek Schmoller), since 2007, 19 years experience, three services, five-step process, email/phone, LinkedIn `https://www.linkedin.com/in/niekschmoller/`.
- Missing for citations: location/region (no city stated), prices or indications, FAQ-style answers ("wat kost maatwerksoftware", "hoe lang duurt het"), third-party mentions (directories, KvK-listing, reviews).
- og:image 404 → shares on LinkedIn/WhatsApp show no picture.

## Fix candidates for Task 6 (no copy/design change)

1. Add `<main>` around the sections (landmark).
2. Darken tag/label colours to ≥ 4.5:1, same hue.
3. Footer contact links: line-height/padding so targets ≥ 24px.
4. Replace Font Awesome (CSS + 3 fonts) with 7 inline SVG icons → removes ~100 kB CSS + 225 kB fonts and the 3 s icon block.
5. Serve header photo as WebP (with JPG fallback via `<picture>`); compress map-image/edition.
