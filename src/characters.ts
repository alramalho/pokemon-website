/**
 * Character sprites. Every character texture has nine frames named like
 * 'down-0' or 'side-2': three directions (down, up, side = facing left) × three
 * poses (0 = standing, 1 and 2 = each foot forward). Facing right reuses the
 * side frames mirrored.
 */
import Phaser from 'phaser';

// Alex: Brendan's frames with Alex's hair and clothes, drawn by art/player_alex.py and fine to
// touch up by hand (same layout as Emerald's player.png, which is kept alongside).
export const PLAYER_SHEET = 'assets/player-alex.png';
// Running (B held): the same layout, drawn from Brendan's running frames with Alex's head and clothes.
export const PLAYER_RUN_SHEET = 'assets/player-alex-run.png';
export const NPC_SHEET = 'assets/npcs-lisbon.png'; // Emerald's npcs.png is kept alongside
const DIRECTIONS = ['down', 'up', 'side'] as const;

/**
 * The player's walk cycle: one column per direction, one row per pose, each frame 15×21 and
 * boxed by a 1px cyan line (so the grid shows when editing the PNG). Frames are cut out from
 * just inside their lines.
 */
export function slicePlayer(scene: Phaser.Scene) {
  for (const key of ['player', 'player-run']) {
    const texture = scene.textures.get(key);
    DIRECTIONS.forEach((direction, column) => {
      for (let pose = 0; pose < 3; pose++) {
        texture.add(`${direction}-${pose}`, 0, 1 + column * 16, 1 + pose * 22, 15, 21);
      }
    });
  }
}

/**
 * The townspeople, in the order of their blocks in npcs-lisbon.png (drawn by art/npcs_lisbon.py
 * from Emerald's npcs.png, and fine to touch up by hand). Each block is three columns (down,
 * side facing left, up) by three rows (standing, then the two steps) of 16×24 frames, each boxed
 * by a 1px cyan line. Use the name as an NPC's `sprite` in maps.ts.
 */
const NPCS = ['mom', 'grandma', 'old-beard', 'old-cap', 'old-bald', 'old-grey', 'kid-alex'];

/**
 * Animals drawn for this game (by the scripts in art/), one sheet each: 32×32 frames, a row
 * per direction (down, side, up) and a column per pose (standing, then the two steps).
 * Use the name as an NPC's `sprite` in maps.ts, like the people.
 */
export const ANIMALS: Record<string, string> = {
  raccoon: 'assets/raccoon.png', // the grandma's, drawn from Alex's watercolour (art/raccoon.py)
};

export function sliceAnimals(scene: Phaser.Scene) {
  const rowFor = { down: 0, side: 1, up: 2 };
  for (const name of Object.keys(ANIMALS)) {
    const texture = scene.textures.get(name);
    for (const direction of DIRECTIONS) {
      for (let pose = 0; pose < 3; pose++) {
        texture.add(`${direction}-${pose}`, 0, pose * 32, rowFor[direction] * 32, 32, 32);
      }
    }
  }
}

export function sliceNpcs(scene: Phaser.Scene) {
  const image = scene.textures.get('npcs').getSourceImage() as HTMLImageElement;
  const columnFor = { down: 0, side: 1, up: 2 };
  NPCS.forEach((name, block) => {
    // Each NPC gets its own texture (sharing the one image) so frame names match the player's.
    const texture = scene.textures.addImage(name, image)!;
    for (const direction of DIRECTIONS) {
      for (let pose = 0; pose < 3; pose++) {
        const x = 1 + (block * 3 + columnFor[direction]) * 17;
        texture.add(`${direction}-${pose}`, 0, x, 1 + pose * 25, 16, 24);
      }
    }
  });
}
