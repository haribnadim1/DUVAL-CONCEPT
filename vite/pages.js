// Vite plugin: one real HTML file per address, so every link works on a static host.
//   /<slug>/        the island, flying to that place      (copy of index.html, own title)
//   /info/<slug>/   the full page for that place          (page.html, pre-rendered)
//   /404.html       unknown addresses get the island home
// In dev, /info/<slug>/ is served from page.html (the browser renders it).

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { ROUTES, PAGE_PREFIX, pathFor, titleFor } from '../src/routes.js';
import { renderShell, pageTitle, pageDescription } from '../src/page/render.js';

const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

/** Set <title> and the meta description of an HTML document. */
function withMeta(html, title, description) {
  return html
    .replace(/<title>[^<]*<\/title>/, `<title>${esc(title)}</title>`)
    .replace(/(<meta name="description" content=")[^"]*(")/, `$1${esc(description)}$2`);
}

/** Fill the three empty slots of page.html. */
function fillShell(html, id) {
  const { header, main, footer, bodyClass } = renderShell(id);
  if (bodyClass) html = html.replace('<body class="pg">', `<body class="pg ${bodyClass}">`);
  return html
    .replace('<header class="pg-header" id="pageHeader"></header>', `<header class="pg-header" id="pageHeader">${header}</header>`)
    .replace('<main class="pg-main" id="page"></main>', `<main class="pg-main" id="page">${main}</main>`)
    .replace('<footer class="pg-footer" id="pageFooter"></footer>', `<footer class="pg-footer" id="pageFooter">${footer}</footer>`);
}

function write(dir, rel, html) {
  mkdirSync(join(dir, rel), { recursive: true });
  writeFileSync(join(dir, rel, 'index.html'), html);
}

export function pagesPlugin() {
  return {
    name: 'duval-pages',

    configureServer(server) {
      const re = new RegExp(`^/${PAGE_PREFIX}/[^/?]+/?(\\?.*)?$`);
      server.middlewares.use((req, _res, next) => {
        if (re.test(req.url)) req.url = '/page.html';
        next();
      });
    },

    writeBundle({ dir }) {
      const island = readFileSync(join(dir, 'index.html'), 'utf8');
      const page = readFileSync(join(dir, 'page.html'), 'utf8');
      for (const [id, r] of Object.entries(ROUTES)) {
        write(dir, pathFor(id).slice(1), withMeta(island, titleFor(id), r.description));
        write(dir, `${PAGE_PREFIX}/${r.path}`, fillShell(withMeta(page, pageTitle(id), pageDescription(id)), id));
      }
      writeFileSync(join(dir, '404.html'), island);
      // Test page (WhatsApp moon), reachable only by its address /dummy/.
      write(dir, 'dummy', readFileSync(join(dir, 'dummy.html'), 'utf8'));
    },
  };
}
