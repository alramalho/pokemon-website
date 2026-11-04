import Phaser from 'phaser';
import { takePresses } from './controls';
import { Dialogue, TEXT_STYLE } from './Dialogue';
import { allowMusic, playMusic, stopMusic } from './music';
import { DEV_START } from './WorldScene';

// Where things happen in the intro video and its music, in seconds (GBA frames / 59.7275).
const TITLE = 3242 / 59.7275; // the logo, after Rayquaza's flash
const BG = 3670 / 59.7275; // the title screen proper, with PRESS START
const VIDEO_END = 4267 / 59.7275; // the video's last frame; its title screen loops from BG
const CYCLE = 152.6; // the music's end: then the intro starts over, as on the GBA

/**
 * The first thing the game shows: a Pokémon-style "Play with sound?", then our version of
 * Emerald's intro (assets/intro/intro.mp4: the game's opening and legendaries, recorded from
 * pret/pokeemerald, with Alex's bike ride from BikeIntroScene and his title screen). Any
 * press skips ahead to the title, and at the title START or A goes on to the welcome.
 *
 * The video is a plain <video> laid over the canvas, and it keeps the time: the music (music.ts)
 * pauses whenever the video is waiting for more of itself, and carries on from where the video is.
 * (iPhones fetch none of a video before it's played, so it plays as soon as the question's
 * answered, under NOW LOADING until its first frames arrive.) Past the video's end, its title
 * screen goes round again while the music plays on.
 */
export class TitleScene extends Phaser.Scene {
  private dialogue!: Dialogue;
  private video!: HTMLVideoElement;
  private state: 'asking' | 'playing' | 'leaving' = 'asking';
  private t = 0; // where the intro is, in seconds: the video's time, then on through its title screen
  private shown = false; // the video has started showing
  private waiting = true; // the video is waiting for more of itself (and so is the music)
  private placed = '';
  private refused?: Phaser.GameObjects.Text; // asking for a tap, the video having been refused
  private loader?: { text: Phaser.GameObjects.Text; bar: Phaser.GameObjects.Graphics; shown: number };

  constructor() {
    super('title');
  }

  create() {
    if (DEV_START) {
      this.scene.start('intro');
      return;
    }
    this.state = 'asking';
    this.t = 0;
    this.shown = false;
    this.waiting = true;
    this.placed = '';
    this.loader = undefined;
    this.refused = undefined;
    this.cameras.main.setBackgroundColor('#000000');

    const video = this.video = document.createElement('video');
    Object.assign(video, { src: 'assets/intro/intro.mp4', muted: true, playsInline: true, preload: 'auto' });
    Object.assign(video.style, { position: 'fixed', pointerEvents: 'none', opacity: '0', transition: 'opacity 0.6s' });
    document.body.appendChild(video);

    // Some phones (Chrome on an iPhone, any iPhone in Low Power Mode) only start a video from a
    // tap or key press on this page. So every one starts it, and stops it again while the question
    // is up: by the time it's answered, it's allowed to play. If it never was (inside the Game
    // Boy, taps land on its buttons, not on here), the player is asked to tap the screen.
    const fromTap = () => {
      if (this.state === 'leaving' || (this.state === 'playing' && !this.refused)) return;
      video.play().then(() => {
        if (this.state === 'asking') video.pause();
        else this.allowed();
      }, () => {});
    };
    const taps = ['touchend', 'pointerup', 'click', 'keydown'];
    for (const tap of taps) window.addEventListener(tap, fromTap, true);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      video.remove();
      for (const tap of taps) window.removeEventListener(tap, fromTap, true);
    });

    this.dialogue = new Dialogue(this);
    this.time.delayedCall(300, () => this.dialogue.ask(['Play with sound?'], ['YES', 'NO'], (choice) => {
      allowMusic(choice === 0);
      this.state = 'playing';
      this.loader = this.makeLoader();
      video.currentTime = 0;
      video.play().catch(() => this.refuse());
    }));
  }

  update(_time: number, delta: number) {
    const pressed = takePresses();
    if (this.state === 'asking') {
      if (this.dialogue.isOpen) this.dialogue.input(pressed);
      return;
    }
    if (this.state === 'leaving') return;
    const video = this.video;
    this.place();

    // Until the video's end it keeps the time; past it, its title screen goes round again.
    const looping = this.t >= VIDEO_END - 0.1;
    if (!looping) this.t = video.currentTime;
    else {
      this.t += delta / 1000;
      if (video.ended || video.currentTime >= VIDEO_END - 0.1) {
        video.currentTime = BG;
        video.play().catch(() => {});
      }
    }
    if (this.t >= CYCLE) this.jump(0);

    // The music waits whenever the video does (not while its title screen goes round).
    const waiting = !looping && (video.readyState < 3 || video.paused || video.seeking);
    if (waiting !== this.waiting) {
      this.waiting = waiting;
      if (waiting) stopMusic(0);
      else playMusic(this.t);
    }
    if (this.refused && pressed.has('b')) return this.leave();
    if (!this.shown) return this.showLoading(waiting);

    if (pressed.has('a') || pressed.has('start')) {
      if (this.t < TITLE) this.jump(TITLE);
      else if (this.t < BG) this.jump(BG);
      else this.leave();
    }
  }

  /** Go to `at` seconds in: the video seeks, and the music follows once it has. */
  private jump(at: number) {
    this.t = at;
    this.video.currentTime = at;
    this.video.play().catch(() => {});
    if (!this.waiting) {
      this.waiting = true;
      stopMusic(0);
    }
  }

  /** NOW LOADING, over an HP-bar of how much of the video has arrived. */
  private makeLoader() {
    const text = this.add.text(120, 68, 'NOW LOADING', { ...TEXT_STYLE, color: '#f8f8f8', shadow: { offsetX: 1, offsetY: 1, color: '#505058', fill: true } })
      .setOrigin(0.5, 0);
    const bar = this.add.graphics();
    return { text, bar, shown: 0 };
  }

  /** Fill the bar as the video's first seconds arrive, and hand over to it once it plays. */
  private showLoading(waiting: boolean) {
    const loader = this.loader!;
    const video = this.video;
    const got = video.buffered.length ? video.buffered.end(0) : 0;
    loader.shown += (Math.min(1, waiting ? got / 3 : 1) - loader.shown) * 0.2; // ease towards it
    const { bar } = loader;
    bar.clear();
    bar.fillStyle(0x383850).fillRect(70, 88, 100, 7);
    bar.fillStyle(0x505058).fillRect(71, 89, 98, 5);
    bar.fillStyle(0x70f8a8).fillRect(71, 89, Math.round(98 * loader.shown), 5);
    bar.fillStyle(0x58d080).fillRect(71, 92, Math.round(98 * loader.shown), 2);
    if (!waiting && loader.shown > 0.97) {
      loader.text.destroy();
      bar.destroy();
      this.loader = undefined;
      this.shown = true;
      video.style.opacity = '1';
    }
  }

  /** The video wasn't allowed to start: ask for a tap on the screen, which is (B skips it). */
  private refuse() {
    if (this.state !== 'playing' || this.refused) return;
    this.refused = this.add.text(120, 102, 'Tap the screen to watch\nor press B to skip', {
      ...TEXT_STYLE, color: '#f8f8f8', align: 'center', shadow: { offsetX: 1, offsetY: 1, color: '#505058', fill: true },
    }).setOrigin(0.5, 0);
  }

  private allowed() {
    this.refused?.destroy();
    this.refused = undefined;
  }

  /** Lay the video exactly over the canvas, however it's been scaled. */
  private place() {
    const r = this.game.canvas.getBoundingClientRect();
    const key = `${r.left},${r.top},${r.width},${r.height}`;
    if (key === this.placed) return;
    this.placed = key;
    Object.assign(this.video.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` });
  }

  private leave() {
    this.state = 'leaving';
    stopMusic(600);
    this.video.style.opacity = '0';
    this.time.delayedCall(700, () => this.scene.start('intro'));
  }
}
