// Vite plugin: builds /algemene-voorwaarden/ from content/algemene-voorwaarden.md.
// - fills the <!--av:…--> placeholders in algemene-voorwaarden/index.html (dev and build)
// - fails the build when the PDF for the current version is missing from public/
// - reloads the dev server page when the Markdown changes
import { readFileSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseAv, renderArticles, renderIntro, escapeHtml } from './parse.mjs';

export const pdfPath = (version) => `algemene-voorwaarden-v${version}.pdf`;

const PLACEHOLDER = /<!--av:([\w-]+)-->/g;

export function algemeneVoorwaarden({
  root = process.cwd(),
  source = 'content/algemene-voorwaarden.md',
  publicDir = 'public',
  template = 'algemene-voorwaarden/index.html',
} = {}) {
  const sourceFile = resolve(root, source);
  const publicPath = resolve(root, publicDir);
  const templateFile = resolve(root, template);
  const load = () => parseAv(readFileSync(sourceFile, 'utf8'));

  return {
    name: 'algemene-voorwaarden',

    buildStart() {
      this.addWatchFile(sourceFile);
      const { version } = load();
      const pdf = pdfPath(version);
      if (!existsSync(join(publicPath, pdf))) {
        throw new Error(
          `${publicDir}/${pdf} ontbreekt voor Versie ${version} in ${source}. Maak hem met: npm run av:pdf`,
        );
      }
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
