import { defineConfig } from 'vite';
import { resolve } from 'node:path';

// Relative base so the build works on any host or sub-path.
export default defineConfig({
  base: './',
  build: {
    rolldownOptions: {
      input: {
        index: resolve(import.meta.dirname, 'index.html'),
        world: resolve(import.meta.dirname, 'world.html'),
      },
    },
  },
});
