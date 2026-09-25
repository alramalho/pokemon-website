"""Pack the pieces in art/pieces/ into the Lisbon sheet the game loads.

Every PNG in art/pieces/ is one piece, named after its file (church.png is
"church"), and measured in 16px tiles. They are packed into
public/assets/lisbon/lisbon.png, and where each one landed is written to
src/lisbon-sheet.json ({name: [column, row, width, height]} in tiles), which the
game reads. So a piece can change size, and new pieces can be added, without
anything else being renumbered by hand.

    python3 art/pack.py        (needs Pillow: python3 -m pip install Pillow)

Don't edit lisbon.png itself: it's rewritten on every run. Edit the pieces
(or draw new ones with art/draw/run.py).
"""
import json
import sys
from pathlib import Path

from PIL import Image

GAME = Path(__file__).resolve().parents[1]
PIECES = GAME / 'art' / 'pieces'
OUT = GAME / 'public' / 'assets' / 'lisbon' / 'lisbon.png'
MANIFEST = GAME / 'src' / 'lisbon-sheet.json'
TILE = 16
SHEET_COLUMNS = 32


def main():
    pieces = []
    for path in sorted(PIECES.glob('*.png')):
        image = Image.open(path).convert('RGBA')
        if image.width % TILE or image.height % TILE:
            sys.exit(f'{path} is {image.width}×{image.height}; pieces must be whole {TILE}px tiles')
        if image.width > SHEET_COLUMNS * TILE:
            sys.exit(f'{path} is wider than the sheet ({SHEET_COLUMNS} tiles)')
        pieces.append((path.stem, image))

    # Tallest first, left to right in rows ("shelves"), so the sheet stays compact.
    pieces.sort(key=lambda p: (-p[1].height, -p[1].width, p[0]))
    placed, x, y, shelf = {}, 0, 0, 0
    for name, image in pieces:
        w, h = image.width // TILE, image.height // TILE
        if x + w > SHEET_COLUMNS:
            x, y, shelf = 0, y + shelf, 0
        placed[name] = (x, y, w, h, image)
        x += w
        shelf = max(shelf, h)

    sheet = Image.new('RGBA', (SHEET_COLUMNS * TILE, (y + shelf) * TILE), (0, 0, 0, 0))
    for x, y, _, _, image in placed.values():
        sheet.paste(image, (x * TILE, y * TILE))
    OUT.parent.mkdir(parents=True, exist_ok=True)
    sheet.save(OUT)
    manifest = {name: [x, y, w, h] for name, (x, y, w, h, _) in sorted(placed.items())}
    MANIFEST.write_text(json.dumps(manifest, indent=2) + '\n')
    print(f'packed {len(placed)} pieces into {OUT.relative_to(GAME)} and {MANIFEST.relative_to(GAME)}')


if __name__ == '__main__':
    main()
