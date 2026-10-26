"""Draw pieces from code into art/pieces/, where the art lives.

The code here is for getting a piece started: once its PNG is in art/pieces/,
that PNG is the piece (touch it up in Aseprite or any pixel editor), and this
script won't overwrite it unless you pass --force.

    python3 art/draw/run.py church lamp        draw these two
    python3 art/draw/run.py --all              draw every piece that has no PNG yet
    python3 art/draw/run.py church --force     draw it again, throwing away the PNG
    python3 art/draw/run.py church --out /tmp  draw somewhere else, to compare

Then run art/pack.py to put the sheet together. Needs Pillow.
"""
import sys
from pathlib import Path

from PIL import Image

import bag
import buildings
import garden
import ground
import interior
import mosteiro
import office
import street
import studio
from common import GAME, TILE, Canvas

PIECES = {name: (w, h, draw) for module in (bag, buildings, ground, street, mosteiro, garden, interior, studio, office) for name, w, h, draw in module.PIECES}


def draw_piece(name: str) -> Image.Image:
    w, h, draw = PIECES[name]
    image = Image.new('RGBA', (w * TILE, h * TILE), (0, 0, 0, 0))
    canvas = Canvas(image, 0, 0, image.size)
    draw(canvas)
    if canvas.spilled:
        print(f'warning: {name} drew {canvas.spilled} dots outside its {w}×{h} tiles')
    return image


def main(args: list):
    force = '--force' in args
    out = GAME / 'art' / 'pieces'
    if '--out' in args:
        out = Path(args[args.index('--out') + 1])
        args = args[:args.index('--out')] + args[args.index('--out') + 2:]
    names = [a for a in args if not a.startswith('--')]
    if '--all' in args:
        names = [n for n in PIECES if force or not (out / f'{n}.png').exists()]
    unknown = [n for n in names if n not in PIECES]
    if unknown or not names:
        sys.exit(f'no piece called {", ".join(unknown)}' if unknown else __doc__)
    out.mkdir(parents=True, exist_ok=True)
    for name in names:
        path = out / f'{name}.png'
        if path.exists() and not force:
            print(f'skipped {name}: {path} is already there (--force to draw over it)')
            continue
        draw_piece(name).save(path)
        print(f'drew {path}')


if __name__ == '__main__':
    main(sys.argv[1:])
