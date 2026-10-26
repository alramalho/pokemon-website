/**
 * The game's side of the showcase (./index.ts). The game asks for a painting to be shown, then
 * passes on A and B, and hears back when it's over.
 *
 * Played on its own, the game shows it over its own page. Inside the Game Boy on the website the
 * game is an iframe in the Game Boy's screen, and the painting should come out of that screen, so
 * it asks the Game Boy page to show it over the whole page instead:
 *
 *   game → page  { kind: 'showcase-open', module, options }   load `module` and show this
 *   page → game  { kind: 'showcase-ack' }                      will do (straight away)
 *   page → game  { kind: 'showcase-ready' }                    it's on screen: hide the little one
 *   game → page  { kind: 'showcase-press', button }            A or B was pressed
 *   page → game  { kind: 'showcase-closed', choice }           it's over
 *   game → page  { kind: 'showcase-preload', module, images }  get ready: someone may look soon
 *
 * Rects in `options` are in the iframe's own CSS pixels; the page moves them onto itself. A page
 * that doesn't answer within a moment (an older Game Boy) gets the showcase drawn in the game.
 */
import { EMBEDDED, press } from '../controls';
import type { Choice, Rect, ShowcaseOptions } from './index';

type Callbacks = Pick<ShowcaseOptions, 'onReady' | 'onClose'>;
type Shown = Omit<ShowcaseOptions, 'onReady' | 'onClose' | 'onTap'>;

export interface InGameShowcase { press(button: 'a' | 'b'): void }

// Where the page can load this module from: the dev server serves the source, a build has it
// at the top as showcase.js (see vite.config.ts).
const MODULE_URL = import.meta.env.DEV
  ? new URL('/src/showcase/index.ts', location.href).href
  : new URL('showcase.js', location.href).href;

/**
 * Paintings are near: load the showcase's code and their pictures now, so looking at one starts
 * at once. Inside the Game Boy, the page does it (it's the one that will show them).
 */
export function preloadPaintings(images: string[]) {
  if (EMBEDDED) window.parent.postMessage({ kind: 'showcase-preload', module: MODULE_URL, images }, '*');
  else import('./index').then(({ preloadShowcase }) => preloadShowcase(images)).catch(() => {});
}

export function showPainting(shown: Shown, callbacks: Callbacks): InGameShowcase {
  return EMBEDDED ? onThePage(shown, callbacks) : inTheGame(shown, callbacks);
}

function inTheGame(shown: Shown, { onReady, onClose }: Callbacks): InGameShowcase {
  let pending: ('a' | 'b')[] | undefined = [];
  let showcase: { press(button: 'a' | 'b'): void } | undefined;
  import('./index').then(({ openShowcase }) => {
    showcase = openShowcase({ ...shown, onReady, onClose, onTap: tap });
    pending?.forEach((button) => showcase!.press(button));
    pending = undefined;
  }).catch(() => onClose('leave'));
  return { press: (button) => (showcase ? showcase.press(button) : pending?.push(button)) };
}

/** Taps on the on-screen A and B go through the game's buttons, like everything else. */
function tap(button: 'a' | 'b') {
  press(button);
}

function onThePage(shown: Shown, callbacks: Callbacks): InGameShowcase {
  let answered = false;
  let fallback: InGameShowcase | undefined;
  const listen = (event: MessageEvent) => {
    if (event.source !== window.parent) return;
    const data = event.data;
    if (data?.kind === 'showcase-ack') {
      answered = true;
    } else if (data?.kind === 'showcase-ready') {
      answered = true;
      callbacks.onReady?.();
    } else if (data?.kind === 'showcase-closed') {
      answered = true;
      window.removeEventListener('message', listen);
      callbacks.onClose(data.choice === 'collect' ? 'collect' : 'leave' satisfies Choice);
    }
  };
  window.addEventListener('message', listen);
  window.parent.postMessage({ kind: 'showcase-open', module: MODULE_URL, options: shown }, '*');
  // An older Game Boy page won't answer: show it here instead.
  setTimeout(() => {
    if (answered) return;
    window.removeEventListener('message', listen);
    fallback = inTheGame(shown, callbacks);
  }, 1000);
  return {
    press(button) {
      if (fallback) fallback.press(button);
      else window.parent.postMessage({ kind: 'showcase-press', button }, '*');
    },
  };
}

export type { Rect };
