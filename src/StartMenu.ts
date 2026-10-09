import Phaser from 'phaser';
import type { Button } from './controls';
import { TEXT_STYLE } from './Dialogue';
import { play } from './sound';

const LINE = 16;

/**
 * START's menu, top right like Emerald's: BAG and EXIT for now. Up and down to choose, A to pick,
 * B or START again to close.
 */
export class StartMenu {
  private readonly box: Phaser.GameObjects.Container;
  private readonly cursor: Phaser.GameObjects.Triangle;
  private readonly labels: Phaser.GameObjects.Text[];
  private choice = 0;
  private onPick?: (choice: string | undefined) => void;

  constructor(scene: Phaser.Scene, private readonly options: string[]) {
    const width = 64;
    const height = options.length * LINE + 12;
    const x = 240 - width - 2;
    const frame = scene.add.graphics();
    frame.fillStyle(0x383850).fillRect(x, 2, width, height);
    frame.fillStyle(0xf8f8f8).fillRect(x + 2, 4, width - 4, height - 4);
    frame.lineStyle(1, 0x78a8c8).strokeRect(x + 4.5, 6.5, width - 9, height - 9);
    this.labels = options.map((label, i) => scene.add.text(x + 16, 7 + i * LINE, label, TEXT_STYLE)
      .setInteractive({ useHandCursor: true })
      .on('pointerover', () => this.choose(i))
      .on('pointerdown', () => this.pick(i)));
    this.cursor = scene.add.triangle(0, 0, 0, 0, 0, 8, 4, 4, 0x606060).setOrigin(0);
    this.box = scene.add.container(0, 0, [frame, ...this.labels, this.cursor])
      .setScrollFactor(0).setDepth(1002).setVisible(false);
  }

  get isOpen() {
    return this.box.visible;
  }

  open(onPick: (choice: string | undefined) => void) {
    this.onPick = onPick;
    this.choose(this.choice);
    this.box.setVisible(true);
    play('blip');
  }

  input(pressed: Set<Button>) {
    if (pressed.has('up')) this.choose(this.choice - 1, true);
    if (pressed.has('down')) this.choose(this.choice + 1, true);
    if (pressed.has('a')) this.pick(this.choice);
    else if (pressed.has('b') || pressed.has('start')) this.close(undefined);
  }

  private choose(choice: number, sound = false) {
    // Emerald's menu wraps round from the bottom to the top.
    this.choice = (choice + this.options.length) % this.options.length;
    if (sound) play('blip');
    const label = this.labels[this.choice];
    this.cursor.setPosition(label.x - 9, label.y + 4);
  }

  private pick(choice: number) {
    play('blip');
    this.close(this.options[choice]);
  }

  private close(choice: string | undefined) {
    this.box.setVisible(false);
    const onPick = this.onPick;
    this.onPick = undefined;
    onPick?.(choice);
  }
}
