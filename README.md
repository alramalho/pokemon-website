# alexramalho: the game (Phaser)

A small Emerald-style overworld: bedroom → living room → outside, with a lake
ringed by trees. Phaser + TypeScript, built with Vite.

```sh
npm install
npm run dev      # play at the printed localhost URL
npm run build    # static files in dist/, ready to host anywhere
```

Controls: arrow keys to walk, A (or Z) to talk, B (or X / Esc) to close and, held, to run, Enter
for START (the menu, with the BAG), hold Space for 4× speed.
At the sueca table: left/right to choose a card (or point with the mouse), A to play it, B to get up.

## How it fits together

| File | What it does |
| --- | --- |
| `src/maps.ts` | **The content.** Each map is text rows (one character = one 16×16 tile), which tileset it uses, and its warps (doors, stairs), things to read, and NPCs. Most changes start here. |
| `src/tiles.ts` | What each map character looks like (a tile in the Emerald sheet or a named piece of the Lisbon sheet) and whether it blocks. Also works out the pieces of multi-tile things (buildings, bed) and stretchy things (lawn, road, rug). |
| `src/props.ts` | Trees, lamps, benches, the memorial: sprites you can walk behind. Only their feet block, and trees fade while you're behind them. |
| `src/Tram.ts` | The eléctrico that runs along rails every so often and waits if you're on the tracks. Not on the current map; give a map `tram: { row }` (and the `road` rails) to bring it back. |
| `src/characters.ts` | Slices Brendan out of `player.png` and the NPCs out of `npcs.png` (add people by naming where they are in the sheet). |
| `src/WorldScene.ts` | **The rules.** Builds the current map, moves the player tile by tile, bumps into solid tiles, talks to whatever is in front, and warps between maps. |
| `src/Dialogue.ts` | The text box, in the Emerald font, that types itself out and pages through long text. `ask()` ends it with an Emerald-style menu of answers. |
| `src/sueca.ts` | The rules of sueca, the match score, and how the computer players choose their cards. No Phaser. |
| `src/SuecaScene.ts` | The card table under the plane trees. Talk to ZÉ (the old man in the cap) and he lets you take his seat: the world scene sleeps and this one runs until you get up. Also draws the cards, pixel by pixel. |
| `src/paintings.ts` | Alex's paintings: where each sits in its easel or frame, its words, and the `bag` you collect them into. |
| `src/showcase/` | Looking at a painting: it lifts out of the game into 3D (three.js), becomes a scroll, spins and unrolls; A collects it, B leaves it. `index.ts` stands alone, because inside the Game Boy on the website the Game Boy page loads it (from `showcase.js` in the build) to show it over the whole page, above the buttons; `inGame.ts` is the game's side of that. |
| `src/IntroScene.ts` | Before the game: Alex, in FireRed's mint intro room, says what the site is and how it works (and that the Konami code escapes to the plain portfolio). His sprite is `public/assets/alex-intro.png`, remodelled from Emerald's Brendan by `art/alex_trainer.py` and touched up by hand. |
| `src/story.ts` | How far the story has got (`garden-open`, once the grandma has been given her painting). Map entries can depend on it. |
| `src/StartMenu.ts`, `src/BagScene.ts` | START's menu, and the BAG, laid out like Emerald's: Alex's bag, the PAINTINGS pocket, the list. VIEW shows a painting in 3D again. |
| `src/controls.ts` | Keyboard → GBA-style buttons (`up`, `a`, `b`, …). Touch buttons can call the same `press`/`release`. |
| `src/main.ts` | Creates the 240×160 game and scales it up by whole numbers to keep pixels crisp. |

The key idea: **the player lives on a grid.** Their position is a tile
(`tx, ty`); a step checks the target tile, slides the sprite 16px over 240ms,
then checks for a warp. Changing maps simply restarts the one scene with a new
map id and starting tile.

### Art

`public/assets/emerald/` holds ripped Pokémon Emerald art: the `interior.png`
tileset (indoors), `player.png` (Brendan), `npcs.png` (other characters, stored
at 1× — the downloaded sheet was drawn at 2×) and the Emerald font.
`exterior.png` isn't loaded by the game any more; `art/draw/` borrows its
wooden sign and grass. The
tilesets are used whole: a tile is named by its `[column, row]` in the sheet,
so open the sheet with a 16px grid to find one.

`public/assets/lisbon/lisbon.png` is our own Lisbon-style art, in the same
format (16px tiles, 3/4 top-down view, top-left light, slate outlines):
townhouses, the Mosteiro, the memorial, trees, the tram and so on.

- **`art/pieces/`** is where the art lives: one PNG per piece (`church.png`,
  `lamp.png`…), at 1× on a transparent background. Draw on them in Aseprite or
  any pixel editor.
- **`python3 art/pack.py`** packs them into `lisbon.png` and writes
  `src/lisbon-sheet.json`, the list of where each piece sits, which the game
  reads. Run it after changing any piece. Don't edit `lisbon.png` itself: it's
  rewritten every time.
- **`art/draw/`** is the code that drew most pieces in the first place, one
  file per part of town (`mosteiro.py`, `garden.py`…). Run
  `python3 art/draw/run.py church` to draw a piece into `art/pieces/`; it won't
  overwrite a PNG that's already there unless you add `--force`, so drawing
  from code never throws away hand edits. `--out /some/dir` draws somewhere
  else, to compare.
- **`art/paintings/`** holds Alex's watercolours, cropped from their photos. `python3
  art/paintings.py` writes the big picture the 3D showcase loads and the little pixel version
  (`public/assets/paintings/`), both cropped to the same shape so one can turn into the other.
  The little versions in the room are drawn in `art/draw/studio.py` (the raccoon averaged down
  from the painting, the lantern by hand); run it, then `art/pack.py`, then `art/paintings.py`.
- **`python3 art/favicon.py`** draws the site's icon, a pixel Poké Ball, for the game and the
  Game Boy page next door.
- **`art/cars/`** holds the cars, cut from generated pixel art with
  `art/cut_sprite.py`; `art/draw/street.py` repaints them in more colours.

A map can use tiles from any sheet: give the
tile a `sheet` in `tiles.ts`. Each map also names a `ground` tile that is drawn
under everything, so trees, lamps and the memorial keep see-through edges.

### Adding things

- **A new room:** add an entry to `MAPS`, plus a warp from an existing map into it.
- **A new kind of tile or object:** add a character to the tileset in `tiles.ts`.
- **A new NPC:** name their block in `NPCS` (`characters.ts`) and add them to a map's `npcs`.
- **Bigger maps:** at some point, draw maps in [Tiled](https://www.mapeditor.org/)
  and load its JSON with `this.load.tilemapTiledJSON` instead of text rows.
