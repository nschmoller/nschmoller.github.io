import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseAv, renderArticles, renderIntro, contentHash } from './parse.mjs';

const source = readFileSync(join(import.meta.dirname, '..', '..', 'content', 'algemene-voorwaarden.md'), 'utf8');

const fixture = (body) => `# Algemene Voorwaarden
## Bedrijf

*Versie: 2.0 | 1-1-2027*

---

Intro.

---

${body}
`;

test('parses the real file', () => {
  const doc = parseAv(source);
  assert.equal(doc.title, 'Algemene Voorwaarden');
  assert.equal(doc.subtitle, 'Schmoller Agile Development');
  assert.equal(doc.version, '1.1');
  assert.equal(doc.date, '10-12-2026');
  assert.deepEqual(doc.intro, []);
  assert.equal(doc.articles.length, 15);
  assert.equal(doc.articles[0].title, 'Definities');
  assert.equal(doc.articles[0].clauses[0].items.length, 6);
  assert.equal(doc.articles[0].clauses[0].items[5].letter, 'f');
  assert.equal(doc.articles[3].clauses.length, 7);
  assert.equal(doc.articles[3].clauses[1].number, '4.2');
  assert.equal(doc.articles[14].title, 'Slotbepalingen');
});

test('handles CRLF and trailing spaces', () => {
  const messy = source.replace(/\n/g, '  \r\n');
  assert.deepEqual(parseAv(messy), parseAv(source));
});

test('rejects clause under wrong article', () => {
  const md = fixture('### Artikel 1 - A\n\n1.1 Een.\n\n### Artikel 2 - B\n\n1.2 Fout.');
  assert.throws(() => parseAv(md), /regel 18:/);
});

test('rejects clause numbers out of order', () => {
  const md = fixture('### Artikel 1 - A\n\n1.1 Een.\n1.3 Drie.');
  assert.throws(() => parseAv(md), /regel 15:/);
});

test('rejects article numbers out of order', () => {
  const md = fixture('### Artikel 2 - A\n\n2.1 Een.');
  assert.throws(() => parseAv(md), /regel 12:/);
});

test('rejects unknown line', () => {
  const md = fixture('### Artikel 1 - A\n\n1.1 Een.\n**vet**');
  assert.throws(() => parseAv(md), /regel 15:/);
});

test('rejects item without clause', () => {
  const md = fixture('### Artikel 1 - A\n\na) Los.');
  assert.throws(() => parseAv(md), /regel 14:/);
});

test('rejects missing version line', () => {
  const md = '# Algemene Voorwaarden\n## Bedrijf\n\nIntro.\n\n### Artikel 1 - A\n\n1.1 Een.\n';
  assert.throws(() => parseAv(md), /Versie/);
});

test('escapes html', () => {
  const html = renderArticles(parseAv(fixture('### Artikel 1 - A & "B"\n\n1.1 A & B <c>\na) x > y')));
  assert.match(html, /A &amp; B &lt;c&gt;/);
  assert.match(html, /x &gt; y/);
  assert.match(html, /A &amp; &quot;B&quot;/);
  assert.doesNotMatch(html, /<c>/);
});

test('renders anchors and toc', () => {
  const html = renderArticles(parseAv(source));
  assert.match(html, /<nav class="av-toc"/);
  assert.match(html, /href="#artikel-15"/);
  assert.match(html, /id="artikel-4"/);
  assert.match(html, /id="artikel-4-2"/);
  assert.match(html, /href="#artikel-4-2"/);
  assert.equal(html.match(/class="av-article"/g).length, 15);
  assert.match(html, /<ol class="av-items" type="a">/);
});

test('treats non-breaking spaces as spaces', () => {
  const doc = parseAv(fixture('### Artikel 1 - A\n\n1.1 Een twee.'));
  assert.equal(doc.articles[0].clauses[0].text, 'Een twee.');
});

for (const [name, text] of [['bold', '**vet**'], ['link', '[a](https://x.nl)'], ['escape', 'A \\& B']]) {
  test(`rejects inline markdown: ${name}`, () => {
    const md = fixture(`### Artikel 1 - A\n\n1.1 Tekst ${text}.`);
    assert.throws(() => parseAv(md), /regel 14:.*opmaak/);
  });
}

test('contentHash ignores formatting, not text or version-independent fields', () => {
  const base = contentHash(parseAv(source));
  assert.match(base, /^[0-9a-f]{64}$/);
  assert.equal(contentHash(parseAv(source.replace(/\n/g, '  \r\n'))), base);
  assert.notEqual(contentHash(parseAv(source.replace('€ 25.000', '€ 50.000'))), base);
  assert.equal(contentHash(parseAv(source.replace('Versie: 1.0', 'Versie: 1.1'))), base);
});

test('renderIntro wraps paragraphs and renders nothing without intro', () => {
  assert.equal(renderIntro({ intro: [] }), '');
  assert.equal(renderIntro({ intro: ['A & B'] }), '<div class="av-intro">\n<p>A &amp; B</p>\n</div>');
});
