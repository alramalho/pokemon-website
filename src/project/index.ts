/**
 * A project, opened from its desk: the little screen on the desk lifts out of the game, spins
 * round like something you just found, and opens up into the project itself (the real site,
 * live) over the whole page. A pill in the corner says what it is and when, and takes you back:
 * the site folds back into its little screen, and the screen drops back onto the desk.
 *
 * Like the showcase (../showcase/), it stands alone, with no game code in it: inside the Game Boy
 * on alexramalho.dev the game is an iframe in the Game Boy's screen, and the project has to come
 * out of that screen, so the Game Boy page loads this same module from the game's server and
 * shows it over the whole page. See ./inGame.ts.
 *
 * All of it is CSS 3D, moved by transforms only: the site is laid out once at its full size and
 * scaled down to the screen, so it never reflows while it grows.
 */

export interface Rect { x: number; y: number; width: number; height: number }

export interface ProjectOptions {
  url: string; // the site
  label: string; // 'heyjarvis.co'
  date: string; // '2023'
  note?: string; // 'archived', 'live site'
  mini: string; // the desk's screen as drawn in the game (an image URL, usually a data: URL)
  from: Rect; // where that screen is on the page right now
  onClose: () => void;
}

export interface OpenProject {
  /** Back to the game (B, or the pill). */
  close(): void;
}

// Timings, in seconds.
const LIFT = 0.4; // off the desk
const SPIN = [0.25, 1.3]; // two turns, slowing down, flying to the middle
const OPEN = [1.3, 1.9]; // growing into the site
const WAIT = 8; // longest it hovers, waiting for a slow site, before opening anyway
const SHUT = 0.75; // back into the screen, and onto the desk

const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
const span = (t: number, [a, b]: number[]) => clamp01((t - a) / (b - a));
const easeOut = (t: number) => 1 - (1 - t) ** 3;
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const mixRect = (a: Rect, b: Rect, t: number): Rect => ({
  x: mix(a.x, b.x, t), y: mix(a.y, b.y, t), width: mix(a.width, b.width, t), height: mix(a.height, b.height, t),
});

// The game's font, for the pill: from the game's own server, wherever this module runs.
let font: Promise<unknown> | undefined;
function loadFont() {
  font ??= new FontFace('Emerald', `url(${new URL('/assets/emerald/pokemon-emerald-pro.ttf', import.meta.url)})`)
    .load().then((face) => document.fonts.add(face)).catch(() => {});
  return font;
}

export function openProject(options: ProjectOptions): OpenProject {
  loadFont();
  const page = (): Rect => ({ x: 0, y: 0, width: window.innerWidth, height: window.innerHeight });
  const { root, screen, front, site, pixels, back, scrim, pill } = build(options);
  document.body.append(root);

  // Where the screen hovers mid-spin: the middle of the page, as big as fits nicely, the shape
  // of the little screen.
  const middle = (): Rect => {
    const { width, height } = page();
    const aspect = options.from.width / options.from.height;
    const w = Math.min(width * 0.5, height * 0.42 * aspect, 360);
    return { x: (width - w) / 2, y: (height - w / aspect) / 2, width: w, height: w / aspect };
  };
  const lifted: Rect = (() => {
    const { x, y, width, height } = options.from;
    const k = 1.25;
    return { x: x - (width * (k - 1)) / 2, y: y - height * 0.6, width: width * k, height: height * k };
  })();

  // The screen is laid out at the size of the page and moved and scaled onto `rect`, turned
  // `turn` degrees about its upright axis.
  const place = (rect: Rect, turn: number) => {
    const full = page();
    Object.assign(screen.style, { width: `${full.width}px`, height: `${full.height}px` });
    const sx = rect.width / full.width;
    const sy = rect.height / full.height;
    screen.style.transform = `translate(${rect.x}px, ${rect.y}px) translate(${rect.width / 2}px, ${rect.height / 2}px)`
      + ` rotateY(${turn}deg) translate(${-rect.width / 2}px, ${-rect.height / 2}px) scale(${sx}, ${sy})`;
    // Its rounded corners and edge, in screen pixels however it's scaled.
    const r = mix(6, 0, clamp01((rect.width - middle().width) / Math.max(1, full.width - middle().width)));
    screen.style.borderRadius = `${r / sx}px / ${r / sy}px`;
    // Turned away, it shows its back. (One flat face, not two in 3D: a site in a 3D face can
    // leak past its edges.)
    const away = Math.cos((turn * Math.PI) / 180) < 0;
    back.style.display = away ? '' : 'none';
    front.style.visibility = away ? 'hidden' : 'visible';
  };

  let loaded = false;
  site.addEventListener('load', () => (loaded = true), { once: true });
  site.src = options.url;

  let start = performance.now();
  let phase: 'opening' | 'open' | 'shutting' | 'gone' = 'opening';
  let hovering = 0; // seconds spent waiting for the site, mid-air
  let shutFrom: Rect = page();
  let frame = 0;

  const tick = (now: number) => {
    frame = requestAnimationFrame(tick);
    const t = (now - start) / 1000;
    if (phase === 'opening') {
      // Hold in the middle, gently bobbing, until the site has loaded (or it's taking too long).
      let at = t;
      if (t > OPEN[0] && !loaded && hovering < WAIT) {
        hovering = t - OPEN[0];
        at = OPEN[0];
      } else if (hovering) {
        at = t - hovering;
      }
      const lift = easeOut(clamp01(at / LIFT));
      const spin = easeOut(span(at, SPIN));
      const open = easeInOut(span(at, OPEN));
      let rect = mixRect(options.from, lifted, lift);
      rect = mixRect(rect, middle(), spin);
      rect = mixRect(rect, page(), open);
      if (at === OPEN[0] && hovering) rect = { ...rect, y: rect.y + Math.sin(t * 3) * 4 };
      place(rect, spin * 720);
      scrim.style.opacity = String(0.55 * clamp01(at / 0.6));
      pixels.style.opacity = String(1 - clamp01((open - 0.35) / 0.5));
      site.style.visibility = open > 0 ? 'visible' : 'hidden';
      if (open >= 1) {
        phase = 'open';
        cancelAnimationFrame(frame);
        root.style.pointerEvents = 'auto';
        pill.style.opacity = '';
        pill.classList.add('shown');
        pixels.style.display = 'none';
      }
    } else if (phase === 'shutting') {
      const k = clamp01(t / SHUT);
      const shrink = easeInOut(clamp01(k / 0.55));
      const drop = easeInOut(clamp01((k - 0.4) / 0.6));
      let rect = mixRect(shutFrom, middle(), shrink);
      rect = mixRect(rect, options.from, drop);
      place(rect, -360 * drop);
      pixels.style.opacity = String(clamp01(shrink / 0.6));
      site.style.visibility = shrink < 0.6 ? 'visible' : 'hidden';
      scrim.style.opacity = String(0.55 * (1 - drop));
      if (k >= 1) {
        phase = 'gone';
        cancelAnimationFrame(frame);
        root.remove();
        window.removeEventListener('keydown', onKey);
        window.removeEventListener('resize', onResize);
        options.onClose();
      }
    }
  };
  place(options.from, 0);
  frame = requestAnimationFrame(tick);

  const close = () => {
    if (phase === 'shutting' || phase === 'gone') return;
    cancelAnimationFrame(frame);
    // From wherever it is now (fully open, or still on its way).
    const box = screen.getBoundingClientRect();
    shutFrom = phase === 'open' ? page() : { x: box.x, y: box.y, width: box.width, height: box.height };
    phase = 'shutting';
    root.style.pointerEvents = 'none';
    pill.classList.remove('shown');
    pixels.style.display = '';
    start = performance.now();
    frame = requestAnimationFrame(tick);
  };
  const onKey = (event: KeyboardEvent) => {
    if (event.code === 'Escape') close();
  };
  const onResize = () => phase === 'open' && place(page(), 0);
  window.addEventListener('keydown', onKey);
  window.addEventListener('resize', onResize);
  pill.querySelector('.back')!.addEventListener('click', close);
  return { close };
}

/** The pieces: a dimmed page, the screen (the site, its pixel picture over it; its back), and the pill. */
function build(options: ProjectOptions) {
  const root = document.createElement('div');
  // touch-action: the Game Boy page allows no gestures at all (no zooming), but the site has to scroll.
  root.style.cssText = 'position:fixed;inset:0;z-index:2147483000;pointer-events:none;overflow:hidden;perspective:1400px;touch-action:auto;';
  const style = document.createElement('style');
  // The pill is Emerald's own text box (see the game's Dialogue.ts), in its font, two pixels to
  // each of the game's (one and a half on a phone).
  style.textContent = `
    .project-pill { --px: 2px; position: absolute; top: max(10px, env(safe-area-inset-top)); left: max(10px, env(safe-area-inset-left));
      display: flex; align-items: flex-start; gap: calc(3 * var(--px)); opacity: 0; transform: translateY(-8px);
      transition: opacity .3s, transform .3s; font: calc(16 * var(--px)) / calc(15 * var(--px)) Emerald, monospace;
      -webkit-font-smoothing: none; font-smooth: never; }
    @media (max-width: 600px) { .project-pill { --px: 1.5px; } }
    .project-pill.shown { opacity: 1; transform: none; }
    .project-pill > * { position: relative; display: flex; align-items: center; gap: calc(6 * var(--px)); margin: 0; font: inherit;
      padding: calc(5 * var(--px)) calc(9 * var(--px)) calc(6 * var(--px)) calc(8 * var(--px));
      background: #f8f8f8; border: calc(2 * var(--px)) solid #383850; border-radius: calc(2 * var(--px));
      box-shadow: inset 0 0 0 calc(2 * var(--px)) #f8f8f8, inset 0 0 0 calc(3 * var(--px)) #78a8c8, 0 calc(2 * var(--px)) 0 rgba(0,0,0,.18);
      color: #606060; text-shadow: var(--px) var(--px) 0 #d0d0c8; text-decoration: none; text-align: left; cursor: pointer;
      opacity: .82; transition: opacity .15s; }
    .project-pill > *:hover, .project-pill > *:focus-visible { opacity: 1; outline: none; }
    .project-pill .arrow { width: 0; height: 0; flex: none; border-style: solid; border-color: transparent #d05050 transparent transparent;
      border-width: calc(4 * var(--px)) calc(4 * var(--px)) calc(4 * var(--px)) 0; filter: drop-shadow(var(--px) var(--px) 0 #f0b0a8); }
    .project-pill > *:hover .arrow { animation: project-nudge .5s steps(2) infinite; }
    @keyframes project-nudge { 50% { transform: translateX(calc(-2 * var(--px))); } }
    .project-pill .words { display: flex; flex-direction: column; gap: calc(1 * var(--px)); }
    .project-pill .when { color: #a0a0a0; text-shadow: var(--px) var(--px) 0 #e0e0d8; }
  `;
  const scrim = document.createElement('div');
  scrim.style.cssText = 'position:absolute;inset:0;opacity:0;background:radial-gradient(ellipse at 50% 45%, rgba(30,28,48,.55), rgba(6,6,12,.92));';

  const screen = document.createElement('div');
  screen.style.cssText = `position:absolute;left:0;top:0;transform-origin:0 0;overflow:hidden;touch-action:auto;
    will-change:transform;box-shadow:0 18px 60px rgba(0,0,0,.45);`;
  const face = 'position:absolute;inset:0;border-radius:inherit;overflow:hidden;touch-action:auto;';
  const front = document.createElement('div');
  front.style.cssText = face + 'background:#1b1c20;';
  const site = document.createElement('iframe');
  site.title = options.label;
  site.allow = 'clipboard-write; fullscreen; autoplay';
  site.referrerPolicy = 'strict-origin-when-cross-origin';
  site.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;border:0;visibility:hidden;background:#fff;touch-action:auto;';
  const pixels = document.createElement('img');
  pixels.src = options.mini;
  pixels.alt = '';
  pixels.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;image-rendering:pixelated;pointer-events:none;';
  front.append(site, pixels);
  const back = document.createElement('div');
  back.style.cssText = face + `
    background:linear-gradient(160deg,#3a3c44,#1b1c20 60%);box-shadow:inset 0 0 0 3px #0e0f12;`;
  screen.append(front, back);

  const pill = document.createElement('div');
  pill.className = 'project-pill';
  const goBack = document.createElement('button');
  goBack.className = 'back';
  goBack.type = 'button';
  goBack.setAttribute('aria-label', 'Back to the game');
  goBack.innerHTML = '<span class="arrow"></span>';
  const words = document.createElement('span');
  words.className = 'words';
  const name = document.createElement('span');
  name.textContent = options.label;
  const when = document.createElement('span');
  when.className = 'when';
  when.textContent = [options.date, options.note].filter(Boolean).join(' - ');
  words.append(name, when);
  goBack.append(words);
  pill.append(goBack);

  root.append(style, scrim, screen, pill);
  return { root, screen, front, site, pixels, back, scrim, pill };
}
