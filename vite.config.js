import { defineConfig } from 'vite';
import { resolve } from 'node:path';
import { algemeneVoorwaarden } from './scripts/av/vite-plugin.mjs';

// Puts the built CSS into a <style> block in each HTML page, so the first paint
// does not wait for a stylesheet request. Dev keeps the normal stylesheet.
// url() references in the CSS are absolute (/assets/…, /fonts/…), so they keep working inline.
function inlineCss() {
  return {
    name: 'inline-css',
    apply: 'build',
    enforce: 'post',
    generateBundle(_options, bundle) {
      const pages = Object.values(bundle).filter((file) => file.type === 'asset' && file.fileName.endsWith('.html'));
      const cssFiles = Object.entries(bundle).filter(([fileName, file]) => file.type === 'asset' && fileName.endsWith('.css'));
      const inlined = new Set();
      for (const page of pages) {
        let source = String(page.source);
        for (const [fileName, file] of cssFiles) {
          const link = new RegExp(`<link[^>]*rel="stylesheet"[^>]*href="/${fileName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"[^>]*>\\s*`);
          if (!link.test(source)) continue;
          const css = String(file.source).replace(/<\/style/gi, '<\\/style');
          source = source.replace(link, '').replace('</head>', () => `<style>${css}</style>\n</head>`);
          inlined.add(fileName);
        }
        page.source = source;
      }
      for (const fileName of inlined) delete bundle[fileName];
    },
  };
}

export default defineConfig({
  plugins: [algemeneVoorwaarden(), inlineCss()],
  build: {
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
        av: resolve(import.meta.dirname, 'algemene-voorwaarden/index.html'),
        buildroom: resolve(import.meta.dirname, 'buildroom/index.html'),
        en: resolve(import.meta.dirname, 'en/buildroom/index.html'),
      },
    },
  },
});
