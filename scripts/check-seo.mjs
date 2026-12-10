// SEO/GEO checks against the built site in dist/. Run after `vite build`.
// Usage: npm run check:seo
import { readFileSync, existsSync, readdirSync } from 'node:fs';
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
  {
    name: 'robots',
    run: () => {
      const txt = readDist('robots.txt');
      if (!txt) return 'dist/robots.txt missing';
      if (!txt.includes(`Sitemap: ${SITE}sitemap.xml`)) return 'Sitemap line missing';
      if (/^Disallow:\s*\/\s*$/m.test(txt)) return 'robots.txt blocks the whole site';
      return true;
    },
  },
  {
    name: 'sitemap',
    run: () => {
      const xml = readDist('sitemap.xml');
      if (!xml) return 'dist/sitemap.xml missing';
      return xml.includes(`<loc>${SITE}</loc>`) || 'home <loc> missing';
    },
  },
  {
    name: 'llms',
    run: () => {
      const txt = readDist('llms.txt');
      if (!txt) return 'dist/llms.txt missing';
      if (!txt.startsWith('# Schmoller Agile Development')) return 'llms.txt must start with "# Schmoller Agile Development"';
      if (!txt.includes('info@schmoller.nl')) return 'contact email missing';
      // Lighthouse llms-txt audit requires Markdown links
      return /\[[^\]]+\]\(https?:\/\/[^)]+\)/.test(txt) || 'no Markdown links';
    },
  },
  {
    name: 'title',
    run: () => {
      const t = html.match(/<title>([^<]*)<\/title>/)?.[1] ?? '';
      if (t.length > 60) return `title is ${t.length} chars (max 60)`;
      return (/maatwerksoftware/i.test(t) && /mkb/i.test(t)) || 'title lacks "maatwerksoftware" + "mkb"';
    },
  },
  {
    name: 'meta-description',
    run: () => {
      const d = meta('name', 'description') ?? '';
      if (d.length > 160) return `description is ${d.length} chars (max 160)`;
      if (!/maatwerksoftware/i.test(d)) return 'description lacks "maatwerksoftware"';
      return /laten maken/i.test(d) || 'description lacks "laten maken"';
    },
  },
  {
    name: 'main-landmark',
    run: () => (html.match(/<main[\s>]/g) ?? []).length === 1 || 'expected exactly one <main>',
  },
  {
    name: 'no-icon-font',
    run: () => {
      const assets = readdirSync(join(dist, 'assets'));
      const fonts = assets.filter((f) => /^fa-.*\.woff2$/.test(f));
      if (fonts.length) return `icon fonts still shipped: ${fonts.join(', ')}`;
      if (/<i class="fa-/.test(html)) return '<i class="fa-…"> icons still in HTML';
      return true;
    },
  },
  {
    name: 'images-webp',
    run: () => {
      const missing = ['header', 'edition'].filter(
        (n) => !new RegExp(`<source[^>]*srcset="/assets/${n}-[^"]+\\.webp"[^>]*type="image/webp"`).test(html),
      );
      return missing.length === 0 || `no WebP <source> for: ${missing.join(', ')}`;
    },
  },
  {
    name: 'contact-background',
    run: () => {
      // image-set(type()) loses its plain url() fallback after minification; use one plain WebP url.
      const css = readdirSync(join(dist, 'assets')).filter((f) => f.endsWith('.css')).map((f) => readFileSync(join(dist, 'assets', f), 'utf8')).join('');
      const rule = css.match(/#contact\{[^}]*\}/)?.[0] ?? '';
      if (/image-set/.test(rule)) return 'contact background uses image-set (no fallback after minify)';
      return /background-image:url\([^)]*map-image-[^)]*\.webp\)/.test(rule) || 'contact background is not a plain WebP url()';
    },
  },
  {
    name: 'region-visible',
    run: () => {
      const head = html.split('<h1')[0].split('<header class="masthead">')[1] ?? '';
      if (!/class="loc-chip"[\s\S]*Enschede[\s\S]*Twente/.test(head)) return 'no Enschede · Twente label above the h1';
      if (!/masthead-sub">[^<]*Enschede en Twente/.test(html)) return 'masthead subline lacks "Enschede en Twente"';
      if (!/Waarom bij mij[\s\S]{0,400}uit Enschede[^<]*Twente/.test(html)) return 'no Enschede/Twente line under "Waarom bij mij"';
      const t = html.match(/<title>([^<]*)<\/title>/)?.[1] ?? '';
      return (/Enschede/.test(t) && /Twente/.test(t)) || 'title lacks Enschede and Twente';
    },
  },
  {
    name: 'llms-region',
    run: () => /Enschede/.test(readDist('llms.txt') ?? '') && /Twente/.test(readDist('llms.txt') ?? '') || 'llms.txt lacks Enschede/Twente',
  },
  {
    name: 'jsonld-parses',
    run: () => {
      const blocks = jsonLdBlocks();
      if (!blocks.length) return 'no ld+json block';
      blocks.forEach((b) => JSON.parse(b));
      return true;
    },
  },
  {
    name: 'jsonld-types',
    run: () => {
      const types = graph().map((n) => n['@type']);
      const missing = ['ProfessionalService', 'Person', 'WebSite'].filter((t) => !types.includes(t));
      return missing.length === 0 || `missing types: ${missing.join(', ')}`;
    },
  },
  {
    name: 'jsonld-business',
    run: () => {
      const b = graph().find((n) => n['@type'] === 'ProfessionalService');
      if (!b) return 'no ProfessionalService';
      if (b.url !== SITE) return `url is ${b.url}`;
      if (b.telephone !== '+31613383656') return `telephone is ${b.telephone}`;
      if (b.email !== 'info@schmoller.nl') return `email is ${b.email}`;
      const areas = [b.areaServed].flat().map((a) => a?.name);
      const missingAreas = ['Enschede', 'Twente', 'Nederland'].filter((n) => !areas.includes(n));
      if (missingAreas.length) return `areaServed lacks ${missingAreas.join(', ')}`;
      if (b.address?.addressLocality !== 'Enschede') return 'address.addressLocality not Enschede';
      if (b.founder?.['@id'] !== `${SITE}#niek`) return 'founder not #niek';
      const offered = (b.hasOfferCatalog?.itemListElement ?? []).map((o) => o.itemOffered?.name);
      const missing = serviceTitles().filter((t) => !offered.includes(t));
      return missing.length === 0 || `services missing from offer catalog: ${missing.join(', ')}`;
    },
  },
];

function jsonLdBlocks() {
  return [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => m[1]);
}
function graph() {
  return jsonLdBlocks().flatMap((b) => JSON.parse(b)['@graph'] ?? []);
}
// The three service h3s in the "Wat ik voor je bouw" (#aanbod) section.
function serviceTitles() {
  const aanbod = html.split('id="aanbod"')[1].split('</section>')[0];
  return [...aanbod.matchAll(/<h3 class="service-title">([^<]+)<\/h3>/g)].map((m) => m[1]);
}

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
