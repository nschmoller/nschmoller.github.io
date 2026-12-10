// SEO/GEO checks against the built site in dist/. Run after `vite build`.
// Usage: npm run check:seo
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const SITE = 'https://schmoller.nl/';
const dist = join(import.meta.dirname, '..', 'dist');
const html = readFileSync(join(dist, 'index.html'), 'utf8');
const ctx = { html, dist };

const meta = (attr, name) => {
  const re = new RegExp(`<meta[^>]*${attr}="${name}"[^>]*>`, 'i');
  const tag = html.match(re)?.[0];
  return tag?.match(/content="([^"]*)"/i)?.[1];
};
const distFile = (rel) => join(dist, rel);
const readDist = (rel) => (existsSync(distFile(rel)) ? readFileSync(distFile(rel), 'utf8') : null);

const checks = [
  {
    name: 'og-image-served',
    run: () => {
      const url = meta('property', 'og:image');
      if (url !== `${SITE}og-image.jpg`) return `og:image is ${url}`;
      return existsSync(distFile('og-image.jpg')) || 'dist/og-image.jpg missing';
    },
  },
  {
    name: 'og-image-size',
    run: () =>
      (meta('property', 'og:image:width') === '1200' && meta('property', 'og:image:height') === '630') ||
      'og:image:width/height not 1200x630',
  },
  { name: 'og-site-name', run: () => !!meta('property', 'og:site_name') || 'og:site_name missing' },
  {
    name: 'twitter-card',
    run: () => meta('name', 'twitter:card') === 'summary_large_image' || 'twitter:card not summary_large_image',
  },
  {
    name: 'canonical',
    run: () => html.includes(`<link rel="canonical" href="${SITE}">`) || 'canonical missing',
  },
];

let failed = 0;
for (const c of checks) {
  let res;
  try {
    res = c.run(ctx);
  } catch (e) {
    res = e.message;
  }
  if (res === true) console.log(`PASS ${c.name}`);
  else {
    failed++;
    console.log(`FAIL ${c.name}: ${res}`);
  }
}
console.log(`${checks.length - failed}/${checks.length} passed`);
process.exit(failed ? 1 : 0);
