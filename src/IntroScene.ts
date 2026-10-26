import Phaser from 'phaser';
import { EMBEDDED, takePresses } from './controls';
import { Dialogue } from './Dialogue';
import { DEV_START } from './WorldScene';

/**
 * Before the game: Alex, on a round platform in a pale mint room like Professor Oak at the start
 * of FireRed, says what this is and how it works, then the game begins in his room.
 * (Starting somewhere with ?start=, while developing, skips it.)
 */
export class IntroScene extends Phaser.Scene {
  private dialogue!: Dialogue;
  private leaving = false;

  constructor() {
    super('intro');
  }

  preload() {
    this.load.image('intro-alex', 'assets/alex-intro.png'); // art/alex_trainer.py
  }

  create() {
    if (DEV_START) {
      this.scene.start('world');
      return;
    }
    this.leaving = false;

    // FireRed's intro: a pale mint room, brightest in the middle, darkening into bands of teal
    // towards the floor, and a soft round platform to stand on.
    const g = this.add.graphics();
    g.fillStyle(0xdcece4).fillRect(0, 0, 240, 160);
    g.fillStyle(0xf4fbf6, 0.7).fillEllipse(120, 40, 260, 120);
    g.fillStyle(0xffffff, 0.35).fillEllipse(120, 46, 150, 70);
    const bands = [0xcfe6da, 0xc0dfcf, 0xb0d6c3, 0x9ecbb6, 0x8bbfa7, 0x78b299, 0x67a68c];
    bands.forEach((colour, i) => g.fillStyle(colour).fillRect(0, 88 + i * 4 + Math.floor(i * i / 3), 240, 40));
    g.fillStyle(0x9fd2bc).fillEllipse(120, 105, 92, 22);
    g.fillStyle(0xd4f0e2).fillEllipse(120, 104, 86, 18);
    g.fillStyle(0xe8f8ef).fillEllipse(114, 102, 50, 8);

    // Alex, drawn like a Gen 3 trainer (art/alex_trainer.py), his feet (the picture's row 62) on
    // the platform.
    const alex = this.add.image(120, 106, 'intro-alex').setOrigin(0.5, 62 / 64).setAlpha(0);
    this.tweens.add({ targets: alex, alpha: 1, duration: 500, delay: 300 });
    this.tweens.add({ targets: alex, y: 105, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' }); // breathing

    this.dialogue = new Dialogue(this);
    this.cameras.main.fadeIn(400, 0, 0, 0);
    this.time.delayedCall(700, () => this.dialogue.open([
      "Welcome, stranger! I'm ALEX, and this is my website.",
      'I played a lot of POKéMON growing up, so my portfolio is heavily inspired by it.',
      'Move around, talk to strangers, collect items and unlock rooms.',
      'The rooms and the strangers are the key to my projects, my interests and my experience.',
      "Not that into POKéMON, or not up for a challenge? Then escape to the simple portfolio with the KONAMI CODE:",
      'UP, UP, DOWN, DOWN, LEFT, RIGHT, LEFT, RIGHT, B, A.',
      EMBEDDED
        ? 'Walk with the + pad. A talks and reads, hold B to run, and START opens your BAG.'
        : 'Walk with the arrow keys. A talks and reads, hold B to run, and Enter opens your BAG.',
      'Off you go!',
    ], () => this.begin()));
  }

  update() {
    const pressed = takePresses();
    if (!this.leaving && this.dialogue?.isOpen) this.dialogue.input(pressed);
  }

  private begin() {
    this.leaving = true;
    this.cameras.main.fadeOut(500, 0, 0, 0);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => this.scene.start('world'));
  }
}
