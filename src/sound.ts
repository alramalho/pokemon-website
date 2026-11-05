/**
 * Sound effects (Emerald's own, played by audio.ts). Inside the Game Boy on alexramalho.dev the page
 * around the game plays them, with that same module loaded from here: on a phone, only the page
 * that was tapped may make sound, and the taps land on the Game Boy's buttons, not on the game.
 */
import { playSound, unlockSound, type Sound } from './audio';
import { EMBEDDED } from './controls';

export type { Sound };

// Where the page can load audio.ts from: the dev server serves the source, a build has it at the
// top as sound.js (see vite.config.ts). Every sound and music message says so.
export const AUDIO_MODULE = import.meta.env.DEV
  ? new URL('/src/audio.ts', location.href).href
  : new URL('sound.js', location.href).href;

// Browsers only allow sound after the first press or tap, so start it then. (Inside the Game
// Boy, the page starts its own.)
if (!EMBEDDED) {
  for (const event of ['keydown', 'pointerdown', 'touchend', 'click']) {
    window.addEventListener(event, unlockSound, { passive: true });
  }
} else {
  window.parent.postMessage({ kind: 'sound-module', module: AUDIO_MODULE }, '*'); // so it's ready
}

export function play(sound: Sound) {
  if (EMBEDDED) window.parent.postMessage({ kind: 'sound', sound, module: AUDIO_MODULE }, '*');
  else playSound(sound);
}
