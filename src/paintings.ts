/**
 * Alex's paintings in the game, and the bag they go in once collected.
 *
 * Each painting stands in the room as part of a piece of the Lisbon sheet (on the easel, in a
 * frame), drawn by art/draw/studio.py; `at` and `size` say where, in pixels inside the piece, so
 * the 3D painting can lift off exactly from there (src/showcase/). Once it's in the bag the room
 * shows the `empty` piece instead. The pictures themselves: art/paintings.py.
 */
import type { PropName } from './props';

export type Painting = 'raccoon' | 'lantern';

export interface PaintingDef {
  name: string; // in the game's text: 'RACCOON'
  title: string; // under the scroll: 'Raccoon'
  caption: string;
  piece: PropName;
  empty: PropName;
  at: [x: number, y: number];
  size: [width: number, height: number];
  gone: string[]; // what you see where it was, once it's yours
  about: string; // in the BAG
}

export const PAINTINGS: Record<Painting, PaintingDef> = {
  raccoon: {
    name: 'RACCOON', title: 'Raccoon', caption: 'Watercolour by Alex · 31 October 2024', // dated by its photo
    piece: 'easel', empty: 'easel-empty', at: [6, 2], size: [20, 28],
    gone: ['A blank canvas on the easel, waiting for the next idea.'],
    about: 'Watercolour, 31 Oct 2024. That mask...',
  },
  lantern: {
    name: 'LANTERN', title: 'Lantern', caption: 'Watercolour by Alex · 25 October 2024',
    piece: 'lantern-frame', empty: 'lantern-frame-empty', at: [8, 3], size: [16, 24],
    gone: ['An empty frame. There is a pale patch where the painting was.'],
    about: 'Watercolour, 25 Oct 2024. A lantern in a tree.',
  },
};

export const paintingImage = (painting: Painting) => new URL(`assets/paintings/${painting}.jpg`, location.href).href;
export const paintingMini = (painting: Painting) => new URL(`assets/paintings/${painting}-mini.png`, location.href).href;

/** What you've collected, in the order you found it. Kept for the session. */
export const bag: Painting[] = [];

/**
 * Views out of the game's windows, looked at the same way, plainly (no scroll): the window's
 * panes (`at`, `size` inside its piece) open out into the view. The pictures: art/views.py.
 */
export type View = 'largo';

export const VIEWS: Record<View, { title: string; caption: string; at: [number, number]; size: [number, number] }> = {
  largo: { title: 'Largo D. Dinis', caption: 'The view from WORK 2F', at: [3, 4], size: [42, 22] },
};

export const viewImage = (view: View) => new URL(`assets/views/${view}.jpg`, location.href).href;
export const viewMini = (view: View) => new URL(`assets/views/${view}-mini.png`, location.href).href;
