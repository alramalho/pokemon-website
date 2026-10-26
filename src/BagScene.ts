import Phaser from 'phaser';
import { takePresses, type Button } from './controls';
import { TEXT_STYLE } from './Dialogue';
import { onPage } from './onPage';
import { bag, PAINTINGS, paintingImage, paintingMini, type Painting } from './paintings';
import { preloadPaintings, showPainting, type InGameShowcase } from './showcase/inGame';
import { play } from './sound';

const ROW = 16;
const LIST = { x: 106, y: 2, width: 132, height: 156 };
const LIGHT_TEXT = { ...TEXT_STYLE, color: '#f8f8f8', shadow: { offsetX: 1, offsetY: 1, color: '#506070', fill: true } };

/**
 * The BAG, laid out like Emerald's: Alex's bag on the left, the pocket's name under it, what the
 * chosen thing is in the box at the bottom, and the list on the right.
 *
 * Up and down choose, A on a painting offers to VIEW it (the 3D scroll again, out of the bag),
 * B or CLOSE BAG goes back to the world, which sleeps meanwhile (see WorldScene.openBag).
 */
export class BagScene extends Phaser.Scene {
  private cursor = 0;
  private items: (Painting | 'close')[] = [];
  private labels: Phaser.GameObjects.Text[] = [];
  private selection!: Phaser.GameObjects.Graphics;
  private about!: Phaser.GameObjects.Text;
  private picture!: Phaser.GameObjects.Image;
  private pictureFrame!: Phaser.GameObjects.Graphics;
  private choices?: { box: Phaser.GameObjects.Container; cursor: Phaser.GameObjects.Triangle; choice: number };
  private showcase?: InGameShowcase;
  private leaving = false;

  constructor() {
    super('bag');
  }

  preload() {
    for (const painting of Object.keys(PAINTINGS) as Painting[]) this.load.image(`mini-${painting}`, paintingMini(painting));
  }

  create() {
    this.leaving = false;
    this.choices = undefined;
    this.showcase = undefined;
    this.items = [...bag, 'close'];
    if (bag.length) preloadPaintings(bag.flatMap((painting) => [paintingMini(painting), paintingImage(painting)]));
    this.cursor = 0;

    const g = this.add.graphics();
    g.fillStyle(0xe8c870).fillRect(0, 0, 240, 160); // behind everything
    g.fillStyle(0xf8ecb8).fillRect(0, 0, 104, 98); // where the bag sits
    for (let x = -98; x < 104; x += 8) g.fillStyle(0xf4e4a8).fillTriangle(x, 98, x + 98, 0, x + 102, 0); // faint stripes
    g.fillStyle(0xf8ecb8).fillRect(0, 0, 104, 2);

    this.add.image(8, 6, 'lisbon', 'hip-bag').setOrigin(0);
    this.pictureFrame = this.add.graphics();
    this.picture = this.add.image(80, 30, 'mini-raccoon').setOrigin(0);

    // The pocket: one dot for one pocket, and its name on a red banner.
    g.fillStyle(0xd85040).fillCircle(52, 73, 2);
    g.fillStyle(0x383850).fillRoundedRect(3, 78, 98, 17, 4);
    g.fillStyle(0xd85040).fillRoundedRect(4, 79, 96, 15, 3);
    g.fillStyle(0xf07858).fillRect(7, 80, 90, 2);
    g.fillStyle(0x383850).fillCircle(13, 86.5, 5);
    g.fillStyle(0xf8f8f8).fillCircle(13, 86.5, 4);
    g.fillStyle(0xe8b040).fillRect(9, 82, 8, 4); // a tiny painting in the circle
    g.fillStyle(0x5a8a50).fillRect(9, 86, 8, 2);
    this.add.text(22, 79, 'PAINTINGS', LIGHT_TEXT);

    // What it is, at the bottom left.
    g.fillStyle(0x383850).fillRect(0, 98, 104, 62);
    g.fillStyle(0x4a5a72).fillRect(2, 100, 100, 58);
    this.about = this.add.text(6, 102, '', { ...LIGHT_TEXT, wordWrap: { width: 94 }, lineSpacing: -2 });

    // The list.
    g.fillStyle(0xb88830).fillRoundedRect(LIST.x, LIST.y, LIST.width, LIST.height, 4);
    g.fillStyle(0xfaf2d0).fillRoundedRect(LIST.x + 2, LIST.y + 2, LIST.width - 4, LIST.height - 4, 3);
    this.labels = this.items.map((item, i) => {
      const label = item === 'close' ? 'CLOSE BAG' : PAINTINGS[item].name;
      const text = this.add.text(LIST.x + 12, LIST.y + 6 + i * ROW, label, TEXT_STYLE)
        .setInteractive({ useHandCursor: true })
        .on('pointerover', () => !this.choices && !this.showcase && this.choose(i))
        .on('pointerdown', () => !this.choices && !this.showcase && (this.choose(i), this.pick()));
      if (item !== 'close') this.add.text(LIST.x + LIST.width - 10, text.y, '×1', TEXT_STYLE).setOrigin(1, 0);
      return text;
    });
    this.selection = this.add.graphics();
    this.choose(0);

    this.cameras.main.fadeIn(150, 0, 0, 0);
  }

  update() {
    const pressed = takePresses();
    if (this.leaving) return;
    if (this.showcase) {
      for (const button of ['a', 'b'] as const) if (pressed.has(button)) this.showcase.press(button);
      return;
    }
    if (this.choices) {
      this.chooseInput(pressed);
      return;
    }
    if (pressed.has('up')) this.choose(this.cursor - 1, true);
    if (pressed.has('down')) this.choose(this.cursor + 1, true);
    if (pressed.has('a')) this.pick();
    else if (pressed.has('b') || pressed.has('start')) this.close();
  }

  private choose(index: number, sound = false) {
    const next = Phaser.Math.Clamp(index, 0, this.items.length - 1);
    if (sound && next !== this.cursor) play('blip');
    this.cursor = next;
    const y = LIST.y + 4 + next * ROW;
    this.selection.clear();
    this.selection.lineStyle(2, 0xe04848).strokeRoundedRect(LIST.x + 5, y, LIST.width - 10, ROW + 2, 3);

    const item = this.items[next];
    this.pictureFrame.clear();
    if (item === 'close') {
      this.about.setText(bag.length ? 'Close the BAG and go back.' : 'Nothing in here yet. Go and find something!');
      this.picture.setVisible(false);
    } else {
      const def = PAINTINGS[item];
      this.about.setText(def.about);
      this.picture.setTexture(`mini-${item}`).setVisible(true);
      const [w, h] = def.size;
      this.picture.setPosition(Math.round(92 - w / 2), Math.round(40 - h / 2));
      this.pictureFrame.fillStyle(0x383850).fillRect(this.picture.x - 2, this.picture.y - 2, w + 4, h + 4);
      this.pictureFrame.fillStyle(0x9a6a48).fillRect(this.picture.x - 1, this.picture.y - 1, w + 2, h + 2);
    }
  }

  private pick() {
    const item = this.items[this.cursor];
    play('blip');
    if (item === 'close') this.close();
    else this.offer(item);
  }

  /** "RACCOON is selected." and a little box of what to do with it, like Emerald's USE / CANCEL. */
  private offer(painting: Painting) {
    this.about.setText(`${PAINTINGS[painting].name} is selected.`);
    const frame = this.add.graphics();
    const [x, y, w, h] = [168, 116, 70, 42];
    frame.fillStyle(0x383850).fillRect(x, y, w, h);
    frame.fillStyle(0xf8f8f8).fillRect(x + 2, y + 2, w - 4, h - 4);
    frame.lineStyle(1, 0x78a8c8).strokeRect(x + 4.5, y + 4.5, w - 9, h - 9);
    const options = ['VIEW', 'CANCEL'].map((label, i) => this.add.text(x + 16, y + 5 + i * ROW, label, TEXT_STYLE)
      .setInteractive({ useHandCursor: true })
      .on('pointerover', () => this.choices && this.chooseOption(i))
      .on('pointerdown', () => this.choices && (this.chooseOption(i), this.pickOption(painting))));
    const cursor = this.add.triangle(0, 0, 0, 0, 0, 8, 4, 4, 0x606060).setOrigin(0);
    const box = this.add.container(0, 0, [frame, ...options, cursor]).setDepth(10);
    this.choices = { box, cursor, choice: 0 };
    this.chooseOption(0);
  }

  private chooseInput(pressed: Set<Button>) {
    const painting = this.items[this.cursor] as Painting;
    if (pressed.has('up')) this.chooseOption(0, true);
    if (pressed.has('down')) this.chooseOption(1, true);
    if (pressed.has('a')) this.pickOption(painting);
    else if (pressed.has('b')) this.closeOptions();
  }

  private chooseOption(choice: number, sound = false) {
    const choices = this.choices!;
    if (sound && choice !== choices.choice) play('blip');
    choices.choice = choice;
    const label = choices.box.list[1 + choice] as Phaser.GameObjects.Text;
    choices.cursor.setPosition(label.x - 9, label.y + 4);
  }

  private pickOption(painting: Painting) {
    const view = this.choices!.choice === 0;
    play('blip');
    this.closeOptions();
    if (view) this.view(painting);
  }

  private closeOptions() {
    this.choices?.box.destroy();
    this.choices = undefined;
    this.choose(this.cursor);
  }

  /** Look at it again: out of the bag in 3D, and back in. */
  private view(painting: Painting) {
    const def = PAINTINGS[painting];
    const at = onPage(this, this.picture.x, this.picture.y, def.size[0], def.size[1]);
    this.showcase = showPainting({
      image: paintingImage(painting), mini: paintingMini(painting),
      title: def.title, caption: def.caption, from: at, home: at, collectable: false,
    }, {
      onReady: () => this.picture.setVisible(false),
      onClose: () => {
        this.showcase = undefined;
        this.picture.setVisible(true);
      },
    });
  }

  private close() {
    this.leaving = true;
    play('blip');
    this.cameras.main.fadeOut(150, 0, 0, 0);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      this.scene.wake('world');
      this.scene.stop();
    });
  }
}
