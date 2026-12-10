// Generates the PDF of the algemene voorwaarden for the version in the Markdown.
// Usage: npm run av:pdf [-- --source <md> --out-dir <dir>]
// Needs pandoc + a LaTeX engine (pdflatex), as used for v1.0.
// Never overwrites an existing version: a published PDF has been sent to clients.
import { readFileSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import { parseArgs } from 'node:util';
import { parseAv } from './parse.mjs';
import { pdfPath } from './vite-plugin.mjs';

const root = resolve(import.meta.dirname, '..', '..');
const { values } = parseArgs({
  options: {
    source: { type: 'string', default: join(root, 'content', 'algemene-voorwaarden.md') },
    'out-dir': { type: 'string', default: join(root, 'public') },
  },
});

const fail = (msg) => {
  console.error(msg);
  process.exit(1);
};

let doc;
try {
  doc = parseAv(readFileSync(values.source, 'utf8'));
} catch (e) {
  fail(e.message);
}

const target = join(values['out-dir'], pdfPath(doc.version));
if (existsSync(target)) {
  fail(`PDF voor versie ${doc.version} bestaat al (${target}). Verhoog de versie op de *Versie: … | …*-regel in content/algemene-voorwaarden.md.`);
}

try {
  execFileSync(
    'pandoc',
    [values.source, '-f', 'markdown+hard_line_breaks', '-V', 'geometry:margin=1.25in', '-o', target],
    { stdio: 'inherit' },
  );
} catch (e) {
  if (e.code === 'ENOENT') fail('pandoc niet gevonden. Installeer met: brew install pandoc (en een LaTeX-distributie, bv. MacTeX).');
  fail(`pandoc faalde: ${e.message}`);
}
console.log(`Gemaakt: ${target}`);
