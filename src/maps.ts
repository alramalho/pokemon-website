/**
 * Every map is a grid of 16×16 tiles written as text: one character per tile.
 * What each character looks like, and whether it blocks the player, is defined
 * per tileset in tiles.ts. Everything that *happens* on a map is listed next to
 * its rows:
 *
 *   warps  – step on this tile and you are moved to another map. A warp also
 *            makes its tile walkable, which is how doors and stairs work.
 *   talk   – press Z while facing this tile to read some text
 *   npcs   – characters standing on the map (they block and can be talked to);
 *            one with a `game` asks if you want to play it after their lines
 *   props  – trees, lamps, benches…: sprites you can walk behind (see props.ts)
 *   look   – text for every tile of one kind, or every prop of one kind
 *   tram   – the row with the tram rails, if a tram runs here
 *   changes – tiles that change once something has happened in the story
 *
 * A warp, talk, NPC or prop with a `flag` is only there once that's happened (story.ts), and one
 * with `unless` only until then.
 *
 * Coordinates are in tiles, counted from the top-left corner (0, 0).
 */
import type { Painting } from './paintings';
import type { Project } from './projects';
import type { PropName } from './props';
import type { Flag } from './story';
import type { TilesetName } from './tiles';

export type Facing = 'up' | 'down' | 'left' | 'right';
export type MapId = 'bedroom' | 'living' | 'largo' | 'studio' | 'garden' | 'work' | 'work-2f';

interface When { flag?: Flag; unless?: Flag }
export interface Warp extends When { x: number; y: number; to: MapId; toX: number; toY: number; facing: Facing }
export interface Talk extends When {
  x: number; y: number; lines: string[];
  project?: Project; // asks to open it after the lines…
  lift?: { piece: string; x: number; y: number }; // …lifting this piece of the Lisbon sheet, drawn at tile (x, y), off the map
}
/** `game`: offers a game after their lines. `quest`: has something to ask of you (WorldScene). */
export interface Npc extends When { x: number; y: number; facing: Facing; sprite: string; lines: string[]; game?: 'sueca'; quest?: 'raccoon' }
/**
 * A prop, placed by its top-left tile. `lines` overrides the map's `look` text for it; `flip` mirrors it.
 * `painting`: one of Alex's paintings (paintings.ts) is part of this prop, to lift out and look at in 3D.
 */
export interface Prop extends When {
  x: number; y: number; sprite: PropName; lines?: string[]; flip?: boolean; painting?: Painting;
  project?: Project | Project[]; // a desk whose screen opens the project (or one of them) itself
}
/** Once `flag` is set, these rows of tiles are written over the map from (x, y). */
export interface Change { flag: Flag; x: number; y: number; rows: string[] }

export interface GameMap {
  name: string;
  tileset: TilesetName;
  ground: string; // the tile under everything, shown around objects with see-through edges
  rows: string[];
  warps: Warp[];
  talk: Talk[];
  npcs: Npc[];
  props?: Prop[];
  look: Record<string, string[]>;
  tram?: { row: number };
  changes?: Change[];
}

// Indoors:  # wall  w wall base  _ floor  o rug  W window  k clock  U/D stairs up/down
//           c PC  b bed  K kitchen  d table  M doormat
//           on the studio's floor: 1 paint  2 yellow drips  3 dropped paper  5 footprints
//                                      6 a dropped brush  7 tubes of paint  x drop cloth
// Town:     = calçada  # asphalt  y garden wall  % hedge  r/R/h rooftops  n sign
//           Mosteiro: V convent wing  X colonnade  Z church  Q cloister  M/L east wing roof/end
//                     N colonnade round the corner  w convent wall  E gate  g convent lawn
//           p flower bed
//           buildings with doors: H home  W work  A arts  K Câmara (Amigos do Chapim)  F café
//           without: a b c o d l t u s v (see tiles.ts)

export const MAPS: Record<MapId, GameMap> = {
  bedroom: {
    name: "ALEX'S ROOM",
    tileset: 'interior',
    ground: '_',
    rows: [
      '#c#W###kDDD',
      'wcwWwwwkDDD',
      '_c_________',
      '________bbb',
      '__ooo___bbb',
      '__ooo______',
      '__ooo______',
      '___________',
    ],
    warps: [{ x: 9, y: 1, to: 'living', toX: 1, toY: 2, facing: 'down' }],
    talk: [{ x: 1, y: 1, lines: ['The PC is on.', 'A place for ideas and experiments.'] }],
    npcs: [],
    look: {
      b: ['A familiar bed. There is always time for one more idea.'],
      k: ["It's a clock. It says it's a good time to go outside."],
      W: ['The sun is shining over the lake.'],
    },
  },

  living: {
    name: 'LIVING ROOM',
    tileset: 'interior',
    ground: '_',
    rows: [
      'UUU#W#k#####',
      'UUUwWwkKKKKK',
      '_ddddddKKKKK',
      '_dddddd_____',
      '_dddddd_____',
      '_dddddd_____',
      '_dddddd_____',
      '_dddddd_____',
      '______MM____',
    ],
    warps: [
      { x: 1, y: 1, to: 'bedroom', toX: 9, toY: 2, facing: 'down' },
      { x: 6, y: 8, to: 'largo', toX: 18, toY: 35, facing: 'down' },
      { x: 7, y: 8, to: 'largo', toX: 18, toY: 35, facing: 'down' },
    ],
    talk: [],
    npcs: [
      {
        x: 9, y: 5, facing: 'left', sprite: 'mom',
        lines: ["MOM: Oh, you're up! It's a lovely day.", 'MOM: Are you going back to that black building again?'],
      },
    ],
    look: {
      K: ['The fridge is full of snacks.'],
      d: ['A table with space for another conversation.'],
      W: ['The sun is shining over the lake.'],
      k: ["It's a clock. It says it's a good time to go outside."],
    },
  },

  // Largo D. Dinis, after Alex's sketch. The Mosteiro closes the top right in a U: its church
  // rounding out into the square, the convent wing behind with its colonnade turning the
  // corner, the east wing coming forward. The statue of the Rainha Santa Isabel stands at
  // the mouth of the U, and under the east wing a lane runs to the closed gate of the
  // convent's garden. The café sits by the
  // church. The walled garden with the gazebo, the plane trees and the sueca table is on the
  // left of the square, with a narrow lane of parked cars beyond its wall; the square is open
  // in front of the Mosteiro, and opens onto the street by home and, next door, the black WORK.
  // Arts and the Câmara face the Memorial in their little plaza, bottom left; home and work open onto the street,
  // which carries on past both edges of the map.
  largo: {
    name: 'LARGO D. DINIS',
    tileset: 'town',
    ground: '=',
    rows: [
      'RRRRRrrrrrRRRRRrrrrhrrRRRRRrrrrrRRRRRrrrrrRRRRRrrrr',
      'rrrhrrrrrrrrrrrrrrrrrrhrrrrrrrrrrrrrrrrhrrrrrhrrrrr',
      'rrrrrRRRRRrrrrrRRRRRRRrrrhrRRRrrrrrrrQQQQQQQQQrRRRR',
      'rrrrrrrrrhrrrrrrrrrrrrrrrrrrhrrrrrrrrQQQQQQQQQrrrrr',
      'RRRRRrrrrrRRRRRrrrrrrrRRRRRrrrrrrrrrrQQQQQQQQQRrrrr',
      'rrrrrrrrrrrrrrrrrhrrrrrrrrrrrrrrrrrrrQQQQQQQQQrrrrr',
      'rhrrrRRRRRrrrrrRRRRRRRrrrrrRRRrrrrrrrQQQQQQQQQrRRRR',
      'rrrrhrrrrrrrrrrrrrrrrrrhrrrrrrrrrrrrrQQQQQQQQQhrrrr',
      'RRRRRrrhrrRRRRRrrrrrrrRRRRRrrrrrRRRRRrrrrrMMMMRrrhr',
      'rrrrrrrrrrhrrccoooFFFFFFrrrrZZZZZZZrrrrrrrMMMMw::::',
      'rrrrrRRRRRrrrccoooFFFFFFVVVVZZZZZZZVVXXXXJMMMMw::::',
      'rrrrrrrrrrrrrccoooFFFFFFVVVVZZZZZZZVVXXXXJMMMMw:::*',
      'RRRRRrrrrrRRRccoooFFFFFFVVVVZZZZZZZVVXXXXJMMMMw::::',
      'rrrrrhrrrrrrrccoooFFFFFFVVVVZZZZZZZVVXXXXJMMMMw::::',
      'rrrrroooaaall=##============ZZZZZZZ======NLLLLw::::',
      'rrrrroooaaall=##============ZZZZZZZ======NLLLLw::::',
      'RRRRRoooaaall=##=yyyyyyyy===ZZZZZZZ======NLLLLw::::',
      'hrrrroooaaall=##=y%====%yyy==============NLLLLw::*:',
      'rrrhroooaaall=##=y========y==============NLLLLw::::',
      'rrrrrsssooocc=##=y======ppy==============pppppw::::',
      'RRRRRsssooocc=##=y======ppy==============pppppw::::',
      'rrrrrsssooocc=##=y========y===================E====',
      'rrrrrsssooocc=##=y============================E====',
      'rhrrrsssooocc=##=y========y==============pppppw::::',
      'RRRRRAAAAdddd=##=y========y==============pppppw::::',
      'rrrrrAAAAdddd=##=y========y==============pppppw:::*',
      'rrrrrAAAAdddd=##=y==============aaaddddooovvllccsss',
      'KKKKKAAAAdddd=##=y========y=====aaaddddooovvllccsss',
      'KKKKKAAAAdddd=##=yyy==yyy=y=====aaaddddooovvllccsss',
      'KKKKK=========##================aaaddddooovvllccsss',
      'KKKKK=========##=HHHoooWWW======aaaddddooovvllccsss',
      'KKKKK=========##=HHHoooWWW=========================',
      'KKKKK=========##=HHHoooWWW=========================',
      'KKKKK=========##=HHHoooWWW=========================',
      '==============##=HHHoooWWW=========================',
      '###################################################',
      '###################################################',
      '===================================================',
      'aaallooosssccvvddddaaavvooollddddaaaccddddooocclldd',
      'aaallooosssccvvddddaaavvooollddddaaaccddddooocclldd',
      'aaallooosssccvvddddaaavvooollddddaaaccddddooocclldd',
      'aaallooosssccvvddddaaavvooollddddaaaccddddooocclldd',
      'aaallooosssccvvddddaaavvooollddddaaaccddddooocclldd',
    ],
    warps: [
      { x: 18, y: 34, to: 'living', toX: 6, toY: 7, facing: 'up' },
      { x: 6, y: 28, to: 'studio', toX: 7, toY: 8, facing: 'up' },
      { x: 24, y: 34, to: 'work', toX: 7, toY: 8, facing: 'up' },
      // The convent's garden, once the grandma has opened its gate.
      { x: 46, y: 21, to: 'garden', toX: 1, toY: 13, facing: 'right', flag: 'garden-open' },
      { x: 46, y: 22, to: 'garden', toX: 1, toY: 14, facing: 'right', flag: 'garden-open' },
    ],
    changes: [{ flag: 'garden-open', x: 46, y: 21, rows: ['G', 'G'] }], // the gate stands open
    talk: [
      {
        x: 2, y: 33, project: 'chapim', lift: { piece: 'camara', x: 0, y: 27 },
        lines: [
          'CÂMARA MUNICIPAL. Home of AMIGOS DO CHAPIM, an association Alex co-founded.',
          'It gives kids from underfunded neighbourhoods a way to channel their energy into creative expression.',
          'Growing up, Alex wished there had been more money to put into creative outlets. Here, the kids get that chance.',
        ],
      },
      { x: 21, y: 13, lines: ['CAFÉ', 'Closed. Back in 5 minutes.'] },
      ...[21, 22].map((y) => ({
        x: 46, y, unless: 'garden-open' as const,
        lines: ['The gate is locked.', 'Through the bars: the convent\'s garden, and a cat asleep on the path.'],
      })),
    ],
    npcs: [
      // Four old men deep in a game of sueca, under the plane trees. ZÉ's back is
      // killing him: talk to him and he'll let you take his seat (SuecaScene.ts).
      { x: 20, y: 23, facing: 'down', sprite: 'old-beard', lines: ['TÓNI: Shh! I\'m counting trumps.'] },
      { x: 21, y: 24, facing: 'left', sprite: 'old-grey', lines: ['MANEL: Sueca is serious business, rapaz.', 'MANEL: Sixty-one points, or it doesn\'t count!'] },
      {
        x: 20, y: 25, facing: 'up', sprite: 'old-cap', game: 'sueca',
        lines: ['ZÉ: Ai, my back... I\'ve been sat at this table since lunch.', 'ZÉ: You, rapaz! Do you play sueca? Take my seat for a hand?'],
      },
      { x: 19, y: 24, facing: 'right', sprite: 'old-bald', lines: ['QUIM: Sorry, we\'re four already. Sueca only takes four.', 'QUIM: Though ZÉ won\'t stop moaning about his back...'] },
      // The grandma by the convent gate, and her raccoon. Bring her the painting of him (on the
      // easel in the arts studio) and she opens the gate and takes you into the convent's garden,
      // where they are from then on (WorldScene.giveRaccoon).
      {
        x: 39, y: 21, facing: 'left', sprite: 'grandma', quest: 'raccoon', unless: 'garden-open',
        lines: [
          'Bom dia! This is GUAXINIM, my raccoon. Say olá!',
          'I have always wanted a painting of him. Nobody ever gets his mask quite right.',
          'Bring me a good painting of GUAXINIM and I will make it worth your while.',
        ],
      },
      { x: 40, y: 21, facing: 'left', sprite: 'raccoon', unless: 'garden-open', lines: ['GUAXINIM peers up at you from behind its little mask.'] },
    ],
    props: [
      // The garden: gazebo, plane trees, benches, the card table.
      { x: 19, y: 17, sprite: 'gazebo' },
      { x: 17, y: 20, sprite: 'plane' },
      { x: 21, y: 20, sprite: 'plane' },
      { x: 17, y: 24, sprite: 'plane' },
      { x: 21, y: 24, sprite: 'plane' },
      { x: 20, y: 24, sprite: 'table', lines: ['Cards everywhere. Someone is winning, someone is not.'] },
      { x: 18, y: 27, sprite: 'bench' },
      { x: 22, y: 27, sprite: 'bench' },
      { x: 18, y: 19, sprite: 'shrub' },
      { x: 23, y: 19, sprite: 'shrub' },
      // Along the garden's east side: a clipped bush in its bed, a lamp, shrubs.
      { x: 24, y: 19, sprite: 'bush' },
      { x: 25, y: 24, sprite: 'lamp' },
      { x: 24, y: 27, sprite: 'shrub' },
      // The Rainha Santa Isabel, at the mouth of the Mosteiro's U.
      {
        x: 37, y: 16, sprite: 'statue', lines: [
          'RAINHA SANTA ISABEL',
          'Queen Isabel, wife of King D. Dinis, who founded this Mosteiro in 1295.',
          'One cold January morning she slipped out with bread for the poor, hidden in the lap of her skirts.',
          'The King stopped her at the gate. "What are you carrying, my lady?"',
          '"Roses, my lord." She opened her skirts, and out fell roses. In January.',
          'They say D. Dinis often rode out this way, to visit the ladies of the valley.',
          '"Então ide vê-las, senhor!" said the Queen. Well then, go and see them.',
          'Ide vê-las... Odivelas. And that, they say, is how the town got its name.',
          'D. Dinis lies buried inside the Mosteiro to this day.',
        ],
      },
      // The lane under the east wing to the convent gate: a flower bed on either side, and a
      // lamp on the pavement at each corner where it opens onto the square.
      { x: 41, y: 19, sprite: 'bush' },
      { x: 43, y: 20, sprite: 'shrub' },
      { x: 41, y: 23, sprite: 'orange' },
      { x: 43, y: 23, sprite: 'bust' },
      { x: 44, y: 25, sprite: 'shrub' },
      { x: 40, y: 19, sprite: 'lamp' },
      { x: 40, y: 23, sprite: 'lamp' },
      // The convent's garden beyond the wall.
      { x: 47, y: 10, sprite: 'jacaranda' },
      { x: 47, y: 15, sprite: 'cedar' },
      { x: 49, y: 19, sprite: 'orange' },
      { x: 48, y: 23, sprite: 'orange' },
      // The cloister's two trees.
      { x: 39, y: 3, sprite: 'orange' },
      { x: 43, y: 3, sprite: 'orange' },
      // The café's tables outside.
      { x: 19, y: 14, sprite: 'cafe-table' },
      { x: 23, y: 14, sprite: 'cafe-table' },
      // The square.
      { x: 28, y: 17, sprite: 'lamp' },
      // A car parked along the lane, half up on the pavement.
      { x: 13, y: 21, sprite: 'car-top-punto-red' },
      // A few cars along the street, at uneven gaps; the blue one with the surfboard is by the front door.
      { x: 3, y: 34, sprite: 'car-106' },
      { x: 19, y: 33, sprite: 'car-surf' },
      { x: 29, y: 34, sprite: 'car-punto', flip: true },
      // The Memorial in the little plaza by the Câmara, and lamps along the street.
      { x: 8, y: 30, sprite: 'memorial' },
      { x: 11, y: 32, sprite: 'lamp' },
      { x: 28, y: 32, sprite: 'lamp' },
    ],
    look: {
      memorial: ['MEMORIAL DE ODIVELAS', 'Old stone arches, older than any house on the square.'],
      Z: ['The apse of the Mosteiro\'s church, and its chapels.', 'Its stones are streaked dark with centuries of rain.'],
      N: ['The colonnade turns the corner here, cool and quiet.'],
      J: ['MOSTEIRO DE ODIVELAS', 'The colonnade is cool and quiet. The doors are shut.'],
      g: ['The convent\'s garden, behind its wall.'],
      jacaranda: ['A jacaranda. In June it turns the whole garden purple.'],
      V: ['The long white wing of the old convent.'],
      X: ['MOSTEIRO DE ODIVELAS', 'The colonnade is cool and quiet. The doors are shut.'],
      M: ['The roof of the Mosteiro\'s east wing.'],
      L: ['The east wing of the Mosteiro.', 'Blue-and-white azulejos, cool to the touch even in August.'],
      w: ['The convent\'s garden wall. Trees peep over the top.'],
      p: ['A flower bed, with a kerb of old bricks.'],
      bush: ['A bush, clipped round as a ball.'],
      shrub: ['An oleander, flowering pink.'],
      cedar: ['A cedar, dark and tall. It smells of Christmas.'],
      bust: ['A bronze bust on a white pillar, keeping an eye on the gate.'],
      orange: ['An orange tree. The oranges are bitter: they\'re for looking at.'],
      lamp: ['A street lamp, the old Lisbon kind.'],
      y: ['The garden wall, painted yellow, with its wavy top.'],
      gazebo: ['The gazebo. On summer evenings there is music here.'],
      plane: ['A plane tree, its bark peeling in pale patches.'],
      bench: ['A bench in the shade. A good spot to watch the square.'],
      'car-surf': [
        "A 2001 OPEL CORSA, a surfboard strapped to its roof. Alex's first car.",
        'He used to drive it to the beach to go surfing.',
        'There is still sand on the mats.',
      ],
      'car-silver-green': ['A green car with a dent in the door. Nobody knows whose.'],
      'car-punto-cream': ['A cream-coloured car with a crocheted cushion on the back seat.'],
      'car-punto': ['A silver car. There is a newspaper on the dashboard from last week.'],
      'car-106': ['A little red Peugeot, older than you are.'],
      'car-106-yellow': ['A yellow Peugeot, polished every Sunday.'],
      'car-top-silver': ['A silver car, parked half on the pavement like everyone else.'],
      'car-top-silver-white': ['A white car, parked half on the pavement.', 'The mirror is folded in, just in case.'],
      'car-top-punto': ['A silver car. Someone has written LAVA-ME in the dust.'],
      'car-top-punto-red': ['A red car, parked half on the pavement.'],
      'cafe-table': ['A café table. Someone left half a bica.'],
      '%': ['A neatly clipped hedge.'],
    },
  },

  // The arts studio, behind the ochre door by the Câmara: an experimental room, messy on purpose.
  // Something of everything, all of it half started, and little Alex in the middle of it. The
  // stairs go down to the tattoo studio, roped off until it opens.
  studio: {
    name: 'ARTS STUDIO',
    tileset: 'interior',
    ground: '_',
    rows: [
      '##W#####W###DDD',
      'wwWwwwwwWwwwDDD',
      '_______________',
      '___2_________7_',
      '________2_1____',
      '___xxxxxx______',
      '__1xxxxxx______',
      '___xxxxxx___1__',
      '__3_____5_7___3',
      '______6MM_____3',
    ],
    warps: [
      { x: 7, y: 9, to: 'largo', toX: 6, toY: 29, facing: 'down' },
      { x: 8, y: 9, to: 'largo', toX: 6, toY: 29, facing: 'down' },
    ],
    talk: [],
    npcs: [
      {
        x: 7, y: 5, facing: 'down', sprite: 'kid-alex',
        lines: [
          "LITTLE ALEX: Oh, hi! Mind the paint. It's still wet. Everything in here is still wet.",
          'LITTLE ALEX: Painting, guitar, robots, photography, skateboarding...',
          'LITTLE ALEX: I want to try everything there is to try!',
          "LITTLE ALEX: Why pick just one? Downstairs there's a whole floor I haven't even started yet!",
        ],
      },
    ],
    props: [
      // On the walls, under the bunting.
      { x: 0, y: 0, sprite: 'bunting' },
      { x: 3, y: 0, sprite: 'bunting' },
      { x: 6, y: 0, sprite: 'bunting' },
      { x: 9, y: 0, sprite: 'bunting' },
      { x: 0, y: 0, sprite: 'corkboard' },
      { x: 3, y: 0, sprite: 'studio-shelf' },
      { x: 6, y: 0, sprite: 'lantern-frame', painting: 'lantern' },
      { x: 12, y: 0, sprite: 'stairs-closed' },
      // Leaning on the walls.
      { x: 5, y: 1, sprite: 'canvases' },
      { x: 9, y: 1, sprite: 'guitar' },
      { x: 10, y: 1, sprite: 'ladder' },
      { x: 11, y: 1, sprite: 'monstera' },
      { x: 1, y: 2, sprite: 'paint-tins' },
      { x: 8, y: 2, sprite: 'book-pile' },
      // Out on the floor.
      { x: 1, y: 3, sprite: 'paint-table' },
      { x: 4, y: 4, sprite: 'stool' },
      { x: 5, y: 3, sprite: 'easel', painting: 'raccoon' },
      { x: 12, y: 4, sprite: 'boxes' },
      { x: 9, y: 5, sprite: 'camera' },
      { x: 10, y: 6, sprite: 'tinker-desk' },
      { x: 13, y: 7, sprite: 'paint-tins' },
      { x: 11, y: 8, sprite: 'book-pile' },
      { x: 4, y: 8, sprite: 'skateboard' },
      { x: 0, y: 6, sprite: 'beanbag' },
      { x: 2, y: 5, sprite: 'bucket' },
    ],
    look: {
      W: ['Good light for painting.'],
      corkboard: ['A corkboard crowded with sketches, a photo, paint swatches...', 'And a sticky note that just says TRY IT.'],
      'studio-shelf': ['Jars of brushes, books, a cactus, spray cans...', 'And a little clay head that looks a bit like you.'],
      'stairs-closed': ['The stairs down are roped off.', 'A little card hangs from the rope: a red heart, tattoo style.', 'DOWNSTAIRS: TATTOOS. Opening soon!'],
      canvases: ['Canvases leaning on the wall. The one in front is all blue, with a yellow sun.', 'The one behind is turned round. Not finished yet.'],
      guitar: ['A classical guitar. Nylon strings, three chords and a lot of enthusiasm.'],
      monstera: ['A monstera. It has been growing toward the window for years.'],
      'paint-table': ['Paint everywhere: tubes, a palette, a jar of murky water, an open tin of red.', 'Nothing has been put away. Everything is still going.'],
      stool: ['A stool with paint on the seat. Sit at your own risk.'],
      boxes: ['Boxes of everything: yarn, rolls of paper, half a kite.', 'One is labelled MISC. They all are.'],
      camera: ['A camera on a tripod, pointed at the easel. Making-of footage, maybe.'],
      'tinker-desk': ['A laptop, a circuit board and a little robot with no arms yet.', 'The robot looks hopeful.'],
      skateboard: ['A skateboard. Somebody tried a kickflip in here.'],
      ladder: ['A stepladder, splashed with every colour in the room.'],
      'paint-tins': ['Tins of paint. Red, yellow, blue: you can make anything from these.'],
      beanbag: ['A beanbag, slumped into the shape of whoever sat in it last.', 'There is a sketchbook on it, full of half-drawn hands.'],
      bucket: ['A bucket of brushes and rollers. Some of them are still wet.'],
      'book-pile': ['A pile of books: How to Draw, Pottery for Beginners, Learn Guitar in 30 Days...', 'The one on top is open at page 2.'],
    },
  },

  // The convent's garden, behind the Mosteiro, through the gate at the end of the lane. It lines
  // up with the largo, row for row (its row 13 is the largo's 21, where the gate is), and its
  // first four columns are what the largo shows over the wall: the jacaranda, the cedar, two
  // orange trees, the path in from the gate. Lawns either side of two paths that cross at a
  // fountain, and the cat.
  garden: {
    name: "CONVENT'S GARDEN",
    tileset: 'town',
    ground: '=',
    rows: [
      'rrrrrrrrrrrrrrrrrr',
      'w:::::::==:::::::w',
      'w:::::::==:::::::w',
      'w:::*:::==:::::::w',
      'w:::::::==:::::::w',
      'w:::::::==:::::::w',
      'w:::::::==:::*:::w',
      'w:::::::==:::::::w',
      'w:::::::==:::::::w',
      'w::*::::==:::::*:w',
      'w:::::::==:::::::w',
      'w:::::::==:::::::w',
      'w::::::====::::::w',
      'G================w',
      'G================w',
      'w::::::====::::::w',
      'w:::::::==:pp::::w',
      'w:::*:::==:pp::::w',
      'wwwwwwwwwwwwwwwwww',
    ],
    warps: [
      { x: 0, y: 13, to: 'largo', toX: 45, toY: 21, facing: 'left' },
      { x: 0, y: 14, to: 'largo', toX: 45, toY: 22, facing: 'left' },
    ],
    talk: [],
    npcs: [
      {
        x: 3, y: 13, facing: 'left', sprite: 'grandma',
        lines: [
          'GRANDMA: The painting is going right above my bed. GUAXINIM can look at himself all day.',
          'GRANDMA: Come whenever you like. The gate is open for you now.',
        ],
      },
      { x: 4, y: 14, facing: 'left', sprite: 'raccoon', lines: ['GUAXINIM is sniffing at the cat. The cat does not wake up.'] },
    ],
    props: [
      // Beyond the wall, seen from the largo too: the jacaranda, the cedar, two orange trees.
      { x: 1, y: 2, sprite: 'jacaranda' },
      { x: 1, y: 7, sprite: 'cedar' },
      { x: 3, y: 11, sprite: 'orange' },
      { x: 2, y: 15, sprite: 'orange' },
      // Further in.
      { x: 12, y: 2, sprite: 'orange' },
      { x: 15, y: 3, sprite: 'orange' },
      { x: 11, y: 11, sprite: 'bench' },
      { x: 6, y: 11, sprite: 'lamp' },
      { x: 8, y: 13, sprite: 'fountain' },
      { x: 14, y: 15, sprite: 'cedar' },
      { x: 5, y: 16, sprite: 'bush' },
      { x: 9, y: 17, sprite: 'cat' },
    ],
    look: {
      w: ["The convent's garden wall."],
      p: ['A flower bed. Someone still weeds it.'],
      jacaranda: ['The jacaranda the nuns planted. In June the whole garden turns purple.'],
      orange: ['An orange tree. These ones are sweet: nobody outside the wall knows.'],
      fountain: ['A stone fountain, still running. The water is very cold.'],
      bench: ['A bench under the trees. Very quiet in here.'],
      cedar: ['A cedar, dark and tall. It smells of Christmas.'],
      bush: ['A bush, clipped round as a ball.'],
      lamp: ['A garden lamp, the old Lisbon kind.'],
      cat: ['The cat is asleep on the warm stones. It does not care that you are here.'],
    },
  },

  // The WORK building: an office, a desk for each job Alex has had, the newest by the windows.
  // Each desk's monitor shows its company; look at one for the job. Stairs up to his projects.
  work: {
    name: 'WORK',
    tileset: 'interior',
    ground: 'L',
    rows: [
      '#WUUU#####k##W#',
      'wWUUUwwwwwkwwWw',
      'LLLLLLLLLLLLLLL',
      'LLLLLLLLLLLLLLL',
      'LLLLLLLLLLLLLLL',
      'LLLLLLLLLLLLLLL',
      'LLLLLLLLLLLLLLL',
      'LLLLLLLLLLLLLLL',
      'LLLLLLLLLLLLLLL',
      'PLLLLLLMMLLLLLP',
    ],
    warps: [
      { x: 7, y: 9, to: 'largo', toX: 24, toY: 35, facing: 'down' },
      { x: 8, y: 9, to: 'largo', toX: 24, toY: 35, facing: 'down' },
      { x: 3, y: 1, to: 'work-2f', toX: 3, toY: 2, facing: 'down' }, // the stairs' middle step: the way through
    ],
    talk: [],
    npcs: [],
    props: [
      { x: 5, y: 0, sprite: 'whiteboard' },
      { x: 0, y: 2, sprite: 'monstera' },
      { x: 14, y: 2, sprite: 'water-cooler' },
      {
        x: 1, y: 3, sprite: 'desk-armin', project: 'armin',
        lines: [
          'AI LEAD at ARMIN (chatarmin.com).',
          'May 2025 to May 2026. Remote.',
          'Building the top customer-experience AI.',
        ],
      },
      {
        x: 11, y: 3, sprite: 'desk-gnosis', project: 'gnosis',
        lines: ['SENIOR SOFTWARE ENGINEER at GNOSIS PAY.', 'June 2024 to October 2025. Freelance.'],
      },
      {
        x: 1, y: 6, sprite: 'desk-hippo', project: 'hippo',
        lines: [
          'CTO at the HIPPO AI FOUNDATION.',
          'January 2023 to January 2024. Berlin.',
          'Grew its community from nothing to 2,000+ members, 600+ of them researchers.',
          'Redesigned hippoai.org, and built askpaper.ai, a research RAG system: 0 to 10k users in under 9 months.',
        ],
      },
      {
        x: 11, y: 6, sprite: 'desk-volkswagen',
        lines: [
          'SOFTWARE ENGINEER at VOLKSWAGEN.',
          'January 2020 to December 2022. Berlin.',
          'Data and full-stack engineering on 4+ internal products, and one big data product across 12 brands.',
        ],
      },
      { x: 2, y: 5, sprite: 'office-chair' },
      { x: 12, y: 5, sprite: 'office-chair' },
      { x: 2, y: 8, sprite: 'office-chair' },
      { x: 12, y: 8, sprite: 'office-chair' },
    ],
    look: {
      W: ['Lisbon light on the screens.'],
      k: ["It's a clock. It says it's time to ship."],
      whiteboard: ['Boxes, arrows, and two sticky notes.', 'One says SHIP IT. The other says SHIP IT AGAIN.'],
      monstera: ['A monstera. Somebody waters it every Friday.'],
      'water-cooler': ['The water cooler. All the best ideas start here.'],
      'office-chair': ['An office chair. It still spins.'],
      P: ['A potted plant. Somebody remembers to water it.'],
    },
  },

  // WORK 2F: a desk for each project of Alex's own, the chart of one of them, and in the corner
  // boxes of all the projects he dropped.
  // Upstairs, the projects: a startup's lab, like a POKéMON professor's but with a ping pong
  // table and couches, and a desk per project.
  'work-2f': {
    name: 'WORK 2F - PROJECTS',
    tileset: 'interior',
    ground: 'L',
    rows: [
      '##DDD#W#W####k#W#W##',
      'wwDDDwWwWwwwwkwWwWww',
      'LLLLLLLLLLLLSSLRRLPL',
      'LLLLLLLLLLLLSSLRRLLL',
      'LLLLLLLLLLLLLLLLLLLL',
      'LLLLLLLLLLLLLLLLLLLL',
      'LLLLLLLLLLLLLLLLLLLL',
      'LLLLLLLLLLLLLLLLLLLL',
      'oooooooLLLLLLLLLLLLL',
      'oooooooLLLLLLLLLLLLL',
      'oooooooLLLLLLLLLSSSS',
      'oooooooLPLLLLPLLSSSS',
    ],
    warps: [{ x: 3, y: 1, to: 'work', toX: 3, toY: 2, facing: 'down' }], // the stairs' middle step
    talk: [],
    npcs: [],
    props: [
      { x: 9, y: 0, sprite: 'chart' },
      { x: 0, y: 2, sprite: 'monstera' },
      // A desk per project, and a whiteboard on wheels for planning the next one.
      {
        x: 2, y: 4, sprite: 'desk-jarvis', project: 'jarvis',
        lines: [
          'HEYJARVIS.CO (2023).',
          'An agent-based personal assistant, built when the best model around was GPT-3.5.',
          'It grew from nothing to hundreds of dollars a month...',
          "...before Alex shut it down. The tech wasn't ready yet.",
        ],
      },
      {
        x: 7, y: 4, sprite: 'desk-berlin', project: 'berlin',
        lines: [
          'BERLIN BUILDING IDENTIFIER (2022).',
          "Alex's first AI project that really worked: show it a photo of a building in Berlin, and it tells you which one it is.",
          'He took the photos himself, cycling all over Berlin in every kind of light, then stretched them by warping and bending them.',
        ],
      },
      { x: 3, y: 6, sprite: 'office-chair' },
      { x: 8, y: 6, sprite: 'office-chair' },
      { x: 14, y: 4, sprite: 'rolling-whiteboard' },
      // The lounge, on a rug: armchairs facing each other across a table. And the ping pong table.
      { x: 1, y: 8, sprite: 'armchair-right' },
      { x: 1, y: 10, sprite: 'armchair-right' },
      { x: 3, y: 9, sprite: 'lounge-table' },
      { x: 5, y: 8, sprite: 'armchair-left' },
      { x: 5, y: 10, sprite: 'armchair-left' },
      { x: 9, y: 8, sprite: 'ping-pong' },
    ],
    look: {
      W: ['Rooftops, all the way to the river.'],
      k: ["It's a clock. It's later than you think."],
      chart: ['A chart. It climbs, flattens out, and stops at a red cross.', 'A sticky note on it says: TOO EARLY.'],
      monstera: ['A monstera. It has seen a few launches.'],
      'office-chair': ['An office chair. It still spins.'],
      S: ['Shelves of papers and notebooks. Some of them have even been read.'],
      R: ['A big machine with a red dome. It hums.', 'Nobody remembers what it was for.'],
      P: ['A potted plant. Somebody remembers to water it.'],
      'ping-pong': ['A ping pong table. The score on the net says 20-19.', 'Nobody has dared to play the last point.'],
      'rolling-whiteboard': ['A whiteboard on wheels: a plan, a timeline, and a line going up.', 'Somebody wrote SHIP IT in the corner, then rubbed it out.'],
      'armchair-right': ['A comfy armchair. The best ideas happen here, apparently.'],
      'armchair-left': ['A comfy armchair. It has the shape of whoever sat in it last.'],
      'lounge-table': ['A little table with a plant, and a cold coffee.'],
      o: ['A rug, to make it feel less like an office.'],
    },
  },
};
