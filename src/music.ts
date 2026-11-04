/**
 * The intro's music: Emerald's own, one track for the whole intro and title screen (152s, after
 * which the intro starts again, as on the GBA). Only once the player has said YES to sound.
 * Inside the Game Boy the page around the game plays it, as with the sound effects (sound.ts).
 */
import { playMusic as playHere, stopMusic as stopHere } from './audio';
import { EMBEDDED } from './controls';
import { AUDIO_MODULE } from './sound';

const SRC = new URL('assets/intro/intro-music.m4a', location.href).href;

let wanted = false;

export function allowMusic(on: boolean) {
  wanted = on;
}

/** Play the track from `at` seconds in. */
export function playMusic(at = 0) {
  if (!wanted) return;
  if (EMBEDDED) window.parent.postMessage({ kind: 'music', action: 'play', src: SRC, at, module: AUDIO_MODULE }, '*');
  else playHere(SRC, at);
}

/** Fade the track out over `ms`. */
export function stopMusic(ms = 500) {
  if (EMBEDDED) window.parent.postMessage({ kind: 'music', action: 'stop', ms, module: AUDIO_MODULE }, '*');
  else stopHere(ms);
}
