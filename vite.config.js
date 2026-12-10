import { defineConfig } from 'vite';

// Puts the built CSS into a <style> block in index.html, so the first paint
// does not wait for a stylesheet request. Dev keeps the normal stylesheet.
// url() references in the CSS are absolute (/assets/…, /fonts/…), so they keep working inline.
function inlineCss() {
  return {
    name: 'inline-css',
    apply: 'build',
    enforce: 'post',
    generateBundle(_options, bundle) {
      const html = Object.values(bundle).find((file) => file.type === 'asset' && file.fileName === 'index.html');
      if (!html) return;
      let source = String(html.source);
      for (const [fileName, file] of Object.entries(bundle)) {
        if (file.type !== 'asset' || !fileName.endsWith('.css')) continue;
        const link = new RegExp(`<link[^>]*rel="stylesheet"[^>]*href="/${fileName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"[^>]*>\\s*`);
        if (!link.test(source)) continue;
        const css = String(file.source).replace(/<\/style/gi, '<\\/style');
        source = source.replace(link, '').replace('</head>', () => `<style>${css}</style>\n</head>`);
        delete bundle[fileName];
      }
      html.source = source;
    },
  };
}

export default defineConfig({
  plugins: [inlineCss()],
});
