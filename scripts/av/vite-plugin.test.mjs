import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { algemeneVoorwaarden, pdfPath } from './vite-plugin.mjs';

const root = join(import.meta.dirname, '..', '..');
const templatePath = join(root, 'algemene-voorwaarden', 'index.html');
const template = readFileSync(templatePath, 'utf8');
const plugin = () => algemeneVoorwaarden({ root });
const transform = (p, html, filename) => p.transformIndexHtml.handler(html, { filename, path: '/' });

test('pdfPath', () => {
  assert.equal(pdfPath('1.0'), 'algemene-voorwaarden-v1.0.pdf');
});

test('fills template', () => {
  const out = transform(plugin(), template, templatePath);
  assert.match(out, /Versie 1\.0/);
  assert.match(out, /14-3-2024/);
  assert.match(out, /href="\/algemene-voorwaarden-v1\.0\.pdf"/);
  assert.match(out, /id="artikel-15"/);
  assert.match(out, /Professionele algemene voorwaarden/);
  assert.doesNotMatch(out, /<!--av:/);
});

test('leaves other pages alone', () => {
  const html = '<html><body><!--av:articles--></body></html>';
  assert.equal(transform(plugin(), html, join(root, 'index.html')), html);
});

test('fails on unknown placeholder', () => {
  assert.throws(() => transform(plugin(), template + '<!--av:nope-->', templatePath), /av:nope/);
});

test('fails without pdf', () => {
  const p = algemeneVoorwaarden({ root, publicDir: mkdtempSync(join(tmpdir(), 'av-')) });
  assert.throws(() => p.buildStart.call({ addWatchFile() {} }), /npm run av:pdf/);
});

test('passes with pdf', () => {
  assert.doesNotThrow(() => plugin().buildStart.call({ addWatchFile() {} }));
});
