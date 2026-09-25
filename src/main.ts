import Phaser from 'phaser';
import { SuecaScene } from './SuecaScene';
import { WorldScene } from './WorldScene';

// The game draws at the GBA's native 240×160 and is scaled up by whole
// numbers only, so every pixel stays square.
const WIDTH = 240;
const HEIGHT = 160;
const zoomToFit = () =>
  Math.max(1, Math.floor(Math.min(window.innerWidth / WIDTH, window.innerHeight / HEIGHT)));

// Text uses the Emerald font (pixel-exact at 16px), so load it before the first scene starts.
const font = new FontFace('Emerald', 'url(assets/emerald/pokemon-emerald-pro.ttf)');
document.fonts.add(await font.load());

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: WIDTH,
  height: HEIGHT,
  pixelArt: true,
  backgroundColor: '#101018',
  scale: { mode: Phaser.Scale.NONE, autoCenter: Phaser.Scale.CENTER_BOTH, zoom: zoomToFit() },
  scene: [WorldScene, SuecaScene],
});

window.addEventListener('resize', () => game.scale.setZoom(zoomToFit()));

// Handy in the browser console while developing, e.g. game.scene.getScene('world').
if (import.meta.env.DEV) Object.assign(window, { game });
