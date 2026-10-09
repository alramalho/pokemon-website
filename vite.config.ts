import { defineConfig } from 'vite';

// Relative paths so the built game works from any folder on the website.
//
// Besides the game, the build has the 3D painting showcase as a module of its own, at the top
// as showcase.js: the Game Boy page on alexramalho.dev loads it from here to show a painting over
// the whole page (src/showcase/). vercel.json lets it do that from another site.
export default defineConfig({
  base: './',
  build: {
    chunkSizeWarningLimit: 1500, // Phaser alone is ~1.4 MB (~360 kB gzipped)
    rolldownOptions: {
      input: { index: 'index.html', showcase: 'src/showcase/index.ts' },
      preserveEntrySignatures: 'exports-only',
      output: {
        entryFileNames: (chunk) => (chunk.name === 'showcase' ? 'showcase.js' : 'assets/[name]-[hash].js'),
      },
    },
  },
});
