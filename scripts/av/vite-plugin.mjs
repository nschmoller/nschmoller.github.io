// Vite plugin: builds /algemene-voorwaarden/ from content/algemene-voorwaarden.md.
// - fills the <!--av:…--> placeholders in algemene-voorwaarden/index.html (dev and build)
// - fails the build when the PDF for the current version is missing from public/, or when
//   the text differs from what that PDF was made from (fingerprint in the versions file);
//   in dev it only warns, so you can edit and preview before running `npm run av:pdf`
// - reloads the dev server page when the Markdown changes
import { readFileSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseAv, renderArticles, renderIntro, escapeHtml, contentHash } from './parse.mjs';

export const pdfPath = (version) => `algemene-voorwaarden-v${version}.pdf`;
export const VERSIONS_FILE = 'content/algemene-voorwaarden-versions.json';

export function readVersions(file) {
  return existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {};
}

const PLACEHOLDER = /<!--av:([\w-]+)-->/g;

export function algemeneVoorwaarden({
  root = process.cwd(),
  source = 'content/algemene-voorwaarden.md',
  publicDir = 'public',
  template = 'algemene-voorwaarden/index.html',
  versions = VERSIONS_FILE,
} = {}) {
  let serve = false;
  const versionsFile = resolve(root, versions);
  const sourceFile = resolve(root, source);
  const publicPath = resolve(root, publicDir);
  const templateFile = resolve(root, template);
  const load = () => parseAv(readFileSync(sourceFile, 'utf8'));

  return {
    name: 'algemene-voorwaarden',

    configResolved(config) {
      serve = config.command === 'serve';
    },

    buildStart() {
      this.addWatchFile(sourceFile);
      const doc = load();
      const pdf = pdfPath(doc.version);
      let problem = null;
      if (!existsSync(join(publicPath, pdf))) {
        problem = `${publicDir}/${pdf} ontbreekt voor Versie ${doc.version}. Maak hem met: npm run av:pdf`;
      } else if (readVersions(versionsFile)[doc.version] !== contentHash(doc)) {
        problem =
          `De tekst in ${source} is gewijzigd sinds ${pdf} is gemaakt. ` +
          'Verhoog de versie op de *Versie: … | …*-regel en maak de nieuwe PDF met: npm run av:pdf';
      }
      if (!problem) return;
      if (serve) this.warn(problem);
      else throw new Error(problem);
    },

    configureServer(server) {
      server.watcher.add(sourceFile);
      server.watcher.on('change', (file) => {
        if (resolve(file) === sourceFile) server.ws.send({ type: 'full-reload' });
      });
    },

    transformIndexHtml: {
      order: 'pre',
      handler(html, ctx) {
        if (resolve(ctx.filename) !== templateFile) return html;
        const doc = load();
        const values = {
          version: escapeHtml(doc.version),
          date: escapeHtml(doc.date),
          pdf: `/${pdfPath(doc.version)}`,
          intro: renderIntro(doc),
          articles: renderArticles(doc),
        };
        return html.replace(PLACEHOLDER, (_, key) => {
          if (!(key in values)) throw new Error(`${template}: onbekende placeholder <!--av:${key}-->`);
          return values[key];
        });
      },
    },
  };
}
