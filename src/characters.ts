/**
 * Character sprites. Every character texture has nine frames named like
 * 'down-0' or 'side-2': three directions (down, up, side = facing left) × three
 * poses (0 = standing, 1 and 2 = each foot forward). Facing right reuses the
 * side frames mirrored.
 */
import Phaser from 'phaser';

export const PLAYER_SHEET = 'assets/emerald/player.png';
export const NPC_SHEET = 'assets/emerald/npcs.png';
const DIRECTIONS = ['down', 'up', 'side'] as const;

/**
 * Brendan's walk cycle sits in the top-left corner of player.png: one column
 * per direction (15px apart), one row per pose (22px apart), each 15×21.
 */
export function slicePlayer(scene: Phaser.Scene) {
  const texture = scene.textures.get('player');
  DIRECTIONS.forEach((direction, column) => {
    for (let pose = 0; pose < 3; pose++) {
      texture.add(`${direction}-${pose}`, 0, column * 15, pose * 22, 15, 21);
    }
  });
}

/**
 * npcs.png is a grid of 16×24 frames. Most characters take a 4×4 block of
 * them: rows face down, left, right, up; columns are stand, step, stand, step.
 * Some (`still`) have just one column, the same frame for every pose.
 * To add someone, name the [column, row] of their top-left frame here and use
 * that name as an NPC's `sprite` in maps.ts.
 */
const NPCS: Record<string, { at: [column: number, row: number]; still?: boolean }> = {
  mom: { at: [4, 0] },
  grandma: { at: [8, 4] },
  'old-beard': { at: [1, 0], still: true },
  'old-cap': { at: [2, 0], still: true },
  'old-bald': { at: [24, 0] },
  'old-grey': { at: [4, 8] },
};

export function sliceNpcs(scene: Phaser.Scene) {
  const image = scene.textures.get('npcs').getSourceImage() as HTMLImageElement;
  const rowFor = { down: 0, side: 1, up: 3 };
  const columnFor = [0, 1, 3]; // standing, left foot, right foot
  for (const [name, { at: [left, top], still }] of Object.entries(NPCS)) {
    // Each NPC gets its own texture (sharing the one image) so frame names match the player's.
    const texture = scene.textures.addImage(name, image)!;
    for (const direction of DIRECTIONS) {
      columnFor.forEach((column, pose) => {
        const x = (left + (still ? 0 : column)) * 16;
        const y = (top + rowFor[direction]) * 24;
        texture.add(`${direction}-${pose}`, 0, x, y, 16, 24);
      });
    }
  }
}
