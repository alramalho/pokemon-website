/**
 * The GBA's buttons, fed by the keyboard. Every input source (keys now, touch
 * buttons on the page later) calls press()/release(), and the game only ever
 * asks about buttons. It lives outside Phaser so held keys survive map changes.
 */
export type Button = 'up' | 'down' | 'left' | 'right' | 'a' | 'b' | 'fast';

/** How much faster everything runs while `fast` (Space) is held. */
export const TURBO = 4;

const KEYS: Record<string, Button> = {
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  KeyZ: 'a', Enter: 'a',
  KeyX: 'b', Escape: 'b', Backspace: 'b',
  Space: 'fast', // hold to speed the game up, like an emulator's turbo
};

const held = new Set<Button>();
let presses = new Set<Button>();

export function press(button: Button) {
  held.add(button);
  presses.add(button);
}

export function release(button: Button) {
  held.delete(button);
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
window.addEventListener('blur', () => held.clear());
