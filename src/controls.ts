/**
 * The GBA's buttons, fed by the keyboard and, on the website, by the Game Boy's
 * buttons around the game. Every input source calls press()/release(), and the game only ever
 * asks about buttons. It lives outside Phaser so held keys survive map changes.
 */
export type Button = 'up' | 'down' | 'left' | 'right' | 'a' | 'b' | 'start' | 'fast';

/** Whether the game runs inside the Game Boy on alexramalho.dev (see the message listener below). */
export const EMBEDDED = window.parent !== window;

/** How much faster everything runs while `fast` (Space) is held. */
export const TURBO = 4;

const KEYS: Record<string, Button> = {
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  KeyZ: 'a', Enter: 'start', // Enter is START, as on Emerald emulators
  KeyX: 'b', Escape: 'b', Backspace: 'b',
  Space: 'fast', // hold to speed the game up, like an emulator's turbo
};

const held = new Set<Button>();
let presses = new Set<Button>();

export function press(button: Button) {
  if (!held.has(button)) {
    showOnGameBoy(button, true);
    if (button !== 'fast') heardKonami(button);
  }
  held.add(button);
  presses.add(button);
}

/**
 * The Konami code, however it's pressed (keys, the Game Boy's buttons, taps): the way out of
 * the game, to the plain portfolio. Inside the Game Boy the page shows it; played on its own,
 * the game goes to the page.
 */
const KONAMI: Button[] = ['up', 'up', 'down', 'down', 'left', 'right', 'left', 'right', 'b', 'a'];
const lastPresses: Button[] = [];
function heardKonami(button: Button) {
  lastPresses.push(button);
  if (lastPresses.length > KONAMI.length) lastPresses.shift();
  if (lastPresses.length < KONAMI.length || lastPresses.some((pressed, i) => pressed !== KONAMI[i])) return;
  lastPresses.length = 0;
  if (EMBEDDED) window.parent.postMessage({ kind: 'konami' }, '*');
  else location.href = 'https://alexramalho.dev/#portfolio';
}

export function release(button: Button) {
  if (held.has(button)) showOnGameBoy(button, false);
  held.delete(button);
}

/**
 * Inside the Game Boy on the website, tell the page when a button goes down or up, whatever
 * pressed it (a key or the Game Boy's own button), so it can show that button pressed.
 */
function showOnGameBoy(button: Button, down: boolean) {
  if (EMBEDDED) window.parent.postMessage({ kind: 'held', button, down }, '*');
}

export function isHeld(button: Button) {
  return held.has(button);
}

/**
 * Buttons pressed since the last call. Remembering presses (instead of only
 * checking what is down right now) means a tap shorter than one frame still counts.
 */
export function takePresses() {
  const taken = presses;
  presses = new Set();
  return taken;
}

window.addEventListener('keydown', (event) => {
  const button = KEYS[event.code];
  if (!button) return;
  event.preventDefault(); // stop arrows and space from scrolling the page
  if (!event.repeat) press(button);
});
window.addEventListener('keyup', (event) => {
  const button = KEYS[event.code];
  if (button) release(button);
});
window.addEventListener('blur', () => [...held].forEach(release));

/**
 * When the game runs inside the Game Boy on alexramalho.dev (in an iframe), the
 * page around it sends its buttons and keys here:
 *   { kind: 'button', button: 'up', down: true }  – a Game Boy button went down or up
 *   { kind: 'key', code: 'ArrowUp', down: true }  – a key pressed while the page had focus
 * Only the page we're embedded in may send them.
 */
window.addEventListener('message', (event) => {
  if (!EMBEDDED || event.source !== window.parent) return;
  const data = event.data;
  const button: Button | undefined =
    data?.kind === 'button' ? data.button : data?.kind === 'key' ? KEYS[data.code] : undefined;
  if (!button || !['up', 'down', 'left', 'right', 'a', 'b', 'start', 'fast'].includes(button)) return;
  if (data.down) press(button);
  else release(button);
});
