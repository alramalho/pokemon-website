import Phaser from 'phaser';
import { TILE } from './tiles';

const SPEED = 40; // pixels per second: a gentle Lisbon crawl
const FIRST_DELAY = 5000;
const GAP = [20000, 35000]; // wait between trams, in ms
const WIDTH = 80;
const WHEELS = 43; // the wheels' bottom, in pixels from the top of the tram sprite

/**
 * The eléctrico: every so often a tram drives along the rails, alternating
 * direction. It covers the rails row and the row above; nobody can walk into
 * it, and it waits (ringing its bell) if someone is standing on the tracks.
 */
export class Tram {
  private readonly sprite: Phaser.GameObjects.Image;
  private readonly bell: Phaser.GameObjects.Text;
  private readonly rows: [number, number];
  private direction: 1 | -1 = 1;
  private running = false;
  private waiting = false;
  private clock = 0; // ms of game time, which runs faster while the player holds turbo
  private nextAt = FIRST_DELAY;

  constructor(
    private readonly scene: Phaser.Scene,
    railsRow: number,
    private readonly mapWidth: number,
    private readonly isOccupied: (x: number, y: number) => boolean,
    textStyle: Phaser.Types.GameObjects.Text.TextStyle,
  ) {
    this.rows = [railsRow - 1, railsRow];
    this.sprite = scene.add.image(0, railsRow * TILE + 13 - WHEELS, 'lisbon', 'tram')
      .setOrigin(0, 0)
      .setDepth(railsRow + 0.5)
      .setVisible(false);
    this.bell = scene.add.text(0, 0, 'Ding ding!', { ...textStyle, backgroundColor: '#f8f8f8', padding: { x: 3, y: 0 } })
      .setDepth(900)
      .setVisible(false);
  }

  /** Is this tile taken by the tram right now? */
  covers(x: number, y: number) {
    if (!this.running || !this.rows.includes(y)) return false;
    const left = Math.floor((this.sprite.x + 2) / TILE);
    const right = Math.floor((this.sprite.x + WIDTH - 3) / TILE);
    return x >= left && x <= right;
  }

  update(delta: number) {
    this.clock += delta;
    if (!this.running) {
      if (this.clock < this.nextAt) return;
      this.running = true;
      this.sprite.setX(this.direction > 0 ? -WIDTH : this.mapWidth).setFlipX(this.direction < 0).setVisible(true);
    }

    // Look one pixel ahead of the tram's nose: is anyone on the tracks there?
    const nextX = this.sprite.x + this.direction * SPEED * (delta / 1000);
    const nose = this.direction > 0 ? nextX + WIDTH - 3 : nextX + 2;
    const blocked = this.rows.some((row) => this.isOccupied(Math.floor(nose / TILE), row));
    if (blocked) {
      if (!this.waiting) this.ring();
      this.waiting = true;
      return;
    }
    this.waiting = false;
    this.sprite.setX(nextX);

    if (nextX < -WIDTH - 1 || nextX > this.mapWidth + 1) {
      this.running = false;
      this.sprite.setVisible(false);
      this.direction = this.direction > 0 ? -1 : 1;
      this.nextAt = this.clock + Phaser.Math.Between(GAP[0], GAP[1]);
    }
  }

  private ring() {
    const front = this.direction > 0 ? this.sprite.x + WIDTH - 20 : this.sprite.x;
    this.bell.setPosition(front, this.sprite.y - 6).setVisible(true);
    this.scene.time.delayedCall(1200, () => this.bell.setVisible(false));
  }
}
