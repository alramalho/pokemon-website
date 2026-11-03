import Phaser from 'phaser';
import { takePresses } from './controls';
import { Dialogue } from './Dialogue';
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
 * The video is a plain <video> laid over the canvas: the music (music.ts) keeps the time and the
 * picture follows it.
 */
export class TitleScene extends Phaser.Scene {
  private dialogue!: Dialogue;
  private video!: HTMLVideoElement;
  private playing = false;
  private leaving = false;
  private started = 0; // performance.now() at the video's 0s
  private placed = '';

  constructor() {
    super('title');
  }

  create() {
    if (DEV_START) {
      this.scene.start('intro');
      return;
    }
    this.playing = false;
    this.leaving = false;
    this.placed = '';
    this.cameras.main.setBackgroundColor('#000000');

    // Start loading the video while the question is up.
    const video = this.video = document.createElement('video');
    Object.assign(video, { src: 'assets/intro/intro.mp4', muted: true, playsInline: true, preload: 'auto' });
    Object.assign(video.style, { position: 'fixed', pointerEvents: 'none', opacity: '0', transition: 'opacity 0.6s' });
    document.body.appendChild(video);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => video.remove());

    this.dialogue = new Dialogue(this);
    this.time.delayedCall(300, () => this.dialogue.ask(['Play with sound?'], ['YES', 'NO'], (choice) => {
      allowMusic(choice === 0);
      this.whenLoaded(() => this.begin());
    }));
  }

  update() {
    const pressed = takePresses();
    if (!this.playing) {
      if (this.dialogue.isOpen) this.dialogue.input(pressed);
      return;
    }
    if (this.leaving) return;
    let t = (performance.now() - this.started) / 1000;
    if (t >= CYCLE) this.seek(t = 0);
    if (pressed.has('a') || pressed.has('start')) {
      if (t < TITLE) this.seek(t = TITLE);
      else if (t < BG) this.seek(t = BG);
      else return this.leave();
    }

    // Keep the picture with the music; past the video's end, go round its title screen again.
    const at = t < VIDEO_END ? t : BG + (t - BG) % (VIDEO_END - BG);
    if (this.video.readyState >= 3 && Math.abs(this.video.currentTime - at) > 0.3) this.video.currentTime = at;
    this.place();
  }

  /** Run `then` once the video can play through, so the music doesn't run ahead of it. */
  private whenLoaded(then: () => void) {
    if (this.video.readyState >= 4) then();
    else this.video.addEventListener('canplaythrough', then, { once: true });
  }

  private begin() {
    this.playing = true;
    this.video.style.opacity = '1';
    this.video.play().catch(() => {});
    this.seek(0);
  }

  private seek(at: number) {
    this.started = performance.now() - at * 1000;
    this.video.currentTime = at;
    playMusic(at);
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
    this.leaving = true;
    stopMusic(600);
    this.video.style.opacity = '0';
    this.time.delayedCall(700, () => this.scene.start('intro'));
  }
}
