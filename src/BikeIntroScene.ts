import Phaser from 'phaser';
import { takePresses } from './controls';
import { DEV_START } from './WorldScene';

/**
 * Before Alex's welcome: Emerald's opening bike ride (the second scene of src/intro.c in
 * pret/pokeemerald), with Alex on the bike. It runs frame for frame like the GBA: the same
 * scrolling backgrounds, drifting trees, Pokémon running alongside (Manectric, Torchic, Volbeat,
 * Flygon) and timings, counted in GBA frames from the scene's start.
 * Pictures from art/intro_bike.py and art/alex_bike.py. Any button skips it.
 */

// intro.c's timers, less TIMER_START_SCENE_2 (1026), so frame 0 is the fade in from white.
const MANECTRIC_ENTER = 62;
const PLAYER_DRIFT_BACK = 83;
const MANECTRIC_RUN_CIRCULAR = 142;
const PLAYER_MOVE_FORWARD = 188;
const TORCHIC_ENTER = 198;
const FLYGON_ENTER = 368;
const PLAYER_MOVE_BACKWARD = 372;
const PLAYER_HOLD_POSITION = 550;
const PLAYER_EXIT = 701;
const TORCHIC_SPEED_UP = 709;
const SCENERY_FREEZE = 830; // TIMER_TORCHIC_EXIT: the camera stops with Torchic
const END = 920;

const GBA_FRAME = 1000 / 59.7275;
// Sin() and Cos(): gSineTable (256 steps to the circle, scaled by 256) times the amplitude, >> 8.
const sin = (i: number, amplitude: number) => (amplitude * Math.round(Math.sin((i & 0xff) * Math.PI / 128) * 256)) >> 8;
const cos = (i: number, amplitude: number) => sin(i + 64, amplitude);

/** A GBA sprite animation: [frame, how many GBA frames to show it], then loop or stop. */
class GbaAnim {
  private i = 0;
  private timer: number;
  ended = false;

  constructor(private frames: [number, number][], private loop = true) {
    this.timer = frames[0][1];
  }

  get frame() {
    return this.frames[this.i][0];
  }

  step() {
    if (this.ended || --this.timer > 0) return;
    if (this.i + 1 < this.frames.length) this.i++;
    else if (this.loop) this.i = 0;
    if (!this.loop && this.i === this.frames.length - 1 && this.frames[this.i][1] === 0) this.ended = true;
    this.timer = this.frames[this.i][1];
  }
}

const TORCHIC_WALK = (): [number, number][] => [[0, 5], [1, 5], [2, 5], [1, 5]];
const TORCHIC_RUN = (): [number, number][] => [[0, 3], [1, 3], [2, 3], [1, 3]];

// The small trees that drift by on the hills: x, frame (big, middle, small), and how far they
// move each frame, in 1/65536ths of a pixel (sSpriteMetadata_Trees).
const TREES = [16, 80, 144, 208].map((x) => ({ x, frame: 0, speed: 0x2000 }))
  .concat([40, 104, 168, 232].map((x) => ({ x, frame: 1, speed: 0x1000 })))
  .concat([56, 120, 184, 248].map((x) => ({ x, frame: 2, speed: 0x800 })));

export class BikeIntroScene extends Phaser.Scene {
  private frame = 0;
  private elapsed = 0;
  private leaving = false;
  private hills!: Phaser.GameObjects.TileSprite;
  private trees!: Phaser.GameObjects.TileSprite;
  private grass!: Phaser.GameObjects.TileSprite;
  private smallTrees: { sprite: Phaser.GameObjects.Image; x: number; speed: number }[] = [];
  private alex!: Phaser.GameObjects.Sprite;
  private bike!: Phaser.GameObjects.Sprite;
  private flygon: Phaser.GameObjects.Image[] = [];
  private manectric = { sprite: null! as Phaser.GameObjects.Image, anim: new GbaAnim([[0, 4], [1, 4], [2, 4], [3, 4]]), state: 0, x: 272, y: 128, x2: 0, y2: 0, sinIdx: 0, cosIdx: 0 };
  private torchic = { sprite: null! as Phaser.GameObjects.Image, anim: new GbaAnim(TORCHIC_WALK()), state: 0, x: 288, y: 110, moveTimer: 0, delay: 0 };
  private volbeat = { sprite: null! as Phaser.GameObjects.Image, anim: new GbaAnim([[0, 2], [1, 2]]), state: 0, next: 0, delay: 0, x: 272, y: 80, x2: 0, y2: 0, cosY: 0, sinX: 0, sinY: 0, loops: 0 };
  private player = { x: 272, y: 100, wobble: 0, state: 0 };
  private flygonX2 = 0;
  private flygonState = 0;
  private flygonSin = 0;
  private scroll = { bg1: 0, bg2: 0, bg3: 8 };

  constructor() {
    super('bike-intro');
  }

  preload() {
    const d = 'assets/intro/';
    for (const name of ['bg3-hills-0', 'bg3-hills-1', 'bg2-trees-0', 'bg2-trees-1', 'bg1-grass'])
      this.load.image(name, d + name + '.png');
    this.load.spritesheet('trees-small', d + 'trees-small.png', { frameWidth: 16, frameHeight: 32 });
    this.load.spritesheet('bicycle', d + 'bicycle.png', { frameWidth: 64, frameHeight: 32 });
    this.load.spritesheet('flygon', d + 'flygon.png', { frameWidth: 64, frameHeight: 64 });
    this.load.spritesheet('manectric', d + 'manectric.png', { frameWidth: 64, frameHeight: 64 });
    this.load.spritesheet('torchic', d + 'torchic.png', { frameWidth: 32, frameHeight: 32 });
    this.load.spritesheet('volbeat', d + 'volbeat.png', { frameWidth: 32, frameHeight: 32 });
    this.load.spritesheet('alex-bike', 'assets/alex-bike.png', { frameWidth: 64, frameHeight: 64 });
  }

  create() {
    if (DEV_START) {
      this.scene.start('intro');
      return;
    }
    Object.assign(this, { frame: 0, elapsed: 0, leaving: false, flygonX2: 0, flygonState: 0, flygonSin: 0 });
    this.player = { x: 272, y: 100, wobble: 0, state: 0 };
    this.scroll = { bg1: 0, bg2: 0, bg3: 8 };
    this.manectric = { ...this.manectric, anim: new GbaAnim([[0, 4], [1, 4], [2, 4], [3, 4]]), state: 0, x: 272, y: 128, x2: 0, y2: 0, sinIdx: 0, cosIdx: 0 };
    this.torchic = { ...this.torchic, anim: new GbaAnim(TORCHIC_WALK()), state: 0, x: 288, y: 110, moveTimer: 0, delay: 0 };
    this.volbeat = { ...this.volbeat, anim: new GbaAnim([[0, 2], [1, 2]]), state: 0, next: 0, delay: 0, x: 272, y: 80, x2: 0, y2: 0, cosY: 0, sinX: 0, sinY: 0, loops: 0 };

    // BG3 the hills, BG2 the near trees, then the drifting tree sprites (OAM priority 3, so behind
    // BG1), BG1 the grass, and the sprites on top.
    this.hills = this.add.tileSprite(0, 0, 240, 160, 'bg3-hills-0').setOrigin(0);
    this.trees = this.add.tileSprite(0, 0, 240, 160, 'bg2-trees-0').setOrigin(0);
    this.smallTrees = TREES.map(({ x, frame, speed }) => {
      // The big tree is a 32×32 sprite: two 16-wide frames side by side.
      const sprite = frame === 0
        ? this.add.image(0, 88, this.bigTree()).setOrigin(0.5)
        : this.add.image(0, 88, 'trees-small', frame + 1).setOrigin(0.5);
      return { sprite, x, speed };
    });
    this.grass = this.add.tileSprite(0, 0, 240, 160, 'bg1-grass').setOrigin(0);

    this.anims.create({ key: 'pedal', frames: this.anims.generateFrameNumbers('alex-bike', {}), frameRate: 59.7275 / 4, repeat: -1 });
    this.anims.create({ key: 'wheels', frames: this.anims.generateFrameNumbers('bicycle', {}), frameRate: 59.7275 / 4, repeat: -1 });
    // Back to front, as their subpriorities stack them: Flygon, Volbeat, the bike, Alex, Torchic,
    // Manectric.
    this.flygon = [this.add.image(0, 0, 'flygon', 0), this.add.image(0, 0, 'flygon', 1)];
    this.volbeat.sprite = this.add.image(0, 0, 'volbeat', 0);
    this.bike = this.add.sprite(0, 0, 'bicycle').play('wheels');
    this.alex = this.add.sprite(0, 0, 'alex-bike').play('pedal');
    this.torchic.sprite = this.add.image(0, 0, 'torchic', 0);
    this.manectric.sprite = this.add.image(0, 0, 'manectric', 0);

    this.place();
    this.cameras.main.fadeIn(16 * GBA_FRAME, 255, 255, 255);
  }

  /** trees_small.png's 32×32 tree, put back together from the sheet's first two 16-wide frames. */
  private bigTree() {
    if (!this.textures.exists('tree-big')) {
      const t = this.textures.createCanvas('tree-big', 32, 32)!;
      const src = this.textures.get('trees-small').getSourceImage() as HTMLImageElement;
      t.getContext().drawImage(src, 0, 0, 32, 32, 0, 0, 32, 32);
      t.refresh();
    }
    return 'tree-big';
  }

  update(_time: number, delta: number) {
    if (this.leaving) return;
    if (takePresses().size) return this.leave(300);
    this.elapsed += delta;
    while (this.elapsed >= GBA_FRAME && !this.leaving) {
      this.elapsed -= GBA_FRAME;
      this.step();
    }
    this.place();
  }

  /** One GBA frame of Task_Scene2_BikeRide and its sprites' callbacks. */
  private step() {
    const f = this.frame++;
    const p = this.player;
    if (f === PLAYER_DRIFT_BACK) p.state = 1;
    if (f === PLAYER_MOVE_FORWARD) p.state = 0;
    if (f === FLYGON_ENTER) this.flygonState = 1;
    if (f === PLAYER_MOVE_BACKWARD) p.state = 2;
    if (f === PLAYER_HOLD_POSITION) p.state = 3;
    if (f === PLAYER_EXIT) p.state = 4;
    if (f > END) return this.leave(144 * GBA_FRAME);

    // The scenery: BG1 4px a frame, BG2 a quarter, BG3 next to nothing; the trees' colours swap
    // every 4 frames (CycleSceneryPalette). Rightwards, as Alex rides left.
    if (f < SCENERY_FREEZE) {
      this.scroll.bg1 -= 4;
      this.scroll.bg2 -= 0.25;
      this.scroll.bg3 -= 1 / 256;
      for (const t of this.smallTrees) {
        t.x += t.speed / 0x10000;
        if (t.x > 255) t.x = -32;
      }
      if (!(f & 3)) {
        const phase = f & 4 ? 1 : 0;
        this.hills.setTexture(`bg3-hills-${phase}`);
        this.trees.setTexture(`bg2-trees-${phase}`);
      }
    }

    // SpriteCB_PlayerOnBicycle
    if (p.state === 0) p.x--;
    else if (p.state === 1) { if (!(f & 7)) p.x++; }
    else if (p.state === 2) { if (p.x <= 120 || f & 7) p.x++; }
    else if (p.state === 4) { if (p.x > -32) p.x -= 2; }
    if (!(f & 7)) p.wobble = p.wobble !== 0 ? 0 : [-1, 1, 0, 0][Math.floor(Math.random() * 4)];

    // SpriteCB_Flygon: it shoots across to the right, glides back to the middle, then off left,
    // bobbing, and rising and falling once over the whole ride.
    const left = -96;
    if (this.flygonState === 1) {
      if (left + this.flygonX2 < 240 + 64) this.flygonX2 += 8;
      else this.flygonState = 2;
    } else if (this.flygonState === 2) {
      if (left + this.flygonX2 > 120) this.flygonX2 -= 1;
      else this.flygonState = 3;
    } else if (this.flygonState === 3 && this.flygonX2 > 0) {
      this.flygonX2 -= 2;
    }
    this.flygonSin = (this.flygonSin + 4) & 0xff;

    this.stepManectric(f);
    this.stepTorchic(f);
    this.stepVolbeat();
  }

  /** SpriteCB_Manectric: runs in from the right, then loops round in front of the bike and away. */
  private stepManectric(f: number) {
    const m = this.manectric;
    m.anim.step();
    if (m.state === 0) {
      if (f === MANECTRIC_ENTER) m.state = 1;
      return;
    }
    if (m.state === 1) {
      m.x -= 2;
      if (f !== MANECTRIC_RUN_CIRCULAR) return;
      m.y -= 12;
      m.sinIdx = 0x80;
      m.cosIdx = 0;
      m.state = 2;
    }
    if (m.state === 2) {
      if (m.x + m.x2 <= -32) {
        m.state = 3; // gone
        return;
      }
      if ((m.sinIdx & 0xff) < 64) {
        m.x2 = sin(m.sinIdx, 16);
      } else {
        if ((m.sinIdx & 0xff) === 64) m.x -= 48;
        m.x2 = sin(m.sinIdx, 64);
      }
      m.sinIdx++;
      m.y2 = cos(m.cosIdx, 12);
      m.cosIdx++;
    }
  }

  /** SpriteCB_Torchic: runs to keep up, slows to a walk, sprints, trips and tumbles off behind,
   * then comes running back through as the scenery stops. */
  private stepTorchic(f: number) {
    const t = this.torchic;
    t.anim.step();
    const creep = (by: number, dx: number) => {
      t.moveTimer += by;
      if (t.moveTimer & 0xff00) {
        t.x += dx;
        t.moveTimer &= 0xff;
      }
    };
    switch (t.state) {
      case 0:
        if (f === TORCHIC_ENTER) {
          t.anim = new GbaAnim(TORCHIC_RUN());
          t.state++;
        }
        break;
      case 1:
        if (f === PLAYER_HOLD_POSITION) {
          t.anim = new GbaAnim(TORCHIC_WALK());
          t.state++;
        } else creep(64, -1);
        break;
      case 2:
        if (f !== TORCHIC_SPEED_UP) creep(32, 1);
        else {
          t.anim = new GbaAnim(TORCHIC_RUN());
          t.state++;
          t.delay = 80;
        }
        break;
      case 3:
        if (--t.delay) creep(64, -1);
        else {
          t.anim = new GbaAnim([[3, 4], [4, 6], [5, 0]], false); // the trip
          t.state++;
        }
        break;
      case 4:
        if (t.anim.ended) t.x += 4;
        if (t.x > 336) {
          t.anim = new GbaAnim(TORCHIC_RUN());
          t.state++;
        }
        break;
      case 5:
        if (f >= SCENERY_FREEZE) t.x -= 2;
        break;
    }
  }

  /** SpriteCB_Volbeat: flies in, zips back, down and forward, does three figures of eight, and off. */
  private stepVolbeat() {
    const v = this.volbeat;
    v.anim.step();
    v.cosY += 4;
    const wait = (delay: number, next: number) => Object.assign(v, { state: 8, delay, next });
    switch (v.state) {
      case 0:
        if (++v.delay < 180) break;
        v.state++;
      // fallthrough
      case 1:
        v.x -= 4;
        if (v.x === 60) wait(20, 2);
        break;
      case 2:
        v.x += 8;
        v.y -= 2;
        if (v.x === 124) wait(20, 3);
        break;
      case 3:
        v.y += 4;
        if (v.y === 80) wait(10, 4);
        break;
      case 4:
        v.x -= 8;
        v.y -= 2;
        if (v.x === 60) wait(10, 5);
        break;
      case 5:
        v.x += 60;
        Object.assign(v, { sinX: 0xc0, sinY: 0x80, loops: 3, state: 6 });
      // fallthrough
      case 6:
        v.x2 = sin(v.sinX, 0x3c);
        v.y2 = sin(v.sinY, 0x14);
        v.sinX += 2;
        v.sinY += 4;
        if ((v.sinX & 0xff) === 64 && --v.loops === 0) {
          v.x += v.x2;
          v.x2 = 0;
          v.state++;
        }
        break;
      case 7:
        v.x -= 2;
        v.y2 = sin(v.sinY, 0x14);
        v.sinY += 4;
        break;
      case 8:
        v.y2 = cos(v.cosY, 2);
        if (!--v.delay) v.state = v.next;
        break;
    }
  }

  private place() {
    const f = this.frame;
    this.grass.tilePositionX = Math.trunc(this.scroll.bg1);
    this.trees.tilePositionX = Math.trunc(this.scroll.bg2);
    this.hills.tilePositionX = Math.trunc(this.scroll.bg3);
    for (const t of this.smallTrees) t.sprite.x = Math.trunc(t.x);

    const p = this.player;
    this.alex.setPosition(p.x, p.y + p.wobble);
    this.bike.setPosition(p.x, p.y + 8 + p.wobble);

    const rise = sin((Math.min(f, 512) >> 2) & 0x7f, 48);
    const y = 60 + sin(this.flygonSin, 8) - rise;
    this.flygon[0].setPosition(-96 + this.flygonX2, y);
    this.flygon[1].setPosition(-32 + this.flygonX2, y);

    const m = this.manectric, t = this.torchic, v = this.volbeat;
    m.sprite.setPosition(m.x + m.x2, m.y + m.y2).setFrame(m.anim.frame).setVisible(m.state < 3);
    t.sprite.setPosition(t.x, t.y).setFrame(t.anim.frame);
    v.sprite.setPosition(v.x + v.x2, v.y + v.y2).setFrame(v.anim.frame).setVisible(v.x >= -16);
  }

  private leave(duration: number) {
    if (this.leaving) return;
    this.leaving = true;
    this.cameras.main.fadeOut(duration, 255, 255, 255);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => this.scene.start('intro'));
  }
}
