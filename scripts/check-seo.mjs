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
// Built HTML of a page, e.g. readPage('buildroom/index.html'); throws if missing.
const readPage = (rel) => {
  const page = readDist(rel);
  if (page === null) throw new Error(`dist/${rel} missing`);
  return page;
};
// Contents of the inline <style> blocks of a built page.
const pageCss = (page) => [...page.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join('');
const BUILDROOM_PAGES = ['buildroom/index.html', 'en/buildroom/index.html'];
const BUILDROOM_URLS = { nl: `${SITE}buildroom/`, en: `${SITE}en/buildroom/` };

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
      if (!xml.includes(`<loc>${SITE}</loc>`)) return 'home <loc> missing';
      return xml.includes(`<loc>${SITE}algemene-voorwaarden/</loc>`) || 'algemene-voorwaarden <loc> missing';
    },
  },
  {
    name: 'llms',
    run: () => {
      const txt = readDist('llms.txt');
      if (!txt) return 'dist/llms.txt missing';
      if (!txt.startsWith('# Schmoller Agile Development')) return 'llms.txt must start with "# Schmoller Agile Development"';
      if (!txt.includes('info@schmoller.nl')) return 'contact email missing';
      if (!txt.includes(`(${SITE}algemene-voorwaarden/)`)) return 'algemene voorwaarden link missing';
      const missingUrls = [BUILDROOM_URLS.nl, BUILDROOM_URLS.en].filter((u) => !txt.includes(`(${u})`));
      if (missingUrls.length) return `llms.txt lacks links to ${missingUrls.join(', ')}`;
      if (txt.includes('[Buildroom](https://buildroom.schmoller.nl/)')) return 'llms.txt still explains Buildroom via the portal URL';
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
      const rule = builtCss().match(/#contact\{[^}]*\}/)?.[0] ?? '';
      if (/image-set/.test(rule)) return 'contact background uses image-set (no fallback after minify)';
      return /background-image:url\([^)]*map-image-[^)]*\.webp\)/.test(rule) || 'contact background is not a plain WebP url()';
    },
  },
  {
    name: 'region-visible',
    run: () => {
      const head = html.split('<h1')[0].split('<header class="masthead">')[1] ?? '';
      if (!/class="loc-chip"[\s\S]*Enschede[\s\S]*Twente/.test(head)) return 'no Enschede · Twente label above the h1';
      if (/masthead-sub">[^<]*(Enschede|Twente)/.test(html)) return 'masthead subline should not repeat the region (label above h1 is enough)';
      if (!/Waarom bij mij[\s\S]{0,400}in Enschede[^<]*Twent/.test(html)) return 'no Enschede/Twente line under "Waarom bij mij"';
      const t = html.match(/<title>([^<]*)<\/title>/)?.[1] ?? '';
      return (/Enschede/.test(t) && /Twente/.test(t)) || 'title lacks Enschede and Twente';
    },
  },
  {
    name: 'llms-region',
    run: () => /Enschede/.test(readDist('llms.txt') ?? '') && /Twente/.test(readDist('llms.txt') ?? '') || 'llms.txt lacks Enschede/Twente',
  },
  {
    name: 'faq',
    run: () => {
      const sec = html.split('id="faq"')[1]?.split('</section>')[0];
      if (!sec) return 'no <section id="faq">';
      const qs = [...sec.matchAll(/<summary[^>]*>([\s\S]*?)<\/summary>/g)].map((m) => m[1].replace(/<[^>]+>/g, '').trim());
      if (qs.length !== 6) return `expected 6 FAQ questions, found ${qs.length}`;
      if (qs.some((q) => /eigenaar/i.test(q))) return 'ownership question must stay out';
      const faq = graph().find((n) => n['@type'] === 'FAQPage');
      if (!faq) return 'no FAQPage in JSON-LD';
      const ldQs = faq.mainEntity.map((q) => q.name);
      const diff = qs.filter((q) => !ldQs.includes(q));
      if (diff.length || ldQs.length !== qs.length) return `FAQPage questions differ from visible ones: ${diff.join(' | ')}`;
      if (!qs.includes('Werk je ook buiten Twente?')) return 'regional FAQ question must invite all of NL';
      if (!/heel Nederland/.test(sec) || !/graag persoonlijk langs/.test(sec)) return 'regional answer must say heel Nederland + persoonlijk langs';
      if (!/€ 95 per uur/.test(sec) || !/€ 120 per uur/.test(sec)) return 'rates missing from FAQ';
      return html.indexOf('id="faq"') < html.indexOf('id="contact"') || 'FAQ must come before contact';
    },
  },
  {
    name: 'message-optional',
    run: () => {
      const ta = html.match(/<textarea[^>]*id="message"[^>]*>/)?.[0];
      if (!ta) return 'no #message textarea';
      if (/\srequired/.test(ta)) return '#message is still required';
      return !/placeholder="[^"]*\*"/.test(ta) || 'placeholder still marks it required (*)';
    },
  },
  {
    name: 'footer',
    run: () => {
      const f = html.match(/<footer class="site-footer"[\s\S]*?<\/footer>/)?.[0];
      if (!f) return 'no <footer class="site-footer">';
      const missing = ['#aanbod', '#werkwijze', '#ervaring', '#faq', '#contact', 'mailto:info@schmoller.nl', 'tel:0613383656',
        '/buildroom/', 'https://buildroom.schmoller.nl/', '/algemene-voorwaarden/', 'https://www.linkedin.com/in/niekschmoller/', '#page-top']
        .filter((h) => !f.includes(`href="${h}"`));
      if (missing.length) return `footer links missing: ${missing.join(', ')}`;
      if (!/Enschede/.test(f) || !/heel Nederland/.test(f)) return 'footer blurb must name Enschede and heel Nederland';
      if (!/KvK 72723696/.test(f)) return 'KvK number missing from footer';
      return /© <span data-year>\d{4}<\/span> Schmoller Agile Development/.test(f) || 'footer copyright line missing';
    },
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
      if (b.identifier?.value !== '72723696') return 'KvK identifier missing from JSON-LD';
      if (b.founder?.['@id'] !== `${SITE}#niek`) return 'founder not #niek';
      const offered = (b.hasOfferCatalog?.itemListElement ?? []).map((o) => o.itemOffered?.name);
      const missing = serviceTitles().filter((t) => !offered.includes(t));
      return missing.length === 0 || `services missing from offer catalog: ${missing.join(', ')}`;
    },
  },
  {
    name: 'no-bootstrap',
    run: () => {
      const pkg = JSON.parse(readFileSync(join(import.meta.dirname, '..', 'package.json'), 'utf8'));
      const deps = Object.keys({ ...pkg.dependencies, ...pkg.devDependencies });
      if (deps.some((d) => /bootstrap/i.test(d))) return 'bootstrap still in package.json';
      const files = ['index.html', ...BUILDROOM_PAGES, ...readdirSync(join(dist, 'assets')).filter((f) => /\.(css|js)$/.test(f)).map((f) => `assets/${f}`)];
      const hit = files.filter((f) => /bootstrap/i.test(readDist(f)));
      return hit.length === 0 || `"bootstrap" found in ${hit.join(', ')}`;
    },
  },
  {
    name: 'no-external-hosts',
    run: () => {
      return externalResources(html, builtCss());
    },
  },
  {
    name: 'css-inlined',
    run: () => {
      if (/<link[^>]*rel="stylesheet"/i.test(html)) return '<link rel="stylesheet"> still in index.html';
      const head = html.split('</head>')[0];
      return /<style[\s>]/.test(head) || 'no <style> in <head>';
    },
  },
  {
    // In dev, CSS imported from JS only appears after the module runs: a flash of unstyled content.
    name: 'css-linked-in-source-head',
    run: () => {
      const pages = [
        ['index.html', 'scss/agency.scss', 'src/main.js'],
        ['algemene-voorwaarden/index.html', 'scss/av.scss', 'src/legal.js'],
        ['buildroom/index.html', 'scss/buildroom-page.scss', 'src/buildroom.js'],
        ['en/buildroom/index.html', 'scss/buildroom-page.scss', 'src/buildroom.js'],
      ];
      for (const [page, css, js] of pages) {
        const head = readFileSync(join(import.meta.dirname, '..', page), 'utf8').split('</head>')[0];
        if (!head.includes(`rel="stylesheet" href="/${css}"`)) return `${css} not linked in ${page} <head>`;
        const script = readFileSync(join(import.meta.dirname, '..', js), 'utf8');
        if (/\.scss/.test(script)) return `${js} still imports SCSS`;
      }
      return true;
    },
  },
  {
    name: 'fonts-self-hosted',
    run: () => {
      const fontsDir = join(dist, 'fonts');
      const fonts = existsSync(fontsDir) ? readdirSync(fontsDir) : [];
      const missing = ['montserrat', 'inter'].filter((n) => !fonts.some((f) => f.startsWith(`${n}-`) && f.endsWith('.woff2')));
      if (missing.length) return `dist/fonts lacks woff2 for: ${missing.join(', ')}`;
      const preload = (html.match(/<link[^>]*rel="preload"[^>]*>/gi) ?? []).find((t) => /href="\/fonts\/montserrat-[^"]+\.woff2"/.test(t));
      if (!preload) return 'no preload for the Montserrat woff2';
      return (/as="font"/.test(preload) && /type="font\/woff2"/.test(preload) && /\scrossorigin/.test(preload)) || 'font preload lacks as="font", type="font/woff2" or crossorigin';
    },
  },
  {
    name: 'av-page',
    run: () => {
      const av = readDist('algemene-voorwaarden/index.html');
      if (!av) return 'dist/algemene-voorwaarden/index.html missing';
      if (!av.includes(`<link rel="canonical" href="${SITE}algemene-voorwaarden/">`)) return 'canonical missing';
      if (/<link[^>]*rel="stylesheet"/i.test(av)) return '<link rel="stylesheet"> not inlined';
      if (!/<style[\s>]/.test(av.split('</head>')[0])) return 'no <style> in <head>';
      if (av.includes('<!--av:')) return 'unfilled av: placeholder';
      const footer = av.match(/<footer class="site-footer"[\s\S]*?<\/footer>/)?.[0] ?? '';
      if (!footer.includes('href="/buildroom/"')) return 'footer lacks "Over Buildroom" (/buildroom/)';
      const articles = (av.match(/class="av-article"/g) ?? []).length;
      if (articles !== 15) return `expected 15 articles, found ${articles}`;
      const pdf = av.match(/class="btn av-download__btn" href="\/([^"]+\.pdf)"/)?.[1];
      if (!pdf) return 'no Download PDF link';
      return existsSync(distFile(pdf)) || `dist/${pdf} missing`;
    },
  },
  {
    name: 'old-av-pdf-url',
    run: () => existsSync(distFile('algemene-voorwaarden-v1.0.pdf')) || 'dist/algemene-voorwaarden-v1.0.pdf missing (sent quotes link to it)',
  },
  ...pageChecks({
    file: 'buildroom/index.html',
    lang: 'nl',
    url: BUILDROOM_URLS.nl,
    title: 'Buildroom: controle over je maatwerksoftware · Schmoller Agile Development',
    ogLocale: 'nl_NL',
  }),
  ...pageChecks({
    file: 'en/buildroom/index.html',
    lang: 'en',
    url: BUILDROOM_URLS.en,
    title: 'Buildroom: control over your custom software · Schmoller Agile Development',
    ogLocale: 'en_GB',
  }),
  {
    name: 'en-contact-target',
    run: () => {
      const page = readPage('en/buildroom/index.html');
      if (page.includes('href="/#contact"')) return 'English page still links to the Dutch form /#contact';
      const target = 'https://buildroom.schmoller.nl/contact?lang=en&amp;topic=project';
      const ctas = [...page.matchAll(/<a[^>]*href="([^"]*)"[^>]*>(?:(?!<\/a>)[\s\S])*?(Get in touch|Contact)\s*<\/a>/g)];
      if (ctas.length < 3) return `expected nav Contact + 2 "Get in touch" CTAs, found ${ctas.length}`;
      const wrong = ctas.filter((m) => m[1] !== target).map((m) => m[1]);
      return wrong.length === 0 || `contact links not to the English form: ${wrong.join(', ')}`;
    },
  },
  {
    name: 'en-screens',
    run: () => {
      const page = readPage('en/buildroom/index.html');
      if (/harbour-(home|booking)-nl/.test(page)) return 'English page uses Dutch screenshots';
      return (/harbour-home-en/.test(page) && /harbour-booking-en/.test(page)) || 'English screenshots missing';
    },
  },
  {
    name: 'en-no-dutch-nav',
    run: () => {
      const nav = readPage('en/buildroom/index.html').match(/<nav class="site-nav"[\s\S]*?<\/nav>/)?.[0] ?? '';
      const dutch = ['Aanbod', 'Werkwijze', 'Ervaring', 'Inloggen', 'Menu openen'].filter((w) => nav.includes(w));
      if (dutch.length) return `Dutch in English nav: ${dutch.join(', ')}`;
      return />\s*Log in\s*</.test(nav) || 'no "Log in" in nav';
    },
  },
  {
    name: 'home-buildroom-links',
    run: () => {
      const href = (re) => html.match(re)?.[0].match(/href="([^"]*)"/)?.[1];
      const links = {
        'topbar text': href(/<a[^>]*class="availability-topbar__text[^"]*"[^>]*>/),
        'topbar cta': href(/<a[^>]*class="availability-topbar__cta[^"]*"[^>]*>/),
        'workflow-more': href(/<p class="workflow-more">\s*<a[^>]*>/),
        'nav product': href(/<li class="site-nav__item--product">\s*<a[^>]*>/),
      };
      const wrong = Object.entries(links).filter(([, h]) => h !== '/buildroom/').map(([k, h]) => `${k}=${h}`);
      return wrong.length === 0 || `not linking to /buildroom/: ${wrong.join(', ')}`;
    },
  },
  {
    name: 'buildroom-links-slashed',
    run: () => {
      const bad = [];
      for (const rel of ['index.html', ...BUILDROOM_PAGES]) {
        for (const m of readPage(rel).matchAll(/href="((?:https:\/\/schmoller\.nl)?\/(?:en\/)?buildroom)"/g)) bad.push(`${rel}: ${m[1]}`);
      }
      return bad.length === 0 || `links without trailing slash: ${bad.join(', ')}`;
    },
  },
  {
    name: 'sitemap-buildroom',
    run: () => {
      const xml = readDist('sitemap.xml') ?? '';
      if (!/xmlns:xhtml="http:\/\/www\.w3\.org\/1999\/xhtml"/.test(xml)) return 'sitemap lacks xmlns:xhtml';
      const want = [`en=${BUILDROOM_URLS.en}`, `nl=${BUILDROOM_URLS.nl}`, `x-default=${BUILDROOM_URLS.nl}`];
      for (const url of Object.values(BUILDROOM_URLS)) {
        const block = [...xml.matchAll(/<url>[\s\S]*?<\/url>/g)].map((m) => m[0]).find((b) => b.includes(`<loc>${url}</loc>`));
        if (!block) return `no <url> for ${url}`;
        const alts = [...block.matchAll(/<xhtml:link rel="alternate" hreflang="([^"]+)" href="([^"]+)"\s*\/>/g)].map((m) => `${m[1]}=${m[2]}`).sort();
        if (JSON.stringify(alts) !== JSON.stringify(want)) return `alternates for ${url}: ${alts.join(', ')}`;
      }
      return true;
    },
  },
  {
    name: 'buildroom-css-inlined',
    run: () => {
      for (const rel of BUILDROOM_PAGES) {
        const page = readPage(rel);
        if (/<link[^>]*rel="stylesheet"/i.test(page)) return `<link rel="stylesheet"> still in ${rel}`;
        const head = page.split('</head>')[0];
        if (!/<style[\s>]/.test(head)) return `no <style> in <head> of ${rel}`;
        if (!pageCss(head).includes('.example-frame')) return `inline CSS of ${rel} lacks .example-frame`;
      }
      return true;
    },
  },
  {
    name: 'home-css-clean',
    run: () => {
      const css = pageCss(html);
      const hit = ['.br-', '.example-frame', '.plan-list'].filter((s) => css.includes(s));
      return hit.length === 0 || `homepage CSS contains Buildroom rules: ${hit.join(', ')}`;
    },
  },
  {
    name: 'buildroom-assets-exist',
    run: () => {
      const bad = [];
      for (const rel of BUILDROOM_PAGES) {
        const page = readPage(rel);
        // Both example screenshots, each offered at 480w and 960w so phones don't download the large one.
        const screens = page.match(/<img\b[^>]*class="example__screen"[^>]*>/g) ?? [];
        if (screens.length !== 2) bad.push(`${rel}: expected 2 example screenshots, found ${screens.length}`);
        for (const img of screens) {
          if (!/srcset="[^"]* 480w,[^"]* 960w"/.test(img) || !/\ssizes="/.test(img)) bad.push(`${rel}: screenshot lacks 480w/960w srcset with sizes`);
        }
        for (const tag of page.match(/<(img|source)\b[^>]*>/gi) ?? []) {
          const urls = [...tag.matchAll(/\s(src|srcset)="([^"]*)"/g)].flatMap((m) => m[2].split(',').map((u) => u.trim().split(/\s+/)[0]));
          for (const u of urls) {
            if (!u.startsWith('/')) bad.push(`${rel}: relative ${u}`);
            else if (!existsSync(distFile(u.slice(1)))) bad.push(`${rel}: missing ${u}`);
          }
        }
      }
      return bad.length === 0 || bad.join(' | ');
    },
  },
];

// Resources a page loads from another host (not links the visitor follows, canonical, meta or JSON-LD).
function externalResources(page, css) {
  const tags = page.match(/<(link|script|img|source|iframe)\b[^>]*>/gi) ?? [];
  const external = tags
    .filter((t) => !/rel="(canonical|alternate)"/.test(t))
    .filter((t) => /\s(src|href|srcset)="(https?:)?\/\//i.test(t));
  if (external.length) return `external resources: ${external.map((t) => t.slice(0, 80)).join(' | ')}`;
  const cssExternal = css.match(/(@import|url\()\s*["']?(https?:)?\/\/[^)"';]*/gi);
  return !cssExternal || `external url in CSS: ${cssExternal.join(', ')}`;
}

// Checks every Buildroom language page must pass. Names are prefixed with the file.
function pageChecks({ file, lang, url, title, ogLocale }) {
  const page = () => readPage(file);
  const pmeta = (attr, name) => {
    const tag = page().match(new RegExp(`<meta[^>]*${attr}="${name}"[^>]*>`, 'i'))?.[0];
    return tag?.match(/content="([^"]*)"/i)?.[1];
  };
  const pgraph = () =>
    [...page().matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].flatMap((m) => JSON.parse(m[1])['@graph'] ?? []);
  const c = (name, run) => ({ name: `${file}-${name}`, run });
  return [
    c('lang', () => page().includes(`<html lang="${lang}">`) || `<html lang="${lang}"> missing`),
    c('title', () => {
      const t = page().match(/<title>([^<]*)<\/title>/)?.[1];
      return t === title || `title is "${t}"`;
    }),
    c('description', () => {
      const d = pmeta('name', 'description') ?? '';
      return (d.length > 0 && d.length <= 160) || `description length ${d.length} (want 1–160)`;
    }),
    c('canonical', () => page().includes(`<link rel="canonical" href="${url}">`) || 'canonical missing or wrong'),
    c('og', () => {
      if (pmeta('property', 'og:url') !== url) return `og:url is ${pmeta('property', 'og:url')}`;
      if (pmeta('property', 'og:image') !== `${SITE}og-image.jpg`) return 'og:image wrong';
      if (pmeta('property', 'og:locale') !== ogLocale) return `og:locale is ${pmeta('property', 'og:locale')}`;
      return pmeta('name', 'twitter:card') === 'summary_large_image' || 'twitter:card not summary_large_image';
    }),
    c('og-locale-alternate', () => {
      const other = ogLocale === 'nl_NL' ? 'en_GB' : 'nl_NL';
      return pmeta('property', 'og:locale:alternate') === other || `og:locale:alternate is not ${other}`;
    }),
    c('hreflang', () => {
      const links = [...page().matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)">/g)].map((m) => `${m[1]}=${m[2]}`).sort();
      const want = [`en=${BUILDROOM_URLS.en}`, `nl=${BUILDROOM_URLS.nl}`, `x-default=${BUILDROOM_URLS.nl}`];
      return JSON.stringify(links) === JSON.stringify(want) || `hreflang links: ${links.join(', ')}`;
    }),
    c('jsonld', () => {
      const g = pgraph();
      const wp = g.find((n) => n['@type'] === 'WebPage');
      if (!wp) return 'no WebPage';
      if (wp.url !== url) return `WebPage url is ${wp.url}`;
      if (wp.inLanguage !== lang) return `WebPage inLanguage is ${wp.inLanguage}`;
      if (wp.isPartOf?.['@id'] !== `${SITE}#website`) return 'WebPage.isPartOf is not the site #website';
      if (wp.about?.['@id'] !== `${SITE}#business`) return 'WebPage.about is not #business';
      const bc = g.find((n) => n['@type'] === 'BreadcrumbList');
      const items = (bc?.itemListElement ?? []).map((i) => i.item);
      return JSON.stringify(items) === JSON.stringify([SITE, url]) || `breadcrumb items: ${items.join(', ')}`;
    }),
    c('main-landmark', () => (page().match(/<main[\s>]/g) ?? []).length === 1 || 'expected exactly one <main>'),
    c('no-external-hosts', () => externalResources(page(), pageCss(page()))),
    c('no-mockup-marker', () => !/MOCKUP/.test(page()) || 'MOCKUP marker still in page'),
    c('login-link', () => /<a[^>]*href="https:\/\/buildroom\.schmoller\.nl\/session\/new"/.test(page()) || 'no login link'),
    c('lang-switch', () => {
      const nav = page().match(/<nav class="site-nav"[\s\S]*?<\/nav>/)?.[0] ?? '';
      for (const [l, u] of Object.entries(BUILDROOM_URLS)) {
        const path = u.slice(SITE.length - 1);
        const a = nav.match(new RegExp(`<a[^>]*href="${path}"[^>]*hreflang="${l}"[^>]*>|<a[^>]*hreflang="${l}"[^>]*href="${path}"[^>]*>`))?.[0];
        if (!a) return `no ${l.toUpperCase()} switch link to ${path} with hreflang`;
        if ((l === lang) !== /aria-current="true"/.test(a)) return `aria-current wrong on ${l.toUpperCase()} switch`;
      }
      return true;
    }),
    c('footer', () => {
      const f = page().match(/<footer class="site-footer"[\s\S]*?<\/footer>/)?.[0] ?? '';
      const missing = [url.slice(SITE.length - 1), 'https://buildroom.schmoller.nl/', '/algemene-voorwaarden/'].filter((h) => !f.includes(`href="${h}"`));
      if (missing.length) return `footer links missing: ${missing.join(', ')}`;
      return !/href="\/algemene-voorwaarden-v[\d.]+\.pdf"/.test(f) || 'footer still links the old terms PDF';
    }),
  ];
}

// All CSS the built page uses: stylesheet assets plus inline <style> blocks.
function builtCss() {
  const assets = readdirSync(join(dist, 'assets')).filter((f) => f.endsWith('.css')).map((f) => readFileSync(join(dist, 'assets', f), 'utf8'));
  const inline = [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]);
  return [...assets, ...inline].join('');
}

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
