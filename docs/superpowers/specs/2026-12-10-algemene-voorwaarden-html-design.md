# Algemene voorwaarden als HTML-pagina — design

Datum: 2026-12-10 · Branch: `003-algemene-voorwaarden-html` · Omvang: kleine wijziging

## Waarom

De algemene voorwaarden (AV) staan nu alleen als PDF op schmoller.nl. Een nette
HTML-pagina oogt professioneler (hoofdreden), leest beter op mobiel, is vindbaar
voor Google en laat je naar één artikel linken. De PDF blijft bestaan (bijlage bij
offertes). PDF en HTML mogen nooit uit elkaar lopen.

## Doelen

- Pagina `/algemene-voorwaarden/` in de stijl van schmoller.nl (lettertypen,
  kleuren, footer), goed leesbaar op mobiel.
- Eén bron: `content/algemene-voorwaarden.md` (verplaatst uit Google Drive). HTML
  en PDF komen allebei hieruit.
- Instructie in work-os: waar de AV staan en hoe je een nieuwe versie maakt.

## Niet-doelen

- De tekst van de voorwaarden wijzigen.
- Een archief van oude versies op de pagina.
- Een Engelse versie.

## Aanpakken (gekozen: 1)

1. **Eén bron in de site-repo** (gekozen): Markdown in deze repo, HTML en PDF
   hieruit gegenereerd. Wijzigen = één bestand aanpassen.
2. Bron in work-os, kopie in de site: twee kopieën, synchroon houden hangt af van
   discipline.
3. Handgeschreven HTML naast de PDF: snelst, grootste kans op drift.

## Ontwerp

**Bron.** `content/algemene-voorwaarden.md`, de Drive-tekst ongewijzigd (alleen
hernoemd). Regel 4 (`*Versie: 1.0 | 14-3-2024*`) is de bron van versie en datum.
De datum is de datum van de tekst, niet van de PDF.

**HTML: gegenereerd bij elke `npm run build`.** Een kleine Vite-plugin leest de
Markdown en vult een paginasjabloon `algemene-voorwaarden/index.html`. CI
(GitHub Actions, zonder pandoc) bouwt de pagina dus zelf; er staat geen
gegenereerde HTML in git die kan verouderen. De omzetting is op maat voor dit
vaste formaat (`### Artikel N - Titel`, regels die beginnen met `N.M`, `a)`).
Een regel die niet in dat patroon past, laat de build falen in plaats van stil
verkeerd te renderen.

**PDF: `npm run av:pdf`**, lokaal met pandoc + LaTeX (zoals v1.0 gemaakt is).
Schrijft `public/algemene-voorwaarden-v<versie>.pdf`. Overschrijft een bestaande
versie niet: een gepubliceerde versie is naar klanten gestuurd en blijft gelijk.
De bestaande v1.0-PDF blijft zoals hij is.

**Vangnet.** De build faalt als de PDF voor de versie in de Markdown ontbreekt.
Nieuwe versie zonder nieuwe PDF komt dus nooit live.

**Pagina.**

```
[logo → home]
Algemene Voorwaarden
Schmoller Agile Development · Versie 1.0 · 14-3-2024   [Download PDF]
intro-alinea
Inhoud: 1 Definities · 2 Toepasselijkheid · … · 15 Slotbepalingen
Artikel 1 – Definities            (#artikel-1)
  1.1 … (#artikel-1-1)
      a) Ondernemer: …
[site-footer, zelfde als home]
```

- Links per artikel (`#artikel-4`) en per lid (`#artikel-4-2`).
- Oude PDF-URL `/algemene-voorwaarden-v1.0.pdf` blijft werken (al verstuurde
  offertes linken ernaar).
- Footer op home: "Algemene Voorwaarden" wijst naar de HTML-pagina.
- Pagina in `sitemap.xml` en `llms.txt`, eigen `<title>`/description/canonical.

**work-os.** Sectie in `work-os/CLAUDE.md` (gecommit in work-os): de AV staan in
`nschmoller.github.io/content/algemene-voorwaarden.md`; wijzigen = tekst aanpassen,
versie + datum op regel 4 ophogen, `npm run av:pdf`, bouwen, committen, pushen.
De Drive-kopie is verouderd. Bestaande klanten 30 dagen vooraf informeren
(art. 15.2).

## Aan de bouwer

Styling (hergebruik `scss/`, aparte entry of gedeelde CSS), sjabloonmechaniek,
pandoc-opties voor de PDF (`markdown+hard_line_breaks`, zodat de opmaak van v1.0
gelijk blijft).

## Decisions

| Vraag | Opties | Besluit | Waarom | Terug te draaien |
|---|---|---|---|---|
| Waar komt de HTML vandaan | pandoc lokaal + committen / JS bij build | JS-plugin bij elke build | CI heeft geen pandoc; geen verouderde gegenereerde HTML in git | makkelijk |
| Markdown-parser | `marked` / eigen omzetting | eigen omzetting, faalt hard bij onbekende regels | vast formaat, ankers per lid, geen dependency | makkelijk |
| v1.0-PDF opnieuw genereren | ja / nee | nee, bestaand bestand blijft | al naar klanten gestuurd | makkelijk |
| Bestandsnaam bron | Drive-naam / `algemene-voorwaarden.md` | `content/algemene-voorwaarden.md` | past bij URL en PDF-naam | triviaal |
| Sitemap | pagina + PDF / alleen pagina | alleen de pagina; PDF-entry vervangen | pagina is de hoofdversie voor Google; PDF via knop bereikbaar | makkelijk |
| Footer op AV-pagina | gedeelde include / kopie van home-footer | kopie in het sjabloon, links naar `/#sectie` | statische site zonder include-mechanisme; één extra plek om bij te werken als de footer wijzigt | makkelijk |
| Stijl AV-pagina | hele `agency.scss` / eigen entry | eigen entry `scss/av.scss` (fonts, base, global, footer, legal) | geen home-CSS (masthead, timeline…) op de AV-pagina | makkelijk |
| Tekst gewijzigd zonder nieuwe versie (uit review) | alleen PDF-bestaan checken / vingerafdruk per versie | vingerafdruk (sha256 van de geparste tekst, zonder versie/opmaak) in `content/algemene-voorwaarden-versions.json`, gezet door `av:pdf`; build faalt bij verschil, dev waarschuwt | anders toont de pagina tekst die niet in de PDF staat die klanten kregen | makkelijk |
| Inline Markdown (uit review) | renderen / weigeren | weigeren (`**`, `[..](..)`, `\`-escapes, backticks); harde spaties = spatie | pandoc rendert het in de PDF, de HTML zou het letterlijk tonen | makkelijk |
| Versie op home-footer | "versie 1.0" laten staan / weglaten | weggelaten; versie staat op de AV-pagina zelf | anders moet home bij elke nieuwe versie met de hand mee | makkelijk |
| Samenvattende intro (gebruiker) | alleen op pagina verbergen / overal weg als v1.1 | overal weg: intro uit de Markdown, v1.1 (10-12-2026) met nieuwe PDF; v1.0-PDF blijft online. Een lege intro rendert niets (geen lege kader) | gebruiker vond de tekst AI-achtig; pagina en PDF blijven gelijk | makkelijk |
