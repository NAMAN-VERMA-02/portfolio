import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { head, pages, plain, site } from './src/data/meta.js';

// Fills in index.html for the home page, then writes the same file once per page with that page's own head.
function everyPage() {
  let out;
  const fill = (html, p) => html.replace('<!--head-->', () => head(p)).replace('<!--plain-->', () => plain(p));
  return {
    name: 'every-page',
    configResolved(c) { out = join(c.root, c.build.outDir); },
    transformIndexHtml: { order: 'pre', handler: (html, ctx) => (ctx.server ? fill(html, pages[0]) : html) },
    closeBundle() {
      const html = readFileSync(join(out, 'index.html'), 'utf8');
      if (!html.includes('<!--head-->') || !html.includes('<!--plain-->')) throw new Error('index.html lost its <!--head--> or <!--plain--> mark');
      const write = (file, text) => { mkdirSync(dirname(join(out, file)), { recursive: true }); writeFileSync(join(out, file), text); };
      for (const p of pages) write(join(p.path, 'index.html'), fill(html, p));
      write('404.html', html.replace('<!--head-->', '<title>Not found, Naman Verma</title>\n    <meta name="robots" content="noindex" />').replace('<!--plain-->', '<h1>Nothing at this address</h1><p><a href="/">Go home</a></p>'));
      write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages.map((p) => `  <url><loc>${site}${p.path}</loc></url>`).join('\n')}\n</urlset>\n`);
      write('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${site}/sitemap.xml\n`);
    },
  };
}

export default defineConfig({
  plugins: [react(), everyPage()],
});
