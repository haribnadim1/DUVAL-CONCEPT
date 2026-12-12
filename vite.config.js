import { defineConfig } from 'vite';
import { resolve } from 'node:path';
import { pagesPlugin } from './vite/pages.js';

// Absolute base: pages live at /, /ceramic-veneers/, /info/ceramic-veneers/ ... and all share /assets/.
export default defineConfig({
  base: '/',
  plugins: [pagesPlugin()],
  build: {
    rolldownOptions: {
      input: {
        index: resolve(import.meta.dirname, 'index.html'),
        world: resolve(import.meta.dirname, 'world.html'),
        page: resolve(import.meta.dirname, 'page.html'),
        dummy: resolve(import.meta.dirname, 'dummy.html'),   // test page, not linked anywhere
      },
    },
  },
});
