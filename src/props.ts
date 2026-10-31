/**
 * Props: things that stand in the world as sprites rather than tiles — trees,
 * lamps, benches, the memorial. Being sprites, they are drawn in front of or
 * behind characters depending on who is further down the screen, so you can
 * walk behind a tree and only its trunk blocks you.
 *
 * Each prop is a named piece of the Lisbon sheet. `feet` marks which of its
 * tiles block, one string per row ('#' blocks, '.' is free); usually just the
 * bottom. With `fade`, the prop turns see-through while you stand behind it. A `flat` one is
 * drawn under everyone, to walk over (an office chair).
 */
import { lisbon, type LisbonPiece } from './tiles';

interface PropDef { feet: string[]; fade?: boolean; flat?: boolean }

export const PROPS = {
  plane: { feet: ['...', '...', '.#.'], fade: true },
  jacaranda: { feet: ['...', '...', '.#.'], fade: true },
  gazebo: { feet: ['...', '...', '###', '###'], fade: true },
  // Cars along the street: they stand on the road, the roof reaching up over the pavement.
  'car-surf': { feet: ['....', '....', '####'] },
  'car-silver': { feet: ['....', '####'] },
  'car-silver-green': { feet: ['....', '####'] },
  'car-punto': { feet: ['....', '####'] },
  'car-punto-cream': { feet: ['....', '####'] },
  'car-punto-navy': { feet: ['....', '####'] },
  'car-106': { feet: ['....', '####'] },
  'car-106-white': { feet: ['....', '####'] },
  'car-106-yellow': { feet: ['....', '####'] },
  // Cars along the lane, half up on the pavement.
  'car-top-silver': { feet: ['##', '##', '##'] },
  'car-top-silver-white': { feet: ['##', '##', '##'] },
  'car-top-punto': { feet: ['##', '##', '##'] },
  'car-top-punto-red': { feet: ['##', '##', '##'] },
  'cafe-table': { feet: ['#'] },
  palm: { feet: ['...', '...', '...', '.#.'], fade: true },
  orange: { feet: ['.', '#'], fade: true },
  lamp: { feet: ['.', '#'] },
  bench: { feet: ['##'] },
  fountain: { feet: ['##', '##'] },
  table: { feet: ['#'] },
  memorial: { feet: ['...', '...', '###', '###'], fade: true },
  statue: { feet: ['..', '..', '##', '##'], fade: true },
  bust: { feet: ['.', '#'] },
  bush: { feet: ['..', '##'] },
  shrub: { feet: ['#'] },
  cedar: { feet: ['..', '..', '##'], fade: true },
  cat: { feet: ['#'] }, // asleep on the path in the convent's garden
  // The arts studio. Things on the wall stand in its bottom row, so they can be looked at from the floor.
  corkboard: { feet: ['..', '##'] },
  'studio-shelf': { feet: ['..', '##'] },
  'lantern-frame': { feet: ['..', '##'] },
  'lantern-frame-empty': { feet: ['..', '##'] },
  'stairs-closed': { feet: ['...', '###'] },
  bunting: { feet: ['...'] },
  ladder: { feet: ['.', '#'] },
  canvases: { feet: ['.', '#'] }, // leaning on the wall
  guitar: { feet: ['.', '#'] },
  monstera: { feet: ['.', '#'] },
  easel: { feet: ['..', '##', '##'] },
  'easel-empty': { feet: ['..', '##', '##'] },
  'paint-table': { feet: ['###', '###'] },
  stool: { feet: ['#'] },
  boxes: { feet: ['##', '##'] },
  camera: { feet: ['.', '#'] },
  'tinker-desk': { feet: ['##', '##'] },
  skateboard: { feet: ['#'] },
  'paint-tins': { feet: ['#'] },
  // The office in the WORK building: a desk per job.
  'desk-armin': { feet: ['###', '###'] },
  'desk-gnosis': { feet: ['###', '###'] },
  'desk-hippo': { feet: ['###', '###'] },
  'desk-volkswagen': { feet: ['###', '###'] },
  'office-chair': { feet: ['.'], flat: true }, // you can stand at the desk
  whiteboard: { feet: ['..', '##'] },
  'water-cooler': { feet: ['.', '#'] },
  // Upstairs: a desk per project, and the wall.
  'desk-jarvis': { feet: ['###', '###'] },
  'desk-gameboy': { feet: ['###', '###'] },
  'desk-berlin': { feet: ['###', '###'] },
  chart: { feet: ['..', '##'] },
  'dropped-projects': { feet: ['....', '.##.', '####', '####'] }, // boxes of every dropped project
  'ping-pong': { feet: ['####', '####'] },
  'rolling-whiteboard': { feet: ['..', '..', '##'], fade: true },
  'armchair-right': { feet: ['#', '#'] },
  'armchair-left': { feet: ['#', '#'] },
  'lounge-table': { feet: ['.', '#'] },
  'book-pile': { feet: ['#'] },
  beanbag: { feet: ['##', '##'] },
  bucket: { feet: ['#'] },
} satisfies Partial<Record<LisbonPiece, PropDef>>;

export type PropName = keyof typeof PROPS;

/** Where a prop placed with its top-left tile at (x, y) blocks, and how far down it reaches. */
export function propFootprint(name: PropName, x: number, y: number) {
  const def: PropDef = PROPS[name];
  const [width, height] = lisbon(name).size;
  if (def.feet.length !== height || def.feet.some((row) => row.length !== width)) {
    throw new Error(`the feet of prop "${name}" don't match its ${width}×${height} size`);
  }
  const blocked: [number, number][] = [];
  def.feet.forEach((row, dy) => [...row].forEach((c, dx) => c === '#' && blocked.push([x + dx, y + dy])));
  return { blocked, width, height, bottom: y + height - 1, fade: def.fade ?? false, flat: def.flat ?? false };
}
