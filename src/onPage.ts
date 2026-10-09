import type Phaser from 'phaser';
import type { Rect } from './showcase';

/** Where a rectangle of a scene (in game pixels) is on the page, in CSS pixels. */
export function onPage(scene: Phaser.Scene, x: number, y: number, width: number, height: number): Rect {
  const canvas = scene.game.canvas.getBoundingClientRect();
  const k = canvas.width / scene.scale.width;
  const view = scene.cameras.main.worldView;
  return { x: canvas.left + (x - view.x) * k, y: canvas.top + (y - view.y) * k, width: width * k, height: height * k };
}
