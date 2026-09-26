import Phaser from 'phaser';
import type { Button } from './controls';
import { play } from './sound';

const LINES_PER_PAGE = 2;
const MS_PER_CHARACTER = 22;
const MENU_LINE = 16;

/** Emerald's text: grey with a pale shadow, in the Emerald font at its pixel size. */
export const TEXT_STYLE: Phaser.Types.GameObjects.Text.TextStyle = {
  fontFamily: 'Emerald',
  fontSize: '16px',
  color: '#606060',
  shadow: { offsetX: 1, offsetY: 1, color: '#d0d0c8', fill: true },
};

/** Emerald's box: a dark rim, white inside, and a thin blue line just within. */
function drawFrame(frame: Phaser.GameObjects.Graphics, x: number, y: number, width: number, height: number) {
  frame.fillStyle(0x383850).fillRect(x, y, width, height);
  frame.fillStyle(0xf8f8f8).fillRect(x + 2, y + 2, width - 4, height - 4);
  frame.lineStyle(1, 0x78a8c8).strokeRect(x + 4.5, y + 4.5, width - 9, height - 9);
}

/**
 * The text box at the bottom of the screen. Text types itself out; pressing
 * the action button finishes the page, then moves to the next page, then
 * closes the box. A question (see ask) ends with a little menu of answers.
 */
export class Dialogue {
  private readonly box: Phaser.GameObjects.Container;
  private readonly text: Phaser.GameObjects.Text;
  private readonly more: Phaser.GameObjects.Triangle;
  private readonly menu: Menu;
  private pages: string[] = [];
  private page = 0;
  private shown = 0;
  private onClose?: () => void;
  private question?: { options: string[]; onPick: (choice: number) => void };

  constructor(private readonly scene: Phaser.Scene) {
    const frame = scene.add.graphics();
    drawFrame(frame, 2, 114, 236, 44);

    this.text = scene.add.text(12, 119, '', { ...TEXT_STYLE, lineSpacing: 2, wordWrap: { width: 216 } });
    this.more = scene.add.triangle(0, 0, 222, 143, 230, 143, 226, 147, 0xd05050).setOrigin(0);
    scene.tweens.add({ targets: this.more, y: 2, duration: 300, yoyo: true, repeat: -1 });

    this.box = scene.add.container(0, 0, [frame, this.text, this.more])
      .setScrollFactor(0)
      .setDepth(1000)
      .setVisible(false);
    this.menu = new Menu(scene);

    scene.time.addEvent({ delay: MS_PER_CHARACTER, loop: true, callback: () => this.type() });
  }

  get isOpen() {
    return this.box.visible;
  }

  /** Show some text. `onClose` runs once it has been read. */
  open(lines: string[], onClose?: () => void) {
    // Each entry in `lines` starts a new page; long entries wrap onto more pages.
    this.pages = lines.flatMap((line) => {
      const wrapped = this.text.getWrappedText(line);
      const pages: string[] = [];
      for (let i = 0; i < wrapped.length; i += LINES_PER_PAGE) {
        pages.push(wrapped.slice(i, i + LINES_PER_PAGE).join('\n'));
      }
      return pages;
    });
    this.onClose = onClose;
    this.question = undefined;
    this.box.setVisible(true);
    this.showPage(0);
  }

  /** Show some text that ends in a question, then let the player pick one of `options`. B picks the last. */
  ask(lines: string[], options: string[], onPick: (choice: number) => void) {
    this.open(lines);
    this.question = { options, onPick };
  }

  /** Hand this frame's button presses to the box. */
  input(pressed: Set<Button>) {
    if (this.menu.isOpen) {
      this.menu.input(pressed);
    } else if (pressed.has('a')) {
      this.advance();
    } else if (pressed.has('b')) {
      // B skips ahead: straight to the question, if there is one, or else away.
      if (this.question) this.showPage(this.pages.length - 1, true);
      else this.close();
    }
  }

  /** Action button: finish typing, else next page, else close. */
  advance() {
    const current = this.pages[this.page];
    if (this.shown < current.length) {
      this.shown = current.length;
      this.render();
    } else if (this.page + 1 < this.pages.length) {
      play('blip');
      this.showPage(this.page + 1);
    } else if (!this.question) {
      play('blip');
      this.close();
    }
  }

  close() {
    this.box.setVisible(false);
    this.menu.close();
    const then = this.onClose;
    this.onClose = undefined;
    this.question = undefined;
    then?.();
  }

  private showPage(page: number, typed = false) {
    this.page = page;
    this.shown = typed ? this.pages[page].length : 0;
    this.render();
  }

  private type() {
    if (this.isOpen && this.shown < this.pages[this.page].length) {
      this.shown++;
      this.render();
    }
  }

  private render() {
    const current = this.pages[this.page];
    const typed = this.shown >= current.length;
    const lastPage = this.page + 1 === this.pages.length;
    this.text.setText(current.slice(0, this.shown));
    this.more.setVisible(typed && !lastPage);

    const question = this.question;
    if (question && typed && lastPage && !this.menu.isOpen) {
      this.menu.open(question.options, (choice) => {
        this.close();
        question.onPick(choice);
      });
    }
  }
}

/** The box of answers that sits on the text box's right end, like Emerald's YES / NO. */
class Menu {
  private readonly box: Phaser.GameObjects.Container;
  private readonly cursor: Phaser.GameObjects.Triangle;
  private options: Phaser.GameObjects.Text[] = [];
  private choice = 0;
  private onPick?: (choice: number) => void;

  constructor(private readonly scene: Phaser.Scene) {
    this.cursor = scene.add.triangle(0, 0, 0, 0, 0, 8, 4, 4, 0x606060).setOrigin(0);
    this.box = scene.add.container(0, 0, [this.cursor]).setScrollFactor(0).setDepth(1001).setVisible(false);
  }

  get isOpen() {
    return this.box.visible;
  }

  open(labels: string[], onPick: (choice: number) => void) {
    this.box.remove(this.cursor);
    this.box.removeAll(true); // the last question's answers
    this.options = labels.map((label) => this.scene.add.text(0, 0, label, TEXT_STYLE));
    const width = Math.max(...this.options.map((text) => text.width)) + 26;
    const height = labels.length * MENU_LINE + 12;
    const x = 238 - width;
    const y = 114 - height;

    const frame = this.scene.add.graphics();
    drawFrame(frame, x, y, width, height);
    this.box.add([frame, ...this.options]);
    this.options.forEach((text, i) => {
      text.setPosition(x + 16, y + 5 + i * MENU_LINE);
      // Mouse and touch: point at an answer to choose it, click to pick it.
      text.setInteractive({ useHandCursor: true })
        .on('pointerover', () => this.choose(i))
        .on('pointerdown', () => this.pick(i));
    });
    this.box.add(this.cursor);
    this.onPick = onPick;
    this.choose(0);
    this.box.setVisible(true);
  }

  close() {
    this.box.setVisible(false);
    this.onPick = undefined;
  }

  input(pressed: Set<Button>) {
    if (pressed.has('up')) this.choose(this.choice - 1);
    if (pressed.has('down')) this.choose(this.choice + 1);
    if (pressed.has('a')) this.pick(this.choice);
    else if (pressed.has('b')) this.pick(this.options.length - 1);
  }

  private choose(choice: number) {
    this.choice = Phaser.Math.Clamp(choice, 0, this.options.length - 1);
    const text = this.options[this.choice];
    this.cursor.setPosition(text.x - 9, text.y + 4);
  }

  private pick(choice: number) {
    const onPick = this.onPick;
    if (!onPick) return;
    play('blip');
    this.close();
    onPick(choice);
  }
}
