import { defineConfig } from 'vite';
import { resolve, join } from 'node:path';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { ROUTES, pathFor, titleFor } from './src/routes.js';

const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

/**
 * One real HTML file per place (/ceramic-veneers/index.html ...), each with its own title and description,
 * so every place has a shareable address that works on a static host. They all boot the same app,
 * which reads the address and flies to that place.
 */
function pagePerPlace() {
  return {
    name: 'duval-page-per-place',
    apply: 'build',
    enforce: 'post',
    writeBundle(opts) {
      const dir = opts.dir;
      const html = readFileSync(join(dir, 'index.html'), 'utf8');
      for (const [id, r] of Object.entries(ROUTES)) {
        const page = html
          .replace(/<title>[^<]*<\/title>/, `<title>${esc(titleFor(id))}</title>`)
          .replace(/(<meta name="description" content=")[^"]*(")/, `$1${esc(r.description)}$2`);
        const out = join(dir, pathFor(id).slice(1));
        mkdirSync(out, { recursive: true });
        writeFileSync(join(out, 'index.html'), page);
      }
      // Unknown addresses get the home page (the app replaces the address with /).
      writeFileSync(join(dir, '404.html'), html);
    },
  };
}

// Absolute base: pages live at /, /ceramic-veneers/ and so on, and all share /assets/.
export default defineConfig({
  base: '/',
  plugins: [pagePerPlace()],
  build: {
    rolldownOptions: {
      input: {
        index: resolve(import.meta.dirname, 'index.html'),
        world: resolve(import.meta.dirname, 'world.html'),
      },
    },
  },
});
