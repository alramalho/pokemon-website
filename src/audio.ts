/**
 * The game's sounds, music and intro video, with no ties to the rest of the game, so the Game Boy
 * page on alexramalho.dev can load this same module from here (a build has it at the top as
 * sound.js, see vite.config.ts) and play them itself: on a phone, only the page that was tapped may
 * make sound or start a video, and the taps land on the Game Boy's buttons, not on the game.
 * sound.ts, music.ts and TitleScene decide which page plays them.
 *
 * The effects are Emerald's own, recorded from pret/pokeemerald built and run in mGBA
 * (assets/sounds/):
 *
 *   bump   walking into a wall, again with every push (SE_WALL_HIT)
 *   door   going through a door or down the stairs (SE_DOOR)
 *   blip   turning a page of dialogue, picking an answer (SE_SELECT)
 *   item   receiving something (MUS_OBTAIN_ITEM, the fanfare)
 *   warp   opening a project out of the game (SE_M_TELEPORT, Teleport)
 */
export type Sound = 'bump' | 'door' | 'blip' | 'item' | 'warp';

let context: AudioContext | undefined;
let master: GainNode | undefined;

let silence: HTMLAudioElement | undefined;

/**
 * Browsers only allow sound after the first press or tap, so start it then. On an iPhone in
 * silent mode Web Audio is muted as well, unless the page counts as playing media: ask for that
 * directly where Safari can (audioSession, 17.4+), and elsewhere play a moment of silence as an
 * ordinary audio file, which puts the page in the same mode. A silent sample through Web Audio
 * wakes it fully on older WebKit.
 */
export function unlockSound() {
  latestVideo?.unlock();
  const session = (navigator as any).audioSession;
  if (session && session.type !== 'playback') session.type = 'playback';
  if (!silence) {
    silence = new Audio(silentWav());
    silence.setAttribute('playsinline', '');
    silence.play().catch(() => { silence = undefined; }); // try again on the next tap
  }
  if (!context) {
    const Context = window.AudioContext || (window as any).webkitAudioContext;
    context = new Context();
    master = context.createGain();
    master.gain.value = 0.8;
    master.connect(context.destination);
    loadSounds(context);
    const blank = context.createBufferSource();
    blank.buffer = context.createBuffer(1, 1, 22050);
    blank.connect(context.destination);
    blank.start(0);
  }
  if (context.state === 'suspended') void context.resume();
}

/** A tenth of a second of silence, as a WAV file in a data URL. */
function silentWav() {
  const rate = 8000, samples = 800;
  const bytes = new Uint8Array(44 + samples);
  const view = new DataView(bytes.buffer);
  const text = (at: number, s: string) => [...s].forEach((c, i) => view.setUint8(at + i, c.charCodeAt(0)));
  text(0, 'RIFF'); view.setUint32(4, 36 + samples, true); text(8, 'WAVE');
  text(12, 'fmt '); view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true);
  view.setUint32(24, rate, true); view.setUint32(28, rate, true); view.setUint16(32, 1, true); view.setUint16(34, 8, true);
  text(36, 'data'); view.setUint32(40, samples, true);
  bytes.fill(128, 44); // 8-bit silence sits at the middle value
  let binary = '';
  bytes.forEach((b) => { binary += String.fromCharCode(b); });
  return 'data:audio/wav;base64,' + btoa(binary);
}

// The recordings sit beside a build's copy of this module (assets/), or at the top of the dev server.
const SOUNDS = new URL(import.meta.env.DEV ? '/assets/sounds/' : 'sounds/', import.meta.url);
const NAMES: Sound[] = ['bump', 'door', 'blip', 'item', 'warp'];
const buffers = new Map<Sound, AudioBuffer>();

function loadSounds(ac: AudioContext) {
  for (const name of NAMES) {
    fetch(new URL(`${name}.wav`, SOUNDS))
      .then((response) => response.arrayBuffer())
      .then((data) => ac.decodeAudioData(data))
      .then((buffer) => buffers.set(name, buffer))
      .catch(() => {});
  }
}

export function playSound(sound: Sound) {
  const buffer = buffers.get(sound);
  if (!context || !master || context.state !== 'running' || !buffer) return;
  const source = context.createBufferSource();
  source.buffer = buffer;
  source.connect(master);
  source.start();
}

let music: HTMLAudioElement | undefined;
let musicFade = 0;

/** Play a music file from `at` seconds in (the intro's: music.ts). */
export function playMusic(src: string, at: number) {
  cancelAnimationFrame(musicFade);
  const url = new URL(src, location.href).href;
  if (!music || music.src !== url) {
    music?.pause();
    music = new Audio(url);
    music.setAttribute('playsinline', '');
  }
  const track = music;
  track.volume = 1;
  const seek = () => { track.currentTime = at; };
  if (track.readyState >= 1) seek();
  else track.addEventListener('loadedmetadata', seek, { once: true });
  track.play().catch(() => {});
}

/** Fade the music out over `ms` (0: just pause it). */
export function stopMusic(ms: number) {
  const track = music;
  if (!track) return;
  cancelAnimationFrame(musicFade);
  if (ms <= 0) return track.pause();
  const from = track.volume, start = performance.now();
  const step = () => {
    const k = Math.min(1, (performance.now() - start) / ms);
    track.volume = from * (1 - k);
    if (k < 1) musicFade = requestAnimationFrame(step);
    else track.pause();
  };
  step();
}

/** What the intro video is doing, for the game to keep time by. */
export interface VideoState { t: number; waiting: boolean; ended: boolean; buffered: number; refused: boolean }
export interface Rect { left: number; top: number; width: number; height: number }

let latestVideo: IntroVideo | undefined;

/**
 * The intro's video (TitleScene): a <video> laid over the game's screen. Phones only start a video
 * from a tap on its own page, so every tap (unlockSound) starts it, and stops it again until it's
 * wanted: by the time the player has answered "Play with sound?", it's allowed to play.
 */
export class IntroVideo {
  readonly el: HTMLVideoElement;
  private wanted = false;
  private refused = false;

  constructor(src: string) {
    const el = this.el = document.createElement('video');
    Object.assign(el, { src, muted: true, playsInline: true, preload: 'auto' });
    el.setAttribute('playsinline', '');
    el.setAttribute('muted', '');
    Object.assign(el.style, { position: 'fixed', pointerEvents: 'none', opacity: '0', transition: 'opacity 0.6s', zIndex: '5' });
    document.body.appendChild(el);
    latestVideo = this;
  }

  /** From a tap: start it, so it may play later, and stop it again unless it's wanted already. */
  unlock() {
    if (this.wanted && !this.el.paused) return;
    this.el.play().then(() => {
      this.refused = false;
      if (!this.wanted) this.el.pause();
    }, () => {});
  }

  play() {
    this.wanted = true;
    this.el.play().then(() => { this.refused = false; }, () => { this.refused = true; });
  }

  seek(t: number) {
    this.el.currentTime = t;
    if (this.wanted) this.play();
  }

  show(on: boolean) {
    this.el.style.opacity = on ? '1' : '0';
  }

  place(r: Rect) {
    Object.assign(this.el.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` });
  }

  remove() {
    this.wanted = false;
    this.el.pause();
    this.el.remove();
    if (latestVideo === this) latestVideo = undefined;
  }

  state(): VideoState {
    const v = this.el;
    return {
      t: v.currentTime,
      waiting: v.readyState < 3 || v.paused || v.seeking,
      ended: v.ended,
      buffered: v.buffered.length ? v.buffered.end(0) : 0,
      refused: this.refused,
    };
  }
}

let hosted: IntroVideo | undefined;
let inner: Rect | undefined; // where the game's screen is in the game's iframe
let ticking = 0;

/**
 * The Game Boy page's side of the intro video: the game sends { kind: 'video', method, args }
 * (load, play, seek, show, place, remove), and gets the video's state back every frame through
 * `reply`. `frame` says where the game's iframe is on the page.
 */
export function videoCommand(message: { method: string; args?: unknown[] }, frame: () => DOMRect,
  reply: (state: VideoState | null) => void) {
  const arg = message.args?.[0];
  if (message.method === 'load') {
    const src = new URL(String(arg), location.href).href;
    if (!hosted || hosted.el.src !== src) {
      hosted?.remove();
      hosted = new IntroVideo(src);
    }
    cancelAnimationFrame(ticking);
    const tick = () => {
      if (!hosted) return;
      if (inner) {
        const f = frame();
        hosted.place({ left: f.left + inner.left, top: f.top + inner.top, width: inner.width, height: inner.height });
      }
      reply(hosted.state());
      ticking = requestAnimationFrame(tick);
    };
    tick();
    return;
  }
  if (!hosted) return;
  if (message.method === 'play') hosted.play();
  if (message.method === 'seek') hosted.seek(Number(arg) || 0);
  if (message.method === 'show') hosted.show(!!arg);
  if (message.method === 'place') inner = arg as Rect;
  if (message.method === 'remove') {
    cancelAnimationFrame(ticking);
    hosted.remove();
    hosted = undefined;
    inner = undefined;
    reply(null);
  }
}
