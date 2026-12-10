// Parser and renderer for content/algemene-voorwaarden.md.
// The format is fixed on purpose (see docs/superpowers/specs/2026-12-10-algemene-voorwaarden-html-design.md):
//   # Titel
//   ## Subtitel
//   *Versie: X | datum*
//   intro paragraph(s)
//   ### Artikel N - Titel        (N counts up from 1)
//   N.M tekst                    (N = current article, M counts up from 1)
//   a) tekst                     (only after a clause)
// Blank lines and --- are ignored. Any other line throws, so a typo fails the
// build instead of rendering wrong.

import { createHash } from 'node:crypto';

const ARTICLE = /^### Artikel (\d+) - (.+)$/;
const CLAUSE = /^(\d+)\.(\d+) (.+)$/;
const ITEM = /^([a-z])\) (.+)$/;
const VERSION = /^\*Versie:\s*(.+?)\s*\|\s*(.+?)\s*\*$/;
// Inline Markdown (bold, links, backslash escapes from a Google Docs export, code) is not
// supported: pandoc would render it in the PDF while the HTML would show it literally.
const INLINE_MARKUP = /\*\*|\]\(|\\\S|`/;

export function parseAv(markdown) {
  const doc = { title: null, subtitle: null, version: null, date: null, intro: [], articles: [] };
  // Strip a BOM; non-breaking spaces (common in Google Docs after "1.1") count as normal spaces.
  const lines = markdown.replace(/^\uFEFF/, '').split('\n').map((l) => l.replace(/\u00a0/g, ' ').replace(/\s+$/, ''));
  let article = null;
  let clause = null;
  let paragraph = null;

  const fail = (lineNo, reason) => {
    throw new Error(`algemene-voorwaarden.md regel ${lineNo}: ${reason}`);
  };

  lines.forEach((line, i) => {
    const lineNo = i + 1;
    if (line === '' || /^-{3,}$/.test(line)) {
      paragraph = null;
      return;
    }

    if (!doc.title) {
      const m = line.match(/^# (.+)$/);
      if (!m) fail(lineNo, `verwacht "# Titel", gevonden "${line}"`);
      doc.title = m[1];
      return;
    }
    if (!doc.subtitle) {
      const m = line.match(/^## (.+)$/);
      if (!m) fail(lineNo, `verwacht "## Subtitel", gevonden "${line}"`);
      doc.subtitle = m[1];
      return;
    }
    if (!doc.version) {
      const m = line.match(VERSION);
      if (!m) fail(lineNo, `verwacht "*Versie: X | datum*", gevonden "${line}"`);
      if (!/^\d+(\.\d+)*$/.test(m[1])) fail(lineNo, `Versie "${m[1]}" moet een nummer zijn zoals 1.0`);
      doc.version = m[1];
      doc.date = m[2];
      return;
    }

    if (INLINE_MARKUP.test(line)) fail(lineNo, `opmaak (**, [link](…), \\-escape of \`) wordt niet ondersteund: "${line}"`);

    const a = line.match(ARTICLE);
    if (a) {
      const number = Number(a[1]);
      if (number !== doc.articles.length + 1) fail(lineNo, `verwacht Artikel ${doc.articles.length + 1}, gevonden Artikel ${number}`);
      article = { number, title: a[2], clauses: [] };
      doc.articles.push(article);
      clause = null;
      return;
    }

    if (!article) {
      // Intro text before the first article; consecutive lines form one paragraph.
      if (/^[#*]/.test(line)) fail(lineNo, `onverwachte regel vóór Artikel 1: "${line}"`);
      if (paragraph === null) {
        doc.intro.push(line);
        paragraph = doc.intro.length - 1;
      } else {
        doc.intro[paragraph] += ` ${line}`;
      }
      return;
    }

    const c = line.match(CLAUSE);
    if (c) {
      const expected = `${article.number}.${article.clauses.length + 1}`;
      const number = `${Number(c[1])}.${Number(c[2])}`;
      if (number !== expected) fail(lineNo, `verwacht lid ${expected}, gevonden ${c[1]}.${c[2]}`);
      clause = { number, text: c[3], items: [] };
      article.clauses.push(clause);
      return;
    }

    const it = line.match(ITEM);
    if (it) {
      if (!clause) fail(lineNo, `opsomming "${it[1]})" staat niet onder een lid`);
      clause.items.push({ letter: it[1], text: it[2] });
      return;
    }

    fail(lineNo, `regel past in geen enkel patroon: "${line}"`);
  });

  if (!doc.version) throw new Error('algemene-voorwaarden.md: Versie-regel "*Versie: X | datum*" ontbreekt');
  if (doc.articles.length === 0) throw new Error('algemene-voorwaarden.md: geen artikelen gevonden');
  return doc;
}

// Fingerprint of the text (not the version or formatting): recorded per version by
// `npm run av:pdf`, checked by the build so the HTML never shows text the PDF lacks.
export function contentHash(doc) {
  const { title, subtitle, date, intro, articles } = doc;
  return createHash('sha256').update(JSON.stringify({ title, subtitle, date, intro, articles })).digest('hex');
}

export function escapeHtml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

const articleId = (n) => `artikel-${n}`;
const clauseId = (number) => `artikel-${number.replace('.', '-')}`;

export function renderArticles(doc) {
  const toc = doc.articles
    .map((a) => `      <li><a href="#${articleId(a.number)}"><span class="av-toc__nr">${a.number}</span> ${escapeHtml(a.title)}</a></li>`)
    .join('\n');

  const articles = doc.articles
    .map((a) => {
      const clauses = a.clauses
        .map((c) => {
          const items = c.items.length
            ? `\n        <ol class="av-items" type="a">\n${c.items
                .map((it) => `          <li>${escapeHtml(it.text)}</li>`)
                .join('\n')}\n        </ol>`
            : '';
          const id = clauseId(c.number);
          return `      <div class="av-clause" id="${id}">\n        <p><a class="av-clause__nr" href="#${id}">${c.number}</a> ${escapeHtml(c.text)}</p>${items}\n      </div>`;
        })
        .join('\n');
      return `    <section class="av-article" id="${articleId(a.number)}">\n      <h2 class="av-article__title"><span class="av-article__nr">Artikel ${a.number}</span> ${escapeHtml(a.title)}</h2>\n${clauses}\n    </section>`;
    })
    .join('\n');

  return `<nav class="av-toc" aria-label="Inhoud">\n    <h2 class="av-toc__heading">Inhoud</h2>\n    <ol class="av-toc__list">\n${toc}\n    </ol>\n  </nav>\n${articles}`;
}

export function renderIntro(doc) {
  if (doc.intro.length === 0) return '';
  const paragraphs = doc.intro.map((p) => `<p>${escapeHtml(p)}</p>`).join('\n');
  return `<div class="av-intro">\n${paragraphs}\n</div>`;
}
