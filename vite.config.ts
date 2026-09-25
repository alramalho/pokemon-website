import { defineConfig } from 'vite';

// Relative paths so the built game works from any folder on the website.
export default defineConfig({
  base: './',
  build: { chunkSizeWarningLimit: 1500 }, // Phaser alone is ~1.4 MB (~360 kB gzipped)
});
