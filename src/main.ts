import Phaser from 'phaser';
import { EMBEDDED } from './controls';
import { BagScene } from './BagScene';
import { BikeIntroScene } from './BikeIntroScene';
import { IntroScene } from './IntroScene';
import { SuecaScene } from './SuecaScene';
import { TitleScene } from './TitleScene';
import { WorldScene } from './WorldScene';

// The game draws at the GBA's native 240×160 and is scaled up by a whole
// number of *device* pixels, so every pixel stays square. When that would leave
// much of the space empty (a small screen, like the Game Boy on the website on a
// phone), it fills the space exactly instead: on a phone's dense screen the
// slightly uneven pixels are hard to see, and a bigger picture is easy to see.
const WIDTH = 240;
const HEIGHT = 160;
const zoomToFit = () => {
  const ratio = window.devicePixelRatio || 1;
  const fit = Math.min(window.innerWidth / WIDTH, window.innerHeight / HEIGHT);
  const crisp = Math.max(1, Math.floor(fit * ratio)) / ratio;
  // Inside the Game Boy the screen is exactly the game's shape: always fill it.
  return EMBEDDED || crisp < fit * 0.85 ? fit : crisp;
};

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
  // The first one starts. BikeIntroScene isn't shown on its own: it's how the intro video's bike ride
  // was drawn.
  scene: [TitleScene, IntroScene, WorldScene, SuecaScene, BagScene, BikeIntroScene],
});

window.addEventListener('resize', () => game.scale.setZoom(zoomToFit()));

// Handy in the browser console while developing, e.g. game.scene.getScene('world').
if (import.meta.env.DEV) Object.assign(window, { game });
