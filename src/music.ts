/**
 * The intro's music: Emerald's own, one track for the whole intro and title screen (152s, after
 * which the intro starts again, as on the GBA). Only once the player has said YES to sound.
 *
 * Inside the Game Boy on alexramalho.dev the page around the game plays it instead, as with the
 * sound effects (sound.ts): on a phone only the page that was tapped may make sound.
 */
import { EMBEDDED } from './controls';

const SRC = 'assets/intro/intro-music.m4a';

let wanted = false;
let audio: HTMLAudioElement | undefined;

export function allowMusic(on: boolean) {
  wanted = on;
}

/** Play the track from `at` seconds in. */
export function playMusic(at = 0) {
  if (!wanted) return;
  if (EMBEDDED) {
    window.parent.postMessage({ kind: 'music', action: 'play', src: new URL(SRC, location.href).href, at }, '*');
    return;
  }
  audio ??= new Audio(SRC);
  const music = audio;
  music.volume = 1;
  const seek = () => { music.currentTime = at; };
  if (music.readyState >= 1) seek();
  else music.addEventListener('loadedmetadata', seek, { once: true });
  music.play().catch(() => {});
}

/** Fade the track out over `ms`. */
export function stopMusic(ms = 500) {
  if (EMBEDDED) {
    window.parent.postMessage({ kind: 'music', action: 'stop', ms }, '*');
    return;
  }
  const music = audio;
  if (!music) return;
  const from = music.volume, start = performance.now();
  const step = () => {
    const k = Math.min(1, (performance.now() - start) / ms);
    music.volume = from * (1 - k);
    if (k < 1) requestAnimationFrame(step);
    else music.pause();
  };
  step();
}
