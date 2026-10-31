import Phaser from 'phaser';
import { ANIMALS, NPC_SHEET, PLAYER_RUN_SHEET, PLAYER_SHEET, sliceAnimals, sliceNpcs, slicePlayer } from './characters';
import { EMBEDDED, isHeld, takePresses, TURBO, type Button } from './controls';
import { Dialogue, TEXT_STYLE } from './Dialogue';
import { play } from './sound';
import LISBON from './lisbon-sheet.json';
import { MAPS, type Facing, type GameMap, type MapId, type Npc, type Prop } from './maps';
import { flags, present } from './story';
import { bag, PAINTINGS, paintingImage, paintingMini, type Painting } from './paintings';
import { propFootprint } from './props';
import { onPage } from './onPage';
import { preloadPaintings, showPainting, type InGameShowcase } from './showcase/inGame';
import { openTab, showProject, type InGameProject } from './project/inGame';
import type { Rect } from './project/index';
import { PROJECTS, type Project } from './projects';
import { StartMenu } from './StartMenu';
import { RULES } from './sueca';
import { buildTiles, SHEET_FILES, TILE, type SheetLayout, type SheetName } from './tiles';
import { Tram } from './Tram';

const STEP_MS = 240; // time to walk one tile
const RUN_MS = 120; // …and to run it, holding B
const BUMP_MS = 360; // walking into a wall
const SCREEN = { x: 12, y: 0, width: 22, height: 15 }; // a desk's monitor, in the desk's pixels (art/draw/office.py)
const TURN_MS = 90; // a quick tap from standing only turns you around

const DELTA: Record<Facing, [number, number]> = {
  up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0],
};
const OPPOSITE: Record<Facing, Facing> = { up: 'down', down: 'up', left: 'right', right: 'left' };

type NpcSprite = { npc: Npc; sprite: Phaser.GameObjects.Sprite };

/**
 * A map as the story stands: tiles changed by what has happened, and only the warps, words,
 * people and props that are there now. People are copies, so they can walk about.
 */
function asTheStoryStands(map: GameMap): GameMap {
  const rows = [...map.rows];
  for (const change of map.changes ?? []) {
    if (!flags.has(change.flag)) continue;
    change.rows.forEach((row, i) => {
      const y = change.y + i;
      rows[y] = rows[y].slice(0, change.x) + row + rows[y].slice(change.x + row.length);
    });
  }
  return {
    ...map, rows,
    warps: map.warps.filter(present),
    talk: map.talk.filter(present),
    npcs: map.npcs.filter(present).map((npc) => ({ ...npc })),
    props: map.props?.filter(present),
  };
}

/** Where to arrive, and (`say`) anything said as you do. */
interface Spawn { mapId: MapId; x: number; y: number; facing: Facing; say?: string[] }
const START: Spawn = { mapId: 'bedroom', x: 5, y: 4, facing: 'down' };
// While developing, ?start=studio,7,8,up starts somewhere else (handy for screenshots).
export const DEV_START: Spawn | undefined = (() => {
  const start = import.meta.env.DEV && new URLSearchParams(location.search).get('start');
  if (!start) return undefined;
  const [mapId, x, y, facing = 'down'] = start.split(',');
  return { mapId: mapId as MapId, x: Number(x), y: Number(y), facing: facing as Facing };
})();

/**
 * One scene runs every map. Walking through a door or down the stairs
 * restarts this scene with a different map and starting tile.
 *
 * The player lives on the tile grid: `tx, ty` is the tile they stand on, and
 * the sprite only slides between tiles for the walking animation.
 */
export class WorldScene extends Phaser.Scene {
  private map!: GameMap;
  private solid: boolean[][] = [];
  private player!: Phaser.GameObjects.Sprite;
  private npcs: NpcSprite[] = [];
  private props: { prop: Prop; sprite: Phaser.GameObjects.Image; area: Phaser.Geom.Rectangle; fade: boolean }[] = [];
  private propFeet = new Set<string>(); // "x,y" of every tile a prop blocks
  private tram?: Tram;
  private dialogue!: Dialogue;
  private startMenu!: StartMenu;
  private showcase?: InGameShowcase; // one of Alex's paintings, lifted out of the game
  private project?: InGameProject; // one of Alex's projects, open over the whole page

  private tx = 0;
  private ty = 0;
  private facing: Facing = 'down';
  private target?: [number, number]; // the tile being walked into, mid-step
  private moving = false; // mid-step: ignore input until the step ends
  private walking = false; // holding a direction since the last step
  private leaving = false; // fading out to another map
  private scripted = false; // something is happening that you just watch
  private nextFoot = 1;
  private turnUntil = 0;
  private clock = 0; // ms of game time; runs TURBO times faster while Space is held
  private turboBadge!: Phaser.GameObjects.Text;

  constructor() {
    super('world');
  }

  preload() {
    // Phaser loads these once; restarting the scene for another map reuses them.
    for (const [name, file] of Object.entries(SHEET_FILES)) this.load.image(name, file);
    this.load.image('player', PLAYER_SHEET);
    this.load.image('player-run', PLAYER_RUN_SHEET);
    this.load.image('npcs', NPC_SHEET);
    for (const [name, file] of Object.entries(ANIMALS)) this.load.image(name, file);
  }

  create(data: Partial<Spawn>) {
    const spawn = { ...START, ...DEV_START, ...data };
    this.map = asTheStoryStands(MAPS[spawn.mapId]);

    // A restarted scene keeps its fields, so reset the per-map state.
    this.moving = this.walking = this.leaving = this.scripted = false;
    this.target = undefined;
    this.npcs = [];
    this.props = [];
    this.propFeet.clear();
    this.tram = undefined;
    this.showcase = undefined;
    this.project = undefined;

    if (!this.textures.exists('mom')) {
      slicePlayer(this);
      sliceNpcs(this);
      sliceAnimals(this);
      // Name every piece of the Lisbon sheet, so props and the tram can be drawn from it.
      const lisbon = this.textures.get('lisbon');
      for (const [name, [x, y, w, h]] of Object.entries(LISBON)) lisbon.add(name, 0, x * TILE, y * TILE, w * TILE, h * TILE);
    }

    // 1. Ground: turn the text rows into tile numbers and hand them to Phaser. Every sheet is
    //    added to the tilemap, numbered one after another, so a map can mix tiles from any of them.
    const layout = {} as SheetLayout;
    let firstIndex = 0;
    for (const name of Object.keys(SHEET_FILES) as SheetName[]) {
      const image = this.textures.get(name).getSourceImage();
      const columns = image.width / TILE;
      layout[name] = { firstIndex, columns };
      firstIndex += columns * (image.height / TILE);
    }
    const { ground, objects, solid } = buildTiles(this.map.tileset, this.map.rows, this.map.ground, layout);
    this.solid = solid;
    let tilemap!: Phaser.Tilemaps.Tilemap;
    for (const data of [ground, objects]) {
      tilemap = this.make.tilemap({ data, tileWidth: TILE, tileHeight: TILE });
      const tilesets = Object.entries(layout).map(([name, sheet]) =>
        tilemap.addTilesetImage(name, name, TILE, TILE, 0, 0, sheet.firstIndex)!);
      tilemap.createLayer(0, tilesets, 0, 0);
    }

    // 2. Props and characters stand on top of the ground. Everything is drawn in order of how
    //    far down the screen it stands, so you pass behind a tree and in front of its trunk.
    for (const prop of this.map.props ?? []) {
      const foot = propFootprint(prop.sprite, prop.x, prop.y);
      // A painting that's in the bag has left its easel or frame empty.
      const frame = prop.painting && bag.includes(prop.painting) ? PAINTINGS[prop.painting].empty : prop.sprite;
      const sprite = this.add.image(prop.x * TILE, prop.y * TILE, 'lisbon', frame)
        .setOrigin(0, 0)
        .setFlipX(prop.flip ?? false)
        .setDepth(foot.flat ? 0.5 : foot.bottom + 0.5); // flat ones lie under everyone
      foot.blocked.forEach(([x, y]) => this.propFeet.add(`${x},${y}`));
      this.props.push({ prop, sprite, fade: foot.fade, area: new Phaser.Geom.Rectangle(prop.x, prop.y, foot.width, foot.height) });
    }
    // Paintings here: get their 3D showcase ready, so looking at one starts at once.
    const paintings = (this.map.props ?? []).flatMap((prop) => (prop.painting ? [prop.painting] : []));
    if (paintings.length) preloadPaintings(paintings.flatMap((painting) => [paintingMini(painting), paintingImage(painting)]));
    if (this.map.tram) {
      const occupied = (x: number, y: number) =>
        (x === this.tx && y === this.ty) || (this.target?.[0] === x && this.target?.[1] === y)
        || this.npcs.some(({ npc }) => npc.x === x && npc.y === y);
      this.tram = new Tram(this, this.map.tram.row, this.map.rows[0].length * TILE, occupied, TEXT_STYLE);
    }

    for (const npc of this.map.npcs) {
      const sprite = this.add.sprite(0, 0, npc.sprite).setOrigin(0.5, 1);
      this.placeOnTile(sprite, npc.x, npc.y);
      this.pose(sprite, npc.facing, 0);
      this.npcs.push({ npc, sprite });
    }
    // Brendan's frames are 15px wide, so centring him would put him on a half pixel, and
    // flipped to face right he'd be drawn with columns doubled and dropped. Anchoring on
    // pixel 7 keeps every pixel whole, whichever way he faces.
    this.player = this.add.sprite(0, 0, 'player').setOrigin(7 / 15, 1);
    this.tx = spawn.x;
    this.ty = spawn.y;
    this.facing = spawn.facing;
    this.placeOnTile(this.player, this.tx, this.ty);
    this.pose(this.player, this.facing, 0);

    // 3. Camera: small rooms sit centred on black; bigger maps scroll with the player.
    const camera = this.cameras.main;
    const width = tilemap.widthInPixels;
    const height = tilemap.heightInPixels;
    if (width <= camera.width && height <= camera.height) {
      camera.centerOn(width / 2, height / 2);
    } else {
      camera.setBounds(0, 0, width, height);
      camera.startFollow(this.player, true);
      camera.setFollowOffset(0, TILE / 2);
    }
    camera.fadeIn(200, 0, 0, 0);

    // 4. Interface drawn above the world.
    this.dialogue = new Dialogue(this);
    this.startMenu = new StartMenu(this, ['BAG', 'EXIT']);
    this.turboBadge = this.add.text(this.cameras.main.width - 4, 3, '>> x' + TURBO, { ...TEXT_STYLE, color: '#f8f8f8', shadow: { offsetX: 1, offsetY: 1, color: '#383850', fill: true } })
      .setOrigin(1, 0)
      .setScrollFactor(0)
      .setDepth(1000)
      .setVisible(false);
    this.showMapName(this.map.name);

    if (spawn.say) this.dialogue.open(spawn.say);
  }

  update(_time: number, realDelta: number) {
    // Turbo: speed up the scene's timers and tweens (walking, typing, bumps) and our own clock.
    const speed = isHeld('fast') ? TURBO : 1;
    this.time.timeScale = speed;
    this.tweens.timeScale = speed;
    this.turboBadge.setVisible(speed > 1);
    const delta = realDelta * speed;
    this.clock += delta;
    const time = this.clock;
    this.tram?.update(delta);
    this.fadePropsInFront();

    // Take presses every frame, so a press made mid-step isn't replayed afterwards.
    const pressed = takePresses();
    const action = pressed.has('a');
    if (this.leaving) return;

    if (this.showcase) {
      for (const button of ['a', 'b'] as const) if (pressed.has(button)) this.showcase.press(button);
      return;
    }
    if (this.project) {
      if (pressed.has('b')) this.project.close();
      return;
    }
    if (this.startMenu.isOpen) {
      this.startMenu.input(pressed);
      return;
    }
    if (this.dialogue.isOpen) {
      this.dialogue.input(pressed);
      return;
    }
    if (this.moving || this.scripted) return;
    if (pressed.has('start')) {
      this.walking = false;
      this.startMenu.open((choice) => choice === 'BAG' && this.openBag());
      return;
    }
    if (action) {
      this.interact();
      return;
    }

    const direction = this.chosenDirection(pressed);
    if (!direction) {
      this.walking = false;
      return;
    }
    if (direction !== this.facing && !this.walking) {
      this.facing = direction;
      this.pose(this.player, direction, 0);
      this.turnUntil = time + TURN_MS;
      return;
    }
    if (time < this.turnUntil) return;
    this.step(direction);
  }

  private step(direction: Facing) {
    const [dx, dy] = DELTA[direction];
    const x = this.tx + dx;
    const y = this.ty + dy;
    const foot = this.nextFoot;
    this.nextFoot = foot === 1 ? 2 : 1;
    this.facing = direction;
    this.walking = true;
    this.moving = true;
    const blocked = this.isBlocked(x, y);
    // Holding B runs, twice as fast, in the running frames (like Emerald's running shoes).
    const running = isHeld('b') && !blocked;
    this.pose(this.player, direction, foot, running);

    if (blocked) {
      // Walk in place, like bumping into a wall in the originals, with a thud.
      play('bump');
      this.time.delayedCall(BUMP_MS / 2, () => this.pose(this.player, direction, 0));
      this.time.delayedCall(BUMP_MS, () => { this.moving = false; });
      return;
    }

    this.player.setDepth(Math.max(this.ty, y));
    this.target = [x, y];
    this.tweens.add({
      targets: this.player,
      x: this.player.x + dx * TILE,
      y: this.player.y + dy * TILE,
      duration: running ? RUN_MS : STEP_MS,
      onUpdate: (tween) => {
        if (tween.progress >= 0.5) this.pose(this.player, direction, 0, running);
      },
      onComplete: () => {
        this.tx = x;
        this.ty = y;
        this.target = undefined;
        this.player.setDepth(y);
        this.moving = false;
        if (running && !isHeld('b')) this.pose(this.player, direction, 0);
        const warp = this.map.warps.find((w) => w.x === x && w.y === y);
        if (warp) this.goTo({ mapId: warp.to, x: warp.toX, y: warp.toY, facing: warp.facing });
      },
    });
  }

  private isBlocked(x: number, y: number) {
    if (this.solid[y]?.[x] === undefined) return true; // off the map
    if (this.map.warps.some((w) => w.x === x && w.y === y)) return false; // doors and stairs
    return this.solid[y][x]
      || this.propFeet.has(`${x},${y}`)
      || (this.tram?.covers(x, y) ?? false)
      || this.npcs.some(({ npc }) => npc.x === x && npc.y === y);
  }

  /** Trees and the like turn see-through while the player stands behind them. */
  private fadePropsInFront() {
    for (const { sprite, area, fade } of this.props) {
      if (!fade) continue;
      const behind = area.contains(this.tx + 0.5, this.ty + 0.5) && this.ty < area.bottom - 1;
      sprite.setAlpha(behind ? 0.55 : 1);
    }
  }

  /** Z: talk to whoever or whatever is on the tile the player faces. */
  private interact() {
    const [dx, dy] = DELTA[this.facing];
    const x = this.tx + dx;
    const y = this.ty + dy;

    const person = this.npcs.find(({ npc }) => npc.x === x && npc.y === y);
    if (person) {
      this.pose(person.sprite, OPPOSITE[this.facing], 0);
      if (person.npc.game === 'sueca') this.offerSueca(person.npc.lines);
      else if (person.npc.quest === 'raccoon') this.grandma(person);
      else this.dialogue.open(person.npc.lines);
      return;
    }
    const prop = this.props.find(({ prop }) =>
      propFootprint(prop.sprite, prop.x, prop.y).blocked.some(([bx, by]) => bx === x && by === y))?.prop;
    const talk = this.map.talk.find((t) => t.x === x && t.y === y);
    if (talk?.project && talk.lift) {
      const { piece, x: px, y: py } = talk.lift;
      const frame = this.textures.getFrame('lisbon', piece);
      this.offerProject(talk.lines, talk.project, () => ({
        mini: this.picture(piece, 0, 0, frame.cutWidth, frame.cutHeight).toDataURL('image/png'),
        from: onPage(this, px * TILE, py * TILE, frame.cutWidth, frame.cutHeight),
      }));
      return;
    }
    const lines = talk?.lines
      ?? (prop && (prop.lines ?? this.map.look[prop.sprite]))
      ?? this.map.look[this.map.rows[y]?.[x] ?? ''];
    if (prop?.painting) {
      const entry = this.props.find((p) => p.prop === prop)!;
      if (bag.includes(prop.painting)) this.dialogue.open(PAINTINGS[prop.painting].gone);
      else this.lookAtPainting(entry, prop.painting);
      return;
    }
    if (prop?.project) {
      const { sprite } = this.props.find((p) => p.prop === prop)!;
      this.offerProject(lines ?? [], prop.project, () => ({
        mini: this.deskScreen(prop.sprite),
        from: onPage(this, sprite.x + SCREEN.x, sprite.y + SCREEN.y, SCREEN.width, SCREEN.height),
      }));
      return;
    }
    if (lines) this.dialogue.open(lines);
  }

  /**
   * After a desk's words (or a building's): "Check it out?", and if so, open the project from
   * there: `lift` says what lifts off the map to become the project, and where it is on the page.
   */
  private offerProject(lines: string[], project: Project | Project[], lift: () => { mini: string; from: Rect }) {
    const projects = Array.isArray(project) ? project : [project];
    if (projects.length === 1 && PROJECTS[projects[0]].newTab) {
      const { url, label } = PROJECTS[projects[0]];
      this.dialogue.ask([...lines, `Open ${label.toUpperCase()} in a new tab?`], ['YES', 'NO'], (choice) => choice === 0 && openTab(url));
      return;
    }
    const question = projects.length > 1 ? 'Check one out?' : 'Check it out?';
    const options = projects.length > 1 ? [...projects.map((p) => PROJECTS[p].label.toUpperCase()), 'NO'] : ['YES', 'NO'];
    this.dialogue.ask([...lines, question], options, (choice) => {
      if (choice < projects.length) this.openProject(projects[choice], lift());
    });
  }

  /**
   * Lift a desk's screen (or a building) out of the game and open the project itself over the
   * whole page (src/project/). The world waits; B (or the box in the corner) brings it back.
   */
  private openProject(project: Project, lift: { mini: string; from: Rect }) {
    play('warp');
    this.project = showProject({ ...PROJECTS[project], ...lift }, () => (this.project = undefined));
  }

  /** A rectangle of a piece of the Lisbon sheet, as a picture (a data: URL). */
  private picture(piece: string, x: number, y: number, width: number, height: number) {
    const frame = this.textures.getFrame('lisbon', piece);
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    canvas.getContext('2d')!.drawImage(frame.source.image as CanvasImageSource, frame.cutX + x, frame.cutY + y, width, height, 0, 0, width, height);
    return canvas;
  }

  /** The monitor on a desk, as a picture: what lifts off the desk when its project opens. */
  private deskScreen(piece: string) {
    const canvas = this.picture(piece, SCREEN.x, SCREEN.y, SCREEN.width, SCREEN.height);
    // The papers on the desk lap over the monitor's left edge: carry its frame on down instead.
    canvas.getContext('2d')!.drawImage(canvas, 0, 4, 1, 1, 0, 9, 1, SCREEN.height - 9);
    return canvas.toDataURL('image/png');
  }

  /**
   * Lift one of Alex's paintings out of the room and show it in 3D (src/showcase/). The world
   * waits meanwhile, passing A and B on; A collects it into the bag, B puts it back.
   */
  private lookAtPainting(entry: (typeof this.props)[number], painting: Painting) {
    const def = PAINTINGS[painting];
    const { sprite } = entry;
    this.showcase = showPainting({
      image: paintingImage(painting),
      mini: paintingMini(painting),
      title: def.title,
      caption: def.caption,
      from: onPage(this, sprite.x + def.at[0], sprite.y + def.at[1], def.size[0], def.size[1]),
      home: onPage(this, this.player.x - 8, this.player.y - 21, 16, 21),
    }, {
      onReady: () => sprite.setFrame(def.empty),
      onClose: (choice) => {
        this.showcase = undefined;
        if (choice === 'leave') {
          sprite.setFrame(def.piece);
          return;
        }
        bag.push(painting);
        // The plain portfolio on the Game Boy's page shows the paintings that have been found.
        if (EMBEDDED) window.parent.postMessage({ kind: 'painting-found', painting }, '*');
        play('item');
        this.dialogue.open([`You got the ${def.name} watercolour!`, `You put it in your BAG.`]);
      },
    });
  }

  /**
   * The grandma by the convent gate has always wanted a painting of her raccoon, GUAXINIM. Bring
   * her the one from the arts studio and she jumps for joy, opens the gate (she has the key) and
   * takes you into the convent's garden.
   */
  private grandma(person: NpcSprite) {
    if (!bag.includes('raccoon')) {
      this.dialogue.open(person.npc.lines);
      return;
    }
    this.dialogue.ask([
      'GRANDMA: Bom dia! Oh... what have you got there?',
      'GRANDMA: Is that... is that GUAXINIM?',
      'Give GRANDMA the RACCOON watercolour?',
    ], ['YES', 'NO'], (choice) => {
      if (choice !== 0) {
        this.dialogue.open(['GRANDMA: Ah... well. If you change your mind, I am right here.']);
        return;
      }
      bag.splice(bag.indexOf('raccoon'), 1);
      play('item');
      this.dialogue.open(['You gave GRANDMA the RACCOON watercolour.'], () => this.grandmaIsDelighted(person));
    });
  }

  private grandmaIsDelighted(grandma: NpcSprite) {
    this.scripted = true;
    const raccoon = this.npcs.find(({ npc }) => npc.sprite === 'raccoon');
    this.exclaim(grandma.sprite);
    this.jump(grandma.sprite, 2, () => this.dialogue.open([
      'GRANDMA: Ai, que lindo! The mask, the whiskers... it is GUAXINIM exactly!',
      "GRANDMA: A promise is a promise. I have kept the key to the convent's garden for forty years...",
      'GRANDMA: Come with me. I will show you.',
    ], () => this.grandmaOpensTheGate(grandma, raccoon)));
    if (raccoon) this.time.delayedCall(260, () => this.jump(raccoon.sprite, 1));
  }

  /**
   * Down the lane to the gate, GUAXINIM trotting along behind her (he steps aside first, being
   * in her way); the gate opens, she goes in, he follows, and so do you.
   */
  private grandmaOpensTheGate(grandma: NpcSprite, raccoon?: NpcSprite) {
    const gate = { x: 46, y: 21 };
    const walk = gate.x - 1 - grandma.npc.x;
    if (raccoon) {
      this.walkNpc(raccoon, 'down', 1);
      this.time.delayedCall(STEP_MS * 3, () => this.walkNpc(raccoon, 'right', gate.x - 2 - raccoon.npc.x));
    }
    this.time.delayedCall(STEP_MS, () => this.walkNpc(grandma, 'right', walk, () => this.time.delayedCall(STEP_MS, () => {
      play('door');
      flags.add('garden-open');
      this.add.image(gate.x * TILE, gate.y * TILE, 'lisbon', 'east-gate-open').setOrigin(0).setDepth(0.5);
      this.dialogue.open(['GRANDMA: There! Come, follow me.'], () => {
        const vanish = (who: NpcSprite, delay: number) =>
          this.tweens.add({ targets: who.sprite, alpha: 0, delay, duration: STEP_MS });
        this.walkNpc(grandma, 'right', 1);
        vanish(grandma, STEP_MS / 2);
        if (raccoon) {
          this.time.delayedCall(STEP_MS, () => this.walkNpc(raccoon, 'right', 2));
          vanish(raccoon, STEP_MS * 2.5);
        }
        this.time.delayedCall(STEP_MS * 4, () => this.goTo({
          mapId: 'garden', x: 1, y: 13, facing: 'right',
          say: [
            "GRANDMA: Here it is: the convent's garden. Hardly anyone has seen it in years.",
            'GRANDMA: The nuns planted that jacaranda. In June the whole garden turns purple.',
            'GRANDMA: Come whenever you like. The gate is open for you now.',
          ],
        }));
      });
    })));
  }

  /** Someone walks a few tiles, step by step, as the player does. */
  private walkNpc(who: NpcSprite, facing: Facing, steps: number, done?: () => void) {
    if (steps <= 0) {
      this.pose(who.sprite, facing, 0);
      done?.();
      return;
    }
    const [dx, dy] = DELTA[facing];
    who.npc.x += dx;
    who.npc.y += dy;
    this.pose(who.sprite, facing, steps % 2 ? 1 : 2);
    who.sprite.setDepth(who.npc.y);
    this.tweens.add({
      targets: who.sprite, x: who.sprite.x + dx * TILE, y: who.sprite.y + dy * TILE, duration: STEP_MS,
      onUpdate: (tween) => tween.progress >= 0.5 && this.pose(who.sprite, facing, 0),
      onComplete: () => this.walkNpc(who, facing, steps - 1, done),
    });
  }

  /** A little hop on the spot, `times` times: delight, in Emerald. */
  private jump(sprite: Phaser.GameObjects.Sprite, times: number, done?: () => void) {
    this.tweens.add({
      targets: sprite, y: sprite.y - 6, duration: 110, ease: 'Quad.easeOut', yoyo: true, repeat: times - 1,
      onRepeat: () => play('blip'), onStart: () => play('blip'), onComplete: () => done?.(),
    });
  }

  /** The "!" that pops up over someone's head. */
  private exclaim(sprite: Phaser.GameObjects.Sprite) {
    const bubble = this.add.graphics();
    bubble.fillStyle(0x383850).fillRoundedRect(-6, -14, 12, 14, 3);
    bubble.fillStyle(0xf8f8f8).fillRoundedRect(-5, -13, 10, 12, 2);
    bubble.fillStyle(0xd84040).fillRect(-1, -11, 2, 5).fillRect(-1, -4, 2, 2);
    bubble.fillStyle(0xf8f8f8).fillTriangle(-2, -1, 2, -1, 0, 2);
    bubble.setPosition(sprite.x, sprite.y - sprite.height - 2).setDepth(999).setScale(0);
    this.tweens.add({ targets: bubble, scale: 1, duration: 120, ease: 'Back.easeOut' });
    this.time.delayedCall(1100, () => bubble.destroy());
  }

  /** ZÉ offers you his seat at the card table. */
  private offerSueca(lines: string[]) {
    this.dialogue.ask(lines, ['Sure!', 'How to play?', 'No thanks'], (choice) => {
      if (choice === 0) {
        this.dialogue.open(['ZÉ: Obrigado! TÓNI, across the table, is your partner. Don\'t let him down.'], () => this.playSueca());
      } else if (choice === 1) {
        this.dialogue.open(RULES.map((rule) => `ZÉ: ${rule}`), () => this.offerSueca(['ZÉ: So, will you sit in for me?']));
      } else {
        this.dialogue.open(['ZÉ: Ai, my poor back...']);
      }
    });
  }

  /** START → BAG: fade out to the bag; this scene sleeps until BagScene wakes it. */
  private openBag() {
    this.leaving = true;
    const camera = this.cameras.main;
    camera.fadeOut(150, 0, 0, 0);
    camera.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      this.events.once(Phaser.Scenes.Events.WAKE, () => {
        this.leaving = false;
        camera.fadeIn(150, 0, 0, 0);
      });
      this.scene.launch('bag');
      this.scene.sleep();
    });
  }

  /** Fade out and sit down at the table. This scene sleeps until SuecaScene wakes it. */
  private playSueca() {
    this.leaving = true;
    const camera = this.cameras.main;
    camera.fadeOut(200, 0, 0, 0);
    camera.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      this.events.once(Phaser.Scenes.Events.WAKE, () => {
        this.leaving = false;
        camera.fadeIn(200, 0, 0, 0);
      });
      this.scene.launch('sueca');
      this.scene.sleep();
    });
  }

  private goTo(spawn: Spawn) {
    this.leaving = true;
    play('door');
    this.cameras.main.fadeOut(200, 0, 0, 0);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => this.scene.restart(spawn));
  }

  private placeOnTile(sprite: Phaser.GameObjects.Sprite, x: number, y: number) {
    // Sprites are anchored at their feet, on the bottom-centre of the tile.
    sprite.setPosition(x * TILE + TILE / 2, (y + 1) * TILE).setDepth(y);
  }

  private pose(sprite: Phaser.GameObjects.Sprite, facing: Facing, pose: number, running = false) {
    const sheetRow = facing === 'left' || facing === 'right' ? 'side' : facing;
    const frame = `${sheetRow}-${pose}`;
    if (sprite === this.player) sprite.setTexture(running ? 'player-run' : 'player', frame);
    else sprite.setFrame(frame);
    sprite.setFlipX(facing === 'right');
  }

  private chosenDirection(pressed: Set<Button>): Facing | null {
    // Keep going the way we're facing while that button is held.
    const order: Facing[] = [this.facing, 'up', 'down', 'left', 'right'];
    return order.find((direction) => isHeld(direction) || pressed.has(direction)) ?? null;
  }

  /** The little sign that drops in from the top-left when you arrive somewhere. */
  private showMapName(name: string) {
    const width = name.length * 6 + 16;
    const frame = this.add.graphics();
    frame.fillStyle(0x383850).fillRect(0, 0, width, 20);
    frame.fillStyle(0xf8f0d8).fillRect(2, 2, width - 4, 16);
    const label = this.add.text(8, 3, name, TEXT_STYLE);
    const sign = this.add.container(4, -24, [frame, label]).setScrollFactor(0).setDepth(900);
    this.tweens.chain({
      targets: sign,
      tweens: [
        { y: 4, duration: 250, ease: 'Quad.easeOut' },
        { y: -24, duration: 250, ease: 'Quad.easeIn', delay: 1600 },
      ],
      onComplete: () => sign.destroy(),
    });
  }
}
