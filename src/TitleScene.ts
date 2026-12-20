import Phaser from 'phaser';
import { takePresses } from './controls';
import { Dialogue, TEXT_STYLE } from './Dialogue';
import { introVideo, type Video } from './introVideo';
import { DEV_START } from './WorldScene';

// Where things happen in the intro video and its music, in seconds (GBA frames / 59.7275).
const BG = 3670 / 59.7275; // the title screen proper, with PRESS START
const VIDEO_END = 4267 / 59.7275; // the video's last frame; its title screen loops from BG
const CYCLE = 152.6; // the music's end: then the intro starts over, as on the GBA
const BUFFER_GOAL = 2; // seconds buffered on both video and audio for the NOW LOADING bar
const MASH_WINDOW_MS = 2500; // window for detecting impatient button mashing during the intro
const MASH_PRESSES = 3;

/**
 * The first thing the game shows: a Pokémon-style "Play with sound?", then our version of
 * Emerald's intro (assets/intro/intro.mp4: the game's opening and legendaries, recorded from
 * pret/pokeemerald, with Alex's bike ride from BikeIntroScene and his title screen). The intro
 * plays all the way through to the title screen, where START or A goes on to the welcome.
 *
 * The video and its music live together in IntroVideo (audio.ts / introVideo.ts: inside the Game
 * Boy, on the page around the game where the taps land). Both start loading at once, unlock on the
 * tap that answers "Play with sound?", wait until both have buffered before starting together,
 * pause together on any stall, and stay locked to the audio clock. Past the video's end, its title
 * screen loops while the music plays on to CYCLE.
 */
export class TitleScene extends Phaser.Scene {
  private dialogue!: Dialogue;
  private video!: Video;
  private state: 'asking' | 'playing' | 'leaving' = 'asking';
  private t = 0; // where the intro is, in seconds: the video's time, then on through its title screen
  private shown = false; // the video has started showing
  private looping = false; // past VIDEO_END: title screen loops while music continues to CYCLE
  private placed = '';
  private loader?: { text: Phaser.GameObjects.Text; bar: Phaser.GameObjects.Graphics; shown: number };
  private pressTimes: number[] = [];
  private hinted = false;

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
    this.looping = false;
    this.placed = '';
    this.loader = undefined;
    this.pressTimes = [];
    this.hinted = false;
    this.cameras.main.setBackgroundColor('#000000');

    const video = this.video = introVideo('assets/intro/intro.mp4', 'assets/intro/intro-music.m4a');
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => video.remove());

    this.dialogue = new Dialogue(this);
    this.time.delayedCall(300, () => this.dialogue.ask(['Play with sound?'], ['YES', 'NO'], (choice) => {
      this.state = 'playing';
      this.loader = this.makeLoader();
      video.play(choice === 0);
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
    const now = video.state();
    this.place();
    // A browser that won't play it even so (an iPhone in Low Power Mode, say) skips the intro.
    if (now.refused) return this.leave();

    // Until the video's end it keeps the time; past it, its title screen goes round again.
    if (!this.looping) {
      this.t = now.t;
      if (this.t >= VIDEO_END - 0.1 || now.ended) {
        this.looping = true;
        video.loopVideo(BG);
      }
    } else {
      this.t = now.musicT !== undefined ? Math.max(this.t, now.musicT) : this.t + delta / 1000;
      if (now.ended || now.t >= VIDEO_END - 0.1) video.loopVideo(BG);
    }
    if (now.musicEnded || this.t >= CYCLE) this.jump(0);

    if (!this.shown) return this.showLoading(now.waiting, now.buffered);

    if (this.t < BG) {
      if (pressed.size > 0) {
        const at = performance.now();
        this.pressTimes.push(at);
        this.pressTimes = this.pressTimes.filter((ts) => at - ts <= MASH_WINDOW_MS);
        if (this.pressTimes.length >= MASH_PRESSES) {
          this.hinted = true;
          video.hint('be patient (this is just an intro)');
        }
      }
      return;
    }

    if (this.hinted) {
      this.hinted = false;
      this.pressTimes = [];
      video.hint(null);
    }

    if (pressed.has('a') || pressed.has('start')) {
      this.leave();
    }
  }

  /** Go to `at` seconds in: both video and music seek and wait until both are ready. */
  private jump(at: number) {
    this.looping = false;
    this.t = at;
    this.video.seek(at);
  }

  /** NOW LOADING, over an HP-bar of how much of the video and music have arrived. */
  private makeLoader() {
    const text = this.add.text(120, 68, 'NOW LOADING', { ...TEXT_STYLE, color: '#f8f8f8', shadow: { offsetX: 1, offsetY: 1, color: '#505058', fill: true } })
      .setOrigin(0.5, 0);
    const bar = this.add.graphics();
    return { text, bar, shown: 0 };
  }

  /** Fill the bar as video and music buffer, and hand over once both start playing in sync. */
  private showLoading(waiting: boolean, buffered: number) {
    const loader = this.loader!;
    loader.shown += (Math.min(1, waiting ? buffered / BUFFER_GOAL : 1) - loader.shown) * 0.2; // ease towards it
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
      this.video.show(true);
    }
  }

  /** Lay the video exactly over the canvas, however it's been scaled. */
  private place() {
    const r = this.game.canvas.getBoundingClientRect();
    const key = `${r.left},${r.top},${r.width},${r.height}`;
    if (key === this.placed) return;
    this.placed = key;
    this.video.place(r);
  }

  private leave() {
    this.state = 'leaving';
    this.video.fadeOut(600);
    this.video.show(false);
    this.time.delayedCall(700, () => this.scene.start('intro'));
  }
}
