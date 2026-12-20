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

/** What the intro video (and its synced music) is doing, for the game to keep time by. */
export interface VideoState {
  t: number;
  waiting: boolean;
  ended: boolean;
  buffered: number;
  refused: boolean;
  musicT?: number;
  musicEnded?: boolean;
}
export interface Rect { left: number; top: number; width: number; height: number }

const BUFFER_AHEAD = 2; // seconds to buffer on both video and audio before starting/resuming
const BUFFER_WAIT_MS = 1500; // fallback if a mobile browser caps paused buffering below BUFFER_AHEAD
const DRIFT_SOFT = 0.05; // seconds: gently nudge muted video playbackRate to stay locked to audio
const DRIFT_HARD = 0.35; // seconds: snap muted video to audio if drift grows large (e.g. tab switch)

const isAbort = (err: unknown) => (err as { name?: string } | null)?.name === 'AbortError';

function bufferedAhead(media: HTMLMediaElement, at: number): number {
  const b = media.buffered;
  for (let i = 0; i < b.length; i++) {
    if (b.start(i) <= at + 0.25 && b.end(i) >= at) return Math.max(0, b.end(i) - at);
  }
  return 0;
}

function hasEnoughBuffer(media: HTMLMediaElement, at: number): boolean {
  if (media.seeking || media.readyState < 3) return false;
  if (media.readyState >= 4) return true;
  const remaining = Number.isFinite(media.duration) ? Math.max(0, media.duration - at) : BUFFER_AHEAD;
  return bufferedAhead(media, at) >= Math.min(BUFFER_AHEAD, Math.max(0.25, remaining - 0.1));
}

function setTime(media: HTMLMediaElement, at: number) {
  if (media.readyState >= 1 && Math.abs(media.currentTime - at) > 0.03) {
    media.currentTime = at;
  }
}

let font: Promise<unknown> | undefined;
function loadFont() {
  font ??= new FontFace('Emerald', `url(${new URL('/assets/emerald/pokemon-emerald-pro.ttf', import.meta.url)})`)
    .load().then((face) => document.fonts.add(face)).catch(() => {});
  return font;
}

let latestVideo: IntroVideo | undefined;

/**
 * The intro's video and companion music (TitleScene): a <video> laid over the game's screen and
 * an <audio> kept in lockstep with it. Both preload together from the start, unlock on the first
 * tap (phones only allow playback from a tap on the page), buffer until both are ready at the
 * target timestamp before playing, pause together on any stall, and correct A/V drift by nudging
 * the muted video's playbackRate to match the audio clock.
 */
export class IntroVideo {
  readonly el: HTMLVideoElement;
  readonly musicSrc?: string;
  private readonly audio?: HTMLAudioElement;
  private readonly hintWrap: HTMLDivElement;
  private readonly hintPill: HTMLDivElement;
  private hintTimer = 0;
  private wanted = false;
  private withSound = false;
  private playing = false;
  private looping = false;
  private fading = false;
  private fadeFrame = 0;
  private target = 0;
  private readySince = 0;
  private startedAt = 0;
  private refused = false;
  private audioFailed = false;
  private videoUnlocked = false;
  private audioUnlocked = false;
  private readonly onMedia = () => this.sync();
  private readonly onAudioError = () => { this.audioFailed = true; this.sync(); };

  constructor(src: string, musicSrc?: string) {
    this.musicSrc = musicSrc;
    const el = this.el = document.createElement('video');
    Object.assign(el, { src, muted: true, playsInline: true, preload: 'auto' });
    el.setAttribute('playsinline', '');
    el.setAttribute('muted', '');
    Object.assign(el.style, { position: 'fixed', pointerEvents: 'none', opacity: '0', transition: 'opacity 0.6s', zIndex: '5' });
    document.body.appendChild(el);
    const hintWrap = this.hintWrap = document.createElement('div');
    Object.assign(hintWrap.style, {
      position: 'fixed', pointerEvents: 'none', zIndex: '6',
      display: 'flex', alignItems: 'flex-end', justifyContent: 'center',
      boxSizing: 'border-box', paddingBottom: '4%',
    });
    const hintPill = this.hintPill = document.createElement('div');
    Object.assign(hintPill.style, {
      opacity: '0', transition: 'opacity 0.35s ease',
      background: 'rgba(16, 16, 24, 0.72)', color: '#f0f0f8',
      fontFamily: 'Emerald, monospace', lineHeight: '1.15', textAlign: 'center',
      textShadow: '1px 1px 0 #101018', maxWidth: '92%',
      borderRadius: '4px', WebkitFontSmoothing: 'none',
    });
    hintWrap.appendChild(hintPill);
    document.body.appendChild(hintWrap);
    for (const ev of ['loadedmetadata', 'canplay', 'canplaythrough', 'seeked', 'waiting', 'stalled']) {
      el.addEventListener(ev, this.onMedia);
    }
    if (musicSrc) {
      const a = this.audio = new Audio(musicSrc);
      a.preload = 'auto';
      a.setAttribute('playsinline', '');
      for (const ev of ['loadedmetadata', 'canplay', 'canplaythrough', 'seeked', 'waiting', 'stalled']) {
        a.addEventListener(ev, this.onMedia);
      }
      a.addEventListener('error', this.onAudioError);
    }
    latestVideo = this;
  }

  /** From a tap: unlock both elements so phones allow playback and begin fetching at t = 0. */
  unlock() {
    if (this.fading) return;
    if (!this.videoUnlocked && !this.playing && this.el.paused) {
      this.el.play().then(() => {
        this.refused = false;
        this.videoUnlocked = true;
        if (!this.playing) {
          this.el.pause();
          setTime(this.el, this.target);
        }
        this.sync();
      }, () => {});
    }
    const a = this.audio;
    if (a && !this.audioUnlocked && !this.audioFailed && !this.playing && a.paused && (!this.wanted || this.withSound)) {
      // First 3.5s of intro-music.m4a is silence, and volume = 0 silences desktop during unlock.
      a.volume = 0;
      a.play().then(() => {
        this.audioUnlocked = true;
        if (!this.playing) {
          a.pause();
          setTime(a, this.target);
        }
        this.sync();
      }, () => {});
    }
  }

  play(withSound = false) {
    cancelAnimationFrame(this.fadeFrame);
    this.fading = false;
    this.wanted = true;
    this.withSound = withSound;
    this.looping = false;
    this.playing = false;
    this.target = 0;
    this.readySince = 0;
    this.el.playbackRate = 1;
    if (!withSound && this.audio && !this.audio.paused) this.audio.pause();
    this.sync();
  }

  seek(t: number) {
    this.looping = false;
    this.target = t;
    this.playing = false;
    this.readySince = 0;
    this.el.playbackRate = 1;
    if (!this.el.paused) this.el.pause();
    setTime(this.el, t);
    const a = this.useAudio();
    if (a) {
      if (!a.paused) a.pause();
      setTime(a, t);
    }
    if (this.wanted) this.sync();
  }

  /** Loop only the video (title screen) while letting the music continue uninterrupted. */
  loopVideo(t: number) {
    this.looping = true;
    this.el.playbackRate = 1;
    setTime(this.el, t);
    if (this.wanted && !this.fading) this.startMedia(this.el, false);
  }

  /** Fade the music out over `ms` before leaving the scene. */
  fadeOut(ms: number) {
    this.fading = true;
    this.hint(null);
    cancelAnimationFrame(this.fadeFrame);
    const a = this.audio;
    if (!a || a.paused) return;
    if (ms <= 0) {
      a.pause();
      return;
    }
    const from = a.volume, start = performance.now();
    const step = () => {
      const k = Math.min(1, (performance.now() - start) / ms);
      a.volume = from * (1 - k);
      if (k < 1) this.fadeFrame = requestAnimationFrame(step);
      else a.pause();
    };
    step();
  }

  show(on: boolean) {
    this.el.style.opacity = on ? '1' : '0';
    if (!on) this.hint(null);
  }

  /** Show a gentle message over the bottom of the intro video, then fade it back out. */
  hint(text: string | null) {
    window.clearTimeout(this.hintTimer);
    this.hintTimer = 0;
    if (!text) {
      this.hintPill.style.opacity = '0';
      return;
    }
    void loadFont();
    this.hintPill.textContent = text;
    this.hintPill.style.opacity = '1';
    this.hintTimer = window.setTimeout(() => {
      this.hintPill.style.opacity = '0';
      this.hintTimer = 0;
    }, 2800);
  }

  place(r: Rect) {
    const box = { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` };
    Object.assign(this.el.style, box);
    Object.assign(this.hintWrap.style, box);
    const scale = r.width / 240;
    Object.assign(this.hintPill.style, {
      fontSize: `${Math.max(11, Math.round(13 * scale))}px`,
      padding: `${Math.max(3, Math.round(3 * scale))}px ${Math.max(6, Math.round(7 * scale))}px`,
      borderRadius: `${Math.max(3, Math.round(3 * scale))}px`,
    });
  }

  remove() {
    window.clearTimeout(this.hintTimer);
    cancelAnimationFrame(this.fadeFrame);
    this.wanted = false;
    this.playing = false;
    this.fading = true;
    for (const ev of ['loadedmetadata', 'canplay', 'canplaythrough', 'seeked', 'waiting', 'stalled']) {
      this.el.removeEventListener(ev, this.onMedia);
      this.audio?.removeEventListener(ev, this.onMedia);
    }
    this.audio?.removeEventListener('error', this.onAudioError);
    this.el.pause();
    this.el.remove();
    this.hintWrap.remove();
    this.audio?.pause();
    if (latestVideo === this) latestVideo = undefined;
  }

  private useAudio(): HTMLAudioElement | undefined {
    return this.withSound && !this.audioFailed ? this.audio : undefined;
  }

  private startMedia(media: HTMLMediaElement, isAudio: boolean) {
    media.play().then(() => {
      if (isAudio) this.audioUnlocked = true;
      else { this.refused = false; this.videoUnlocked = true; }
      if (!this.playing) this.sync();
    }, (err) => {
      if (isAbort(err)) return;
      if (isAudio) {
        this.audioFailed = true;
        this.sync();
      } else {
        this.refused = true;
      }
    });
  }

  private sync() {
    if (!this.wanted || this.fading) return;
    const v = this.el;
    const a = this.useAudio();

    if (this.looping) {
      if (v.playbackRate !== 1) v.playbackRate = 1;
      if (v.paused && !v.ended && !this.refused) this.startMedia(v, false);
      if (a && a.paused && !a.ended && a.readyState >= 3) {
        a.volume = 1;
        this.startMedia(a, true);
      }
      return;
    }

    if (!this.playing) {
      if (!v.seeking) setTime(v, this.target);
      if (a && !a.seeking) setTime(a, this.target);

      const vAtTarget = !v.seeking && v.readyState >= 2 && Math.abs(v.currentTime - this.target) <= 0.25;
      const aAtTarget = !a || (!a.seeking && a.readyState >= 2 && Math.abs(a.currentTime - this.target) <= 0.25);
      const vBuffered = vAtTarget && hasEnoughBuffer(v, this.target);
      const aBuffered = !a || (aAtTarget && hasEnoughBuffer(a, this.target));

      if (vAtTarget && aAtTarget) {
        if (!this.readySince) this.readySince = performance.now();
      } else {
        this.readySince = 0;
      }
      const timedOut = this.readySince > 0 && performance.now() - this.readySince >= BUFFER_WAIT_MS;

      if ((vBuffered && aBuffered) || (vAtTarget && aAtTarget && timedOut)) {
        setTime(v, this.target);
        v.playbackRate = 1;
        if (a) {
          setTime(a, this.target);
          a.volume = 1;
        }
        this.playing = true;
        this.readySince = 0;
        this.startedAt = performance.now();
        this.startMedia(v, false);
        if (a) this.startMedia(a, true);
        return;
      }

      // Hold whichever stream is already buffered at `target`; coax any unstarted stream (iOS).
      if (v.readyState >= 2 || (!v.paused && v.currentTime > this.target + 0.03)) {
        if (!v.paused) v.pause();
        if (!v.seeking) setTime(v, this.target);
      } else if (v.readyState < 2 && v.paused && !v.seeking && !this.refused) {
        this.startMedia(v, false);
      }

      if (a) {
        if (a.readyState >= 2 || (!a.paused && a.currentTime > this.target + 0.03)) {
          if (!a.paused) a.pause();
          if (!a.seeking) setTime(a, this.target);
        } else if (a.readyState < 2 && a.paused && !a.seeking && !this.audioFailed) {
          a.volume = 0;
          this.startMedia(a, true);
        }
      }
      return;
    }

    // Actively playing: pause both and re-buffer if either stream stalls.
    const minReady = performance.now() - this.startedAt < 500 ? 2 : 3;
    const vStalled = !v.ended && (v.seeking || v.readyState < minReady);
    const aStalled = !!a && !a.ended && (a.seeking || a.readyState < minReady);
    if (vStalled || aStalled) {
      this.target = vStalled ? v.currentTime : a!.currentTime;
      this.playing = false;
      this.readySince = 0;
      v.playbackRate = 1;
      if (!vStalled && !v.paused) {
        v.pause();
        setTime(v, this.target);
      }
      if (a && !aStalled && !a.paused) {
        a.pause();
        setTime(a, this.target);
      }
      return;
    }

    // Keep the muted video locked to the audio clock so A/V drift never accumulates.
    if (a && !a.paused && !a.ended && !v.paused && !v.ended) {
      const drift = v.currentTime - a.currentTime;
      if (Math.abs(drift) > DRIFT_HARD) {
        v.currentTime = a.currentTime;
        v.playbackRate = 1;
      } else if (Math.abs(drift) > DRIFT_SOFT) {
        v.playbackRate = 1 - Math.max(-0.08, Math.min(0.08, drift * 0.5));
      } else if (v.playbackRate !== 1) {
        v.playbackRate = 1;
      }
    }
  }

  state(): VideoState {
    this.sync();
    const v = this.el;
    const a = this.useAudio();
    const at = this.playing ? v.currentTime : this.target;
    const vBuf = v.readyState >= 4 ? BUFFER_AHEAD : bufferedAhead(v, at);
    const aBuf = !a ? BUFFER_AHEAD : a.readyState >= 4 ? BUFFER_AHEAD : bufferedAhead(a, at);
    return {
      t: this.playing || this.looping ? v.currentTime : this.target,
      waiting: !this.looping && (!this.playing || v.readyState < 2 || v.paused || v.seeking || (!!a && (a.readyState < 2 || a.paused || a.seeking))),
      ended: v.ended,
      buffered: Math.min(vBuf, aBuf),
      refused: this.refused,
      musicT: a ? a.currentTime : undefined,
      musicEnded: a ? a.ended : undefined,
    };
  }
}

let hosted: IntroVideo | undefined;
let inner: Rect | undefined; // where the game's screen is in the game's iframe
let ticking = 0;

/**
 * The Game Boy page's side of the intro video: the game sends { kind: 'video', method, args }
 * (load, play, seek, loopVideo, fadeOut, show, place, remove), and gets the video's state back
 * every frame through `reply`. `frame` says where the game's iframe is on the page.
 */
export function videoCommand(message: { method: string; args?: unknown[] }, frame: () => DOMRect,
  reply: (state: VideoState | null) => void) {
  const arg = message.args?.[0];
  if (message.method === 'load') {
    const src = new URL(String(arg), location.href).href;
    const rawMusic = message.args?.[1];
    const musicUrl = typeof rawMusic === 'string' ? new URL(rawMusic, location.href).href : undefined;
    const safeMusic = musicUrl && new URL(musicUrl).origin === new URL(src).origin ? musicUrl : undefined;
    if (!hosted || hosted.el.src !== src || hosted.musicSrc !== safeMusic) {
      hosted?.remove();
      hosted = new IntroVideo(src, safeMusic);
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
  if (message.method === 'play') hosted.play(!!arg);
  if (message.method === 'seek') hosted.seek(Number(arg) || 0);
  if (message.method === 'loopVideo') hosted.loopVideo(Number(arg) || 0);
  if (message.method === 'fadeOut') hosted.fadeOut(Number(arg) || 0);
  if (message.method === 'show') hosted.show(!!arg);
  if (message.method === 'hint') hosted.hint(typeof arg === 'string' ? arg : null);
  if (message.method === 'place') inner = arg as Rect;
  if (message.method === 'remove') {
    cancelAnimationFrame(ticking);
    hosted.remove();
    hosted = undefined;
    inner = undefined;
    reply(null);
  }
}
