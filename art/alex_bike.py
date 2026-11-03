"""Alex on his bike, for our own take on Emerald's opening: remodelled from Brendan's bike frames in
the intro (graphics/intro/scene_2/brendan.png from pret/pokeemerald, in art/emerald/intro/, drawn in its
player.pal),
keeping his pose, outline and shading, and dressing him as Alex (art/alex_trainer.py):

  - the green-and-white beanie and the white hair behind it become Alex's brown mullet
  - the black shirt goes green, with the cream band across it; the green bag goes black
  - the black trousers go khaki; the gloves go, bare hands on the bars; the shoes go white
  - the handlebars, the seat tube and the pedals (drawn in this sprite) stay as they are

The bicycle itself is its own sprite (bicycle.png), drawn under this one, and is left alone.

Writes public/assets/alex-bike.png: 4 frames of 64×64, stacked, the same layout as brendan.png.
Touch that PNG up by hand; this script won't overwrite it unless you add --force.

    python3 art/alex_bike.py [--force] [--preview out.png]
"""
import sys
from pathlib import Path

from PIL import Image

GAME = Path(__file__).resolve().parents[1]
SRC = GAME / 'art' / 'emerald' / 'intro' / 'brendan.png'
PAL = GAME / 'art' / 'emerald' / 'intro' / 'player.pal'
OUT = GAME / 'public' / 'assets' / 'alex-bike.png'
INDEX = '0123456789abcdef'

# player.pal: 1 outline (and Brendan's black clothes), 2 grey (their highlights), 3-4 lavender and
# white (beanie, hair, handlebar grips), 5-6 red and orange (the bike), 8-9 skin, b-c pink and
# magenta (gloves, shoes), d-e green (beanie, bag).
HAIR = {'4': '#7a5440', '3': '#5a3c2c', 'd': '#6a4834', 'e': '#46301f', '2': '#2a1c14', '1': '#2a1c14'}
SHIRT = {'2': '#5aaa78', '1': '#33845a', 'c': '#33845a', 'b': '#5aaa78'}
BAND = {'2': '#fbf4e2', '1': '#ece0c4', 'c': '#ece0c4', 'b': '#fbf4e2'}
BAG = {'d': '#4a4a58', 'e': '#26262e', '2': '#4a4a58'}
TROUSERS = {'2': '#ead6a8', '1': '#cfb482', 'shade': '#b09460'}
SKIN = {'8': '#ffdecd', '9': '#dea494', 'b': '#ffdecd', 'c': '#dea494', 'd': '#dea494'}
TRAINERS = {'b': '#ffffff', 'c': '#d4d4de', 'd': '#ffffff', 'e': '#e6e6ee'}


def hex_rgba(colour):
    return tuple(int(colour[i:i + 2], 16) for i in (1, 3, 5)) + (255,)


def remodel_frame(src: Image.Image, palette) -> Image.Image:
    out = Image.new('RGBA', src.size)
    top = src.getbbox()[1]  # the top of the beanie; the head bobs a pixel or two as he pedals

    def at(x, y):
        return src.getpixel((x, y)) if 0 <= x < src.width and 0 <= y < src.height else 0

    for y in range(src.height):
        for x in range(src.width):
            i = at(x, y)
            if i == 0:
                continue
            c = INDEX[i]
            r = y - top
            # An outline pixel touches the see-through background; inside, 1 is the clothes.
            edge = any(at(x + dx, y + dy) == 0 for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))
            new = None
            if c == '2' and edge:
                new = HAIR['2'] if r <= 6 else None  # Brendan's soft grey outline stays, but on hair
            elif r <= 10 and c in '34de':
                new = HAIR.get(c)  # beanie and hair
            elif r <= 6 and c == '1' and not edge:
                new = HAIR['1']  # the beanie's brim, now the fringe
            elif r <= 13 and x <= 33 and c == '1':
                pass  # eyes, mouth and the face's outline
            elif c in '89':
                new = SKIN[c]
            elif x <= 23 and y <= 30 and c in 'bcd':
                new = SKIN[c]  # gloves and wristbands, now bare hands
            elif x <= 27 and 29 <= y <= 36:
                pass  # the handlebars and the grips
            elif c in '56' or (y >= 45 and c in '34'):
                pass  # the seat tube and the pedals
            elif c in 'de' and x >= 34 and r <= 27:
                new = BAG.get(c)
            elif y >= 40 and c in 'bcde':
                new = TRAINERS.get(c)
            elif c == '1' and edge:
                pass
            elif r <= 20:
                # The shirt, and the cream band across it from his back shoulder to his front hip.
                on_band = r >= 11 and -1 <= (x - 31) - (r - 11) // 2 <= 1
                new = (BAND if on_band else SHIRT).get(c, SHIRT['1'])
            else:
                # The trousers: a ring of shade inside the outline, so the legs keep their shape.
                ring = c == '1' and any(at(x + dx, y + dy) == 1 and
                                        any(at(x + dx + ex, y + dy + ey) == 0 for ex, ey in ((1, 0), (-1, 0), (0, 1), (0, -1)))
                                        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))
                new = TROUSERS['shade'] if ring else TROUSERS.get(c)
            out.putpixel((x, y), hex_rgba(new) if new else tuple(palette[i * 3:i * 3 + 3]) + (255,))
    return out


def load_palette():
    rows = PAL.read_text().split('\n')[3:19]
    return [v for row in rows for v in map(int, row.split())]


def remodel(src: Image.Image) -> Image.Image:
    palette = load_palette()
    out = Image.new('RGBA', src.size)
    for f in range(src.height // 64):
        out.paste(remodel_frame(src.crop((0, f * 64, 64, f * 64 + 64)), palette), (0, f * 64))
    return out


if __name__ == '__main__':
    args = sys.argv[1:]
    image = remodel(Image.open(SRC))
    if '--preview' in args:
        image.save(args[args.index('--preview') + 1])
    elif OUT.exists() and '--force' not in args:
        sys.exit(f'{OUT} already exists (maybe with hand edits); add --force to redraw it')
    else:
        image.save(OUT)
