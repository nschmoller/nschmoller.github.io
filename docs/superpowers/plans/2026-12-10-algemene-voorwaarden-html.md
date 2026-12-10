# Algemene voorwaarden als HTML-pagina Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** `/algemene-voorwaarden/` als HTML-pagina die bij elke build uit `content/algemene-voorwaarden.md` wordt gemaakt, een `npm run av:pdf` voor de PDF, en een instructie in work-os.

**Architecture:** Een eigen parser (`scripts/av/parse.mjs`) zet het vaste Markdown-formaat om in een datastructuur en HTML. Een Vite-plugin vult daarmee het paginasjabloon `algemene-voorwaarden/index.html` (dev én build) en laat de build falen als de PDF van de huidige versie ontbreekt. Vite bouwt twee pagina's; de bestaande `inlineCss`-plugin inlinet CSS in beide.

**Tech Stack:** Vite 8, Sass, Node 20 (`node:test`, geen nieuwe dependencies), pandoc + LaTeX lokaal voor de PDF.

**Spec:** `docs/superpowers/specs/2026-12-10-algemene-voorwaarden-html-design.md`

## Global Constraints

- Geen nieuwe npm-dependencies.
- De tekst van de voorwaarden niet wijzigen; `content/algemene-voorwaarden.md` is de enige bron.
- `public/algemene-voorwaarden-v1.0.pdf` niet aanpassen of opnieuw genereren; de URL blijft werken.
- Geen versienummer hard in HTML/llms.txt/sitemap behalve wat uit de Markdown komt (de enige versiebron is regel `*Versie: X | datum*`).
- Ankers: `artikel-<n>` per artikel, `artikel-<n>-<m>` per lid.
- Elke wijziging visueel controleren via DevTools MCP (desktop + mobiel 375px), geen console-errors (AGENTS.md); `browser`-slot nemen en vrijgeven.
- Decisions die een reviewer kan betwisten: in de Decisions-tabel van de spec.

## Review Focus

1. Markdown uit Google Drive met `\r\n`-regeleinden of spaties aan regeleinde → moet identiek renderen.
2. Tekst met `&`, `<`, `>` of `"` (bijv. "API's", "€") → correct ge-escaped, geen kapotte HTML.
3. Tikfout in nummering (lid `4.8` onder Artikel 5, of een regel die in geen patroon past) → build faalt met regelnummer in de melding, niet stil verkeerd.
4. Versie in Markdown verhoogd zonder PDF → `npm run build` faalt met melding die `npm run av:pdf` noemt.
5. Markdown wijzigen terwijl `npm run dev` draait → pagina herlaadt met de nieuwe tekst.

---

### Task 1: Parser en renderer

**Files:**
- Create: `scripts/av/parse.mjs`
- Test: `scripts/av/parse.test.mjs`
- Modify: `package.json` (script `"test": "node --test scripts/"`)

**Interfaces:**
- Produces:
  - `parseAv(markdown: string) -> { title, subtitle, version, date, intro, articles: [{ number: int, title, clauses: [{ number: string /* "4.2" */, text, items: [{ letter, text }] }] }] }`
  - `renderArticles(doc) -> string` (HTML: `<nav class="av-toc">` + `<section class="av-article" id="artikel-N">` met `<h2>`, per lid `<p id="artikel-N-M"><a class="av-clause-nr" href="#artikel-N-M">N.M</a> tekst</p>`, items als `<ol class="av-items" type="a">`)
  - `escapeHtml(s: string) -> string`

Formaat (regel voor regel, na `\r` en trailing whitespace strippen; lege regels en `---` genegeerd):
`# titel`, `## subtitel`, `*Versie: X | datum*`, intro-alinea(s) vóór het eerste artikel, `### Artikel N - Titel` (N oplopend vanaf 1), `N.M tekst` (N = huidig artikel, M oplopend vanaf 1), `x) tekst` (alleen na een lid). Alles anders: `throw new Error(\`algemene-voorwaarden.md regel ${lineNo}: ${reden}\`)`.

- [ ] **Step 1: Write failing tests** in `scripts/av/parse.test.mjs`:
  - `parses the real file`: `parseAv(readFileSync('content/algemene-voorwaarden.md'))` → `version === '1.0'`, `date === '14-3-2024'`, `articles.length === 15`, `articles[0].clauses[0].items.length === 6`, `articles[14].title === 'Slotbepalingen'`, `articles[3].clauses.length === 7`.
  - `handles CRLF and trailing spaces`: zelfde bestand met `\n`→`\r\n` en `'  '` voor elke newline → `deepEqual` met de gewone parse.
  - `rejects clause under wrong article`: fixture met `4.8 …` onder `### Artikel 5 - X` → throws `/regel \d+/`.
  - `rejects unknown line`: fixture met `**vet**` als regel → throws `/regel \d+/`.
  - `rejects missing version line` → throws `/Versie/`.
  - `escapes html`: lid met `A & B <c>` → `renderArticles` bevat `A &amp; B &lt;c&gt;`.
  - `renders anchors`: render van het echte bestand bevat `id="artikel-4"` en `id="artikel-4-2"` en `href="#artikel-15"` in de toc.
- [ ] **Step 2:** `npm test` → FAIL (module not found).
- [ ] **Step 3:** Implement `parse.mjs`.
- [ ] **Step 4:** `npm test` → alle tests PASS.
- [ ] **Step 5:** Commit `AV-parser en renderer met tests`.

### Task 2: Pagina, Vite-plugin, styling en links

**Files:**
- Create: `algemene-voorwaarden/index.html` (sjabloon), `scripts/av/vite-plugin.mjs`, `scss/_legal.scss`, `src/legal.js`
- Modify: `vite.config.js`, `scss/agency.scss` (of aparte entry, zie stap 3), `index.html:568,575`, `public/sitemap.xml`, `public/llms.txt:35`, `scripts/check-seo.mjs`
- Test: `scripts/av/vite-plugin.test.mjs`, `scripts/check-seo.mjs` (nieuwe checks)

**Interfaces:**
- Consumes: `parseAv`, `renderArticles`, `escapeHtml` (Task 1)
- Produces: `algemeneVoorwaarden({ source = 'content/algemene-voorwaarden.md', publicDir = 'public' }) -> VitePlugin`; `pdfPath(version) -> 'algemene-voorwaarden-v' + version + '.pdf'` (geëxporteerd, ook gebruikt in Task 3)

Sjabloon-placeholders (HTML-commentaar, door de plugin vervangen in `transformIndexHtml` alleen voor dit sjabloon): `<!--av:version-->`, `<!--av:date-->`, `<!--av:pdf-->` (href, `/algemene-voorwaarden-v1.0.pdf`), `<!--av:intro-->`, `<!--av:articles-->`. Een placeholder die na vervangen overblijft → error.

Pagina-opbouw: compacte kop (logo-light op donkere balk, link naar `/`; link "← Terug naar schmoller.nl"), `<main>` met `h1` "Algemene Voorwaarden", meta-regel "Schmoller Agile Development · Versie X · datum", knop "Download PDF" (`download`-attribuut niet nodig), intro, toc, artikelen, daarna de site-footer van `index.html` gekopieerd met links naar `/#aanbod` enz. (geen `js-scroll-trigger`; `#page-top` blijft). Leesbreedte max ~72ch, Inter voor tekst, Montserrat voor koppen, kleuren uit `_variables.scss`. Head: eigen `<title>Algemene Voorwaarden – Schmoller Agile Development</title>`, description, `canonical https://schmoller.nl/algemene-voorwaarden/`, favicons, font-preload zoals home; geen JSON-LD nodig.

- [ ] **Step 1: Write failing tests** in `scripts/av/vite-plugin.test.mjs`:
  - `fills template`: plugin.`transformIndexHtml(template, { filename: …/algemene-voorwaarden/index.html })` → bevat `Versie 1.0`, `href="/algemene-voorwaarden-v1.0.pdf"`, `id="artikel-15"`, geen `<!--av:`.
  - `leaves other pages alone`: zelfde aanroep met `index.html` → output === input.
  - `fails without pdf`: `algemeneVoorwaarden({ publicDir: <lege tmp-dir> }).buildStart()` → rejects/throws met `/npm run av:pdf/`.
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** Implement plugin: `buildStart` checkt PDF in `publicDir` en `addWatchFile(source)`; `configureServer` herlaadt (`server.ws.send({ type: 'full-reload' })`) bij wijziging van `source`; `transformIndexHtml` vult sjabloon. In `vite.config.js`: plugin toevoegen, `build.rollupOptions.input = { main: 'index.html', av: 'algemene-voorwaarden/index.html' }`, en `inlineCss` zo aanpassen dat het voor élke HTML-asset de eigen CSS-link inlinet (nu zoekt het alleen `index.html`). Styling: `src/legal.js` importeert een entry die `variables`, `fonts`, `base`, `global`, `footer` en `legal` gebruikt (niet de home-secties), zodat de AV-pagina geen home-CSS laadt; plus `js/agency.js` alleen als dat `data-year` vult (anders een regel inline).
- [ ] **Step 4:** Links en vindbaarheid: beide footer-links in `index.html` → `href="/algemene-voorwaarden/"` met tekst "Algemene Voorwaarden" (zonder versie); `sitemap.xml`: PDF-entry vervangen door `https://schmoller.nl/algemene-voorwaarden/` (lastmod 2026-12-10); `llms.txt:35` → `[Algemene Voorwaarden](https://schmoller.nl/algemene-voorwaarden/)`.
- [ ] **Step 5:** `check-seo.mjs`: footer-check verwacht `/algemene-voorwaarden/` i.p.v. de PDF-URL; nieuwe checks `av-page` (dist/algemene-voorwaarden/index.html bestaat, canonical klopt, `<style>` in head, geen `<link rel="stylesheet">`, 15× `class="av-article"`, de PDF-href bestaat in dist) en `av-in-sitemap`.
- [ ] **Step 6:** `npm test` → PASS.
- [ ] **Step 7:** Visuele check: `browser`-slot, `npm run dev`, `/algemene-voorwaarden/` en home op 1280px en 375px: kop, toc, artikelen, anker `#artikel-10-2` springt goed (niet onder vaste balk), PDF-knop werkt, footer-links naar home-secties werken, geen console-errors. Ook: wijzig tijdelijk een woord in de Markdown → pagina herlaadt (Review Focus 5), terugzetten. Slot vrijgeven.
- [ ] **Step 8:** Commit `AV-pagina uit Markdown, footer/sitemap/llms naar HTML-pagina`.

### Task 3: PDF-script

**Files:**
- Create: `scripts/av/pdf.mjs`
- Modify: `package.json` (`"av:pdf": "node scripts/av/pdf.mjs"`)

**Interfaces:**
- Consumes: `parseAv` (Task 1), `pdfPath` (Task 2)

- [ ] **Step 1:** Implement: leest versie via `parseAv`, doel `public/` + `pdfPath(version)`; bestaat het → exit 1 met "PDF voor versie X bestaat al; verhoog de versie in content/algemene-voorwaarden.md". Anders `pandoc content/algemene-voorwaarden.md -f markdown+hard_line_breaks -o <doel>` via `execFileSync` (geen shell), met opties die de opmaak van v1.0 benaderen (marges/lettertype: vergelijk met `pdftotext -layout` en een render van pagina 1). Ontbrekende pandoc → duidelijke melding.
- [ ] **Step 2:** Verifiëren: `npm run av:pdf` → weigert (v1.0 bestaat). Daarna in een tijdelijke kopie met versie `9.9`: script genereert `algemene-voorwaarden-v9.9.pdf`; `pdftotext` daarvan bevat "Artikel 15 - Slotbepalingen" en elk lid op een eigen regel; visueel naast v1.0 vergelijkbaar. Tijdelijke bestanden verwijderen, `git status` schoon behalve het script.
- [ ] **Step 3:** Commit `npm run av:pdf voor nieuwe AV-versies`.

### Task 4: Instructie in work-os

**Files:**
- Modify: `/Users/nschmoller/personal/work-os/CLAUDE.md` (nieuwe sectie na "Routing: waar hoort wat")

- [ ] **Step 1:** Sectie `## Algemene voorwaarden (schmoller.nl)` met: bron = `~/projects/schmoller-ad/nschmoller.github.io/content/algemene-voorwaarden.md` (de Google Drive-kopie is verouderd); HTML op https://schmoller.nl/algemene-voorwaarden/ volgt automatisch bij elke build; stappen voor een nieuwe versie: (1) tekst aanpassen, (2) versie en datum op de `*Versie: … | …*`-regel ophogen, (3) `npm run av:pdf`, (4) `npm run build` (faalt als de PDF ontbreekt), (5) committen en pushen via de site-repo; oude PDF's blijven staan (al verstuurd); bestaande klanten ≥ 30 dagen vooraf informeren (art. 15.2); in offertes linken naar de PDF van de geldende versie.
- [ ] **Step 2:** Commit in work-os: `docs: instructie algemene voorwaarden (bron in site-repo)` (alleen dat bestand; niets anders in work-os aanraken).

### Task 5: Volledige verificatie

- [ ] **Step 1:** `ci`-slot; `npm test && npm run build && npm run check:seo` → alles PASS; slot vrijgeven.
- [ ] **Step 2:** `dist/` opnieuw gebouwd committen (repo commit dist), commit `dist opnieuw gebouwd`.
