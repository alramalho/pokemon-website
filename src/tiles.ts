/**
 * The tilesets: which picture each map character uses, and whether it blocks.
 *
 * The art comes from tileset sheets of 16×16 tiles: Pokémon Emerald's interior
 * sheet, plus our own Lisbon sheet (packed from art/pieces/ by art/pack.py, which
 * also writes lisbon-sheet.json saying where each piece sits in it). Emerald tiles are
 * named by their [column, row] in the sheet; Lisbon pieces by name.
 *
 * A map character can be one of four kinds:
 *   tile    – always the same picture (grass, floor)
 *   stamp   – an object several tiles big (house, bed). Repeating the
 *             character fills the object in, e.g. 'HHH' × 5 rows is one house.
 *   stretch – a 3×3 block of corners, edges and middle (road, rug). Draw any
 *             rectangle with the character and the edges are picked for you.
 *   fence   – a wall drawn as a line of characters; straight pieces, corners and
 *             ends are picked from its neighbours (the garden's yellow wall).
 */
import LISBON from './lisbon-sheet.json';

export const TILE = 16;

/** A map picks one tileset: the set of characters it can be written with. */
export type TilesetName = 'town' | 'interior';

/** The image files tiles are taken from. */
export type SheetName = 'interior' | 'lisbon';

export const SHEET_FILES: Record<SheetName, string> = {
  // Emerald's interior sheet with the furniture standing on our parquet (art/interior_lisbon.py)
  interior: 'assets/interior-lisbon.png',
  lisbon: 'assets/lisbon/lisbon.png',
};

/** Where each sheet's tiles start in the combined numbering the tilemap uses, and its width in tiles. */
export type SheetLayout = Record<SheetName, { firstIndex: number; columns: number }>;

/** Which sheet a tileset's tiles come from. */
const TILESET_SHEET: Record<TilesetName, SheetName> = { town: 'lisbon', interior: 'interior' };

type At = [column: number, row: number];

export type LisbonPiece = keyof typeof LISBON;

/** A named piece of the Lisbon sheet: its position and size in tiles. */
export function lisbon(name: LisbonPiece) {
  const [column, row, width, height] = LISBON[name];
  return { at: [column, row] as At, size: [width, height] as [number, number] };
}

// Any tile can come from another sheet than its tileset's: give it a `sheet`.
type TileDef = { sheet?: SheetName } & (
  | { kind: 'tile'; at: At; solid?: boolean }
  // `solid` marks which parts block, one string per row: '#' blocks, '.' is free.
  | { kind: 'stamp'; at: At; size: [width: number, height: number]; solid: string[] | boolean }
  // `joins`: other characters that count as part of the same block, e.g. flowers inside a lawn.
  | { kind: 'stretch'; at: At; solid?: boolean; joins?: string }
  // Ten pieces side by side: ─ │ ┌ ┐ └ ┘, then the ends where the wall stops: ╴ ╶ ╵ ╷
  | { kind: 'fence'; at: At; solid?: boolean });

const building = (name: LisbonPiece): TileDef => ({ kind: 'stamp', ...lisbon(name), solid: true });

const TILESETS: Record<TilesetName, Record<string, TileDef>> = {
  town: {
    '=': { kind: 'tile', at: lisbon('calcada').at }, // calçada
    '#': { kind: 'stretch', at: lisbon('asphalt').at }, // asphalt road with kerbs
    ':': { kind: 'stretch', at: lisbon('grass').at, joins: '*%' }, // lawn with a kerb round it
    '*': { kind: 'tile', at: lisbon('flowers').at }, // flower bed
    '%': { kind: 'tile', at: lisbon('hedge').at, solid: true }, // clipped hedge
    y: { kind: 'fence', at: lisbon('garden-wall').at, solid: true }, // the garden's yellow wall
    r: { kind: 'tile', at: lisbon('rooftops').at, solid: true }, // roofs of buildings further back
    R: { kind: 'tile', at: lisbon('roof-ridge').at, solid: true }, // …where one roof meets the next
    h: { kind: 'tile', at: lisbon('roof-chimney').at, solid: true }, // …with a chimney
    n: { kind: 'tile', at: lisbon('sign').at, solid: true }, // sign
    // The Mosteiro, put together from parts
    V: building('convent'), // a column of the white convent wing
    X: building('colonnade'), // a column of the convent's colonnade
    // the church, its apse and chapels; the corners at the bottom are pavement
    Z: { kind: 'stamp', ...lisbon('church'), solid: ['#######', '#######', '#######', '#######', '#######', '#######', '#######', '..###..'] },
    Q: { kind: 'stretch', at: lisbon('cloister').at, solid: true }, // the cloister courtyard
    M: building('wing-roof'), // the roof of the east wing, coming forward
    L: building('wing-end'), // the east wing's end, facing the square
    J: building('colonnade-corner'), // the corner of the U, where the colonnade's roof turns
    N: building('colonnade-side'), // the colonnade coming round the corner, beside the wing's end
    w: { kind: 'fence', at: lisbon('convent-wall').at, solid: true }, // the convent's white garden wall
    E: building('east-gate'), // the closed gate into the convent's garden, at the end of the lane
    G: { kind: 'stamp', ...lisbon('east-gate-open'), solid: false }, // …and open (a warp takes you through)
    g: { kind: 'tile', at: [lisbon('grass').at[0] + 1, lisbon('grass').at[1] + 1], solid: true }, // the convent's lawn
    p: { kind: 'stretch', at: lisbon('flower-bed').at, solid: true }, // flower bed with a brick kerb
    // Buildings with doors (the doors are warps or signs in maps.ts)
    H: building('home'),
    W: building('work'),
    A: building('arts'),
    K: building('camara'), // Câmara Municipal, home of Amigos do Chapim
    F: building('cafe'),
    // Buildings without doors
    a: building('cream-orange'),
    b: building('cream-orange-tall'),
    c: building('cream-narrow'),
    o: building('ochre-white'),
    d: building('ochre-wide'),
    l: building('yellow-narrow'),
    t: building('yellow-tall'),
    u: building('white-ochre'),
    s: building('salmon'),
    v: building('red-narrow'),
  },
  interior: {
    _: { kind: 'tile', sheet: 'lisbon', at: lisbon('parquet').at }, // herringbone oak parquet, as in old Lisbon flats
    '#': { kind: 'tile', at: [14, 45], solid: true }, // wall, top half
    w: { kind: 'tile', at: [14, 46], solid: true }, // wall, bottom half
    W: { kind: 'stamp', at: [14, 35], size: [1, 2], solid: true }, // window
    k: { kind: 'stamp', at: [15, 48], size: [1, 2], solid: true }, // clock
    U: { kind: 'stamp', at: [8, 33], size: [3, 2], solid: true }, // stairs up (warp in the middle)
    D: { kind: 'stamp', at: [11, 33], size: [3, 2], solid: true }, // stairs down (warp in the middle)
    c: { kind: 'stamp', at: [9, 42], size: [1, 3], solid: ['#', '#', '.'] }, // PC and its chair
    b: { kind: 'stamp', at: [8, 49], size: [3, 2], solid: ['.#.', '.#.'] }, // bed
    K: { kind: 'stamp', at: [8, 38], size: [5, 2], solid: true }, // kitchen (stray shelf painted out of the sheet)
    d: { kind: 'stamp', sheet: 'lisbon', at: lisbon('dining').at, size: [6, 6], solid: ['......', '......', '.####.', '.####.', '......', '......'] }, // table and chairs on a square rug (art/interior_lisbon.py)
    M: { kind: 'stamp', at: [10, 32], size: [2, 1], solid: false }, // doormat
    // Professor Birch's lab, for WORK's projects floor
    L: { kind: 'tile', at: [3, 32] }, // the lab's tiled floor
    S: { kind: 'stamp', at: [4, 37], size: [2, 2], solid: true }, // a bookshelf
    R: { kind: 'stamp', at: [4, 34], size: [2, 2], solid: true }, // a machine with a red dome
    P: { kind: 'stamp', at: [6, 37], size: [1, 1], solid: true }, // a potted plant
    o: { kind: 'stretch', sheet: 'lisbon', at: lisbon('arraiolos').at }, // an Arraiolos rug
    // The studio's floor, with things on it
    '1': { kind: 'tile', sheet: 'lisbon', at: lisbon('floor-splat').at }, // splashes of paint
    '2': { kind: 'tile', sheet: 'lisbon', at: lisbon('floor-drips').at }, // drips of yellow
    '3': { kind: 'tile', sheet: 'lisbon', at: lisbon('floor-paper').at }, // a dropped sketch and a crumpled one
    '5': { kind: 'tile', sheet: 'lisbon', at: lisbon('floor-footprints').at }, // small blue footprints
    '6': { kind: 'tile', sheet: 'lisbon', at: lisbon('floor-brush').at }, // a dropped brush
    '7': { kind: 'tile', sheet: 'lisbon', at: lisbon('floor-tubes').at }, // squeezed tubes of paint
    x: { kind: 'stretch', sheet: 'lisbon', at: lisbon('drop-cloth').at, joins: '123567' }, // a paint-spattered drop cloth
  },
};

/**
 * Work out every tile of a map: which picture (as a tile number across all the
 * sheets) and whether it blocks. Stamps and stretches look at the neighbouring
 * characters to decide which of their pieces goes where.
 *
 * Two layers come back: `ground` (the map's ground tile everywhere) and
 * `objects` (everything else, -1 where there is only ground), so pieces with
 * see-through edges are drawn on top of the pavement.
 */
export function buildTiles(tileset: TilesetName, rows: string[], groundChar: string, sheets: SheetLayout) {
  const defs = TILESETS[tileset];
  const same = (x: number, y: number, char: string) => rows[y]?.[x] === char;

  const indices: number[][] = [];
  const solid: boolean[][] = [];
  rows.forEach((row, y) => {
    if (row.length !== rows[0].length) throw new Error(`row ${y} has the wrong length`);
    indices.push([]);
    solid.push([]);
    [...row].forEach((char, x) => {
      const def = defs[char];
      if (!def) throw new Error(`unknown tile "${char}" in the ${tileset} tileset`);
      let [column, sheetRow] = def.at;
      let blocks = false;

      if (def.kind === 'tile') {
        blocks = def.solid ?? false;
      } else if (def.kind === 'stamp') {
        // Count back to the start of this run of the character to find which piece this is.
        let left = x;
        while (same(left - 1, y, char)) left--;
        let top = y;
        while (same(x, top - 1, char)) top--;
        const dx = (x - left) % def.size[0];
        const dy = (y - top) % def.size[1];
        column += dx;
        sheetRow += dy;
        blocks = typeof def.solid === 'boolean' ? def.solid : def.solid[dy][dx] === '#';
      } else if (def.kind === 'fence') {
        const [l, r, u, d] = [same(x - 1, y, char), same(x + 1, y, char), same(x, y - 1, char), same(x, y + 1, char)];
        const piece = (r && d && !l && !u) ? 2 : (l && d && !r && !u) ? 3 : (r && u && !l && !d) ? 4
          : (l && u && !r && !d) ? 5
          : (u || d) && !l && !r ? (u && d ? 1 : u ? 8 : 9)
          : (l && !r) ? 6 : (r && !l) ? 7 : 0;
        column += piece;
        blocks = def.solid ?? false;
      } else {
        // Middle piece unless this is the edge of the block on that side.
        const part = (nx: number, ny: number) => {
          const other = rows[ny]?.[nx];
          return other === char || (other !== undefined && (def.joins ?? '').includes(other));
        };
        column += !part(x - 1, y) ? 0 : !part(x + 1, y) ? 2 : 1;
        sheetRow += !part(x, y - 1) ? 0 : !part(x, y + 1) ? 2 : 1;
        blocks = def.solid ?? false;
      }
      const sheet = sheets[def.sheet ?? TILESET_SHEET[tileset]];
      indices[y].push(sheet.firstIndex + sheetRow * sheet.columns + column);
      solid[y].push(blocks);
    });
  });

  const groundIndex = indices.flat()[rows.join('').indexOf(groundChar)];
  if (groundIndex === undefined) throw new Error(`the ground tile "${groundChar}" is not used on this map`);
  return {
    ground: rows.map((row) => [...row].map(() => groundIndex)),
    objects: rows.map((row, y) => [...row].map((char, x) => (char === groundChar ? -1 : indices[y][x]))),
    solid,
  };
}
