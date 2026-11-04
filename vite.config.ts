import { defineConfig } from 'vite';

// Relative paths so the built game works from any folder on the website.
//
// Besides the game, the build has the 3D painting showcase as a module of its own, at the top
// as showcase.js, the opening of a project as another, project.js, and the sounds and music as
// sound.js: the Game Boy page on alexramalho.dev loads them from here to show a painting or a
// project over the whole page (src/showcase/, src/project/) and to play the game's sounds
// (src/audio.ts). vercel.json lets it do that from another site.
export default defineConfig({
  base: './',
  build: {
    chunkSizeWarningLimit: 1500, // Phaser alone is ~1.4 MB (~360 kB gzipped)
    rolldownOptions: {
      input: { index: 'index.html', showcase: 'src/showcase/index.ts', project: 'src/project/index.ts', sound: 'src/audio.ts' },
      preserveEntrySignatures: 'exports-only',
      output: {
        entryFileNames: (chunk) => (['showcase', 'project', 'sound'].includes(chunk.name) ? `${chunk.name}.js` : 'assets/[name]-[hash].js'),
      },
    },
  },
});
