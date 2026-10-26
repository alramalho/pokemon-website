"""Alex for the intro, remodelled from Emerald's own trainer art: Brendan's front picture
(art/emerald/brendan-front.png, from the pret/pokeemerald decompilation), keeping his pose, his
proportions and every pixel's shading, and changing what things are made of, after Alex's photos:

  - the hat goes; Alex's dark brown mullet is drawn in its place (a messy crown, a choppy fringe,
    longer ends behind the ear), by hand in Brendan's shading
  - the navy shirt goes green, the bag strap across it widens into the shirt's cream band, and
    the bag at his hip goes black
  - the trousers go khaki and run on down to the white trainers; the wristbands go
  - a thin moustache and stubble; the Poké Balls stay

Brendan's 16 colours are numbered 0-15 (0 the see-through background). Each part of him is a
region of the picture; within a region each old colour becomes a new one at the same level of
light, so the shading carries over.

Writes public/assets/alex-intro.png (64×64), shown by src/IntroScene.ts. That PNG has since been
touched up by hand by Alex (the hair, the wrists), so it is the sprite now and this script is only
where it started; it won't overwrite the PNG unless you add --force.

    python3 art/alex_trainer.py [--force] [--preview out.png]
"""
import sys
from pathlib import Path

from PIL import Image

GAME = Path(__file__).resolve().parents[1]
SRC = GAME / 'art' / 'emerald' / 'brendan-front.png'
OUT = GAME / 'public' / 'assets' / 'alex-intro.png'

# Brendan's colours: 1-3 skin (light to shade), 4 skin's dark edge, 5-8 navy (light to darkest),
# 9 off-white, a-b green (light, mid), c-d red (light, dark), e white, f black.
HAIR = {'e': '#7a5440', '9': '#6a4834', '5': '#5a3c2c', 'a': '#5a3c2c', '6': '#46301f', 'b': '#46301f',
        '7': '#32211a', '8': '#2a1c14', '4': '#2a1c14'}
SHIRT = {'5': '#5aaa78', '6': '#33845a', '7': '#256a46', '8': '#174a30', 'a': '#5aaa78', 'b': '#33845a',
         'c': '#5aaa78', 'd': '#33845a'}
BAND = {'5': '#fbf4e2', '6': '#ece0c4', '7': '#d6c8a6', '8': '#b8a882', 'a': '#fbf4e2', 'b': '#ece0c4',
        'c': '#fbf4e2', 'd': '#ece0c4'}
TROUSERS = {'5': '#ead6a8', '6': '#cfb482', '7': '#b09460', '8': '#8a7048'}
TRAINERS = {'5': '#ffffff', '9': '#ffffff', 'e': '#ffffff', 'c': '#ffffff', 'a': '#ffffff', 'b': '#e6e6ee',
            '6': '#e6e6ee', 'd': '#d4d4de', '7': '#b4b4c4', '8': '#b4b4c4', '4': '#9a9aaa'}
SOCK = '#e8a020'
BAG = {'a': '#4a4a58', 'b': '#26262e'}
WRISTS = {'5': '#ffdecd', 'a': '#ffdecd', '9': '#ffdecd', 'b': '#dea494', '6': '#dea494', '7': '#cd8373',
          '8': '#7b5a52'}  # Brendan's wristbands, as bare wrists

EYES = {'5': '#5a3c2c', '6': '#3a2618', '8': '#2a1c14'}  # brown eyes, not Brendan's blue

INDEX = '0123456789abcdef'


def region(x, y):
    """Which part of him a pixel is."""
    if y <= 17 and 18 <= x <= 38:
        return 'hair'
    if 36 <= y <= 39 and x <= 21:
        return 'left wrist'
    if 40 <= y <= 44 and x <= 21:
        return 'ball'  # the Poké Ball in his lowered hand, left as it is
    if 26 <= y <= 37 and x >= 40:
        return 'right wrist'
    if 24 <= y <= 39:
        return 'shirt'
    if 38 <= y <= 54:
        return 'trousers'
    if y >= 55:
        return 'shoes'
    return 'face'


def remodel(src: Image.Image) -> Image.Image:
    palette = src.getpalette()
    out = Image.new('RGBA', src.size)
    for y in range(src.height):
        for x in range(src.width):
            i = src.getpixel((x, y))
            if i == 0:
                continue
            c = INDEX[i]
            rgb = tuple(palette[i * 3:i * 3 + 3])
            part = region(x, y)
            new = None
            if part == 'hair':
                new = HAIR.get(c)
            elif part == 'shirt':
                # The strap ran from his right shoulder to his left hip, about where Alex's band
                # runs: make it a band, a few pixels wide, along the same diagonal.
                on_band = -3 <= (y - x) <= 1 and y >= 26
                if on_band:
                    new = BAND.get(c)
                elif c in 'ab':
                    new = BAG.get(c)  # his bag, black
                else:
                    new = SHIRT.get(c)
            elif part == 'trousers':
                new = TROUSERS.get(c)
            elif part == 'shoes':
                # A stripe of mustard sock where the trousers stop, then the white trainers.
                new = (SOCK if c not in 'f' else None) if y <= 56 else TRAINERS.get(c)
            elif part == 'left wrist':
                new = WRISTS.get(c)
            elif part == 'right wrist':
                new = None if c in 'cde9' else WRISTS.get(c)  # the raised Poké Ball stays
            elif part == 'face':
                new = EYES.get(c)
            out.putpixel((x, y), hex_rgba(new) if new else rgb + (255,))
    return out


def hex_rgba(colour):
    return tuple(int(colour[i:i + 2], 16) for i in (1, 3, 5)) + (255,)


# Redrawn by hand, over the remodel, in Brendan's own outline and shading: each row is a list of
# "x+colour" cells (a colour from INK, or "_" for clear). Rows given here are cleared from x0 to
# x1 first.
INK = {
    'F': '#000000',                                                                   # outline
    'E': '#2a1c14', 'A': '#46301f', 'B': '#5a3c2c', 'C': '#6a4834', 'D': '#7a5440',  # hair, dark to light
    'G': '#ffdecd', 'H': '#dea494', 'I': '#cd8373', 'K': '#7b5a52',                  # skin, light to its edge
    'c': '#8a7048', 'd': '#cfb482', 'e': '#ead6a8',                                   # khaki, shade to light
}

# The hair: a messy crown with strands sticking up, the fringe falling choppy over the forehead
# (skin between its ends), and the mullet: longer ends falling behind the ear to the neck.
HAIR_ROWS = (18, 39, {
    8: '24F 28F 32F',
    9: '22F 23F 24C 25F 27F 28C 29F 31F 32B 33F',
    10: '20F 21F 22C 23D 24D 25C 26F 27C 28D 29C 30B 31F 32B 33B 34F 35F',
    11: '19F 20C 21D 22D 23C 24C 25B 26C 27D 28D 29C 30B 31B 32B 33B 34A 35A 36F',
    12: '19F 20C 21D 22C 23B 24B 25C 26D 27C 28B 29B 30C 31B 32A 33A 34A 35E 36F',
    13: '19F 20B 21C 22B 23B 24A 25B 26C 27B 28A 29B 30B 31A 32A 33E 34A 35E 36E 37F',
    14: '19F 20A 21B 22A 23A 24E 25A 26B 27A 28E 29A 30A 31E 32A 33E 34E 35E 36E 37F',
    15: '20F 21A 22E 23A 24E 25F 26A 27E 28A 29E 30F 31A 32E 33E 34E 35E 36F',
    16: '21F 22E 23E 24F 25H 26E 27E 28G 29F 30G 31E 32H 33E 34E 35E 36F',
})
# Where the face begins, and the mullet: its longer ends falling behind the ear to the collar.
HAIR_EDGES = {
    17: '21_ 22F 23E 24E 25A 34E 35E 36E 37F',
    18: '36E 37E 38F',
    19: '36E 37A 38F',
    20: '36A 37E 38F',
    21: '35E 36A 37E 38F',
    22: '35E 36A 37E 38F',
    23: '35E 36E 37F',
    24: '35E 36F',
    25: '35F',
}

# The trousers, down to the trainers: on past Brendan's knee band, tapering a little.
TROUSER_ROWS = (19, 39, {
    51: '21F 22c 23d 24e 25e 26d 27c 28F 31F 32c 33d 34d 35d 36c 37F',
    52: '21F 22c 23d 24e 25e 26d 27F 31F 32c 33d 34d 35d 36c 37F',
    53: '20F 21c 22d 23e 24e 25d 26c 27F 32F 33c 34d 35d 36c 37F',
    54: '20F 21c 22d 23e 24d 25d 26F 32F 33c 34d 35d 36c 37F',
    55: '20F 21c 22d 23e 24d 25c 26F 32F 33c 34d 35d 36c 37F',
    56: '20F 21F 22c 23c 24c 25F 32F 33F 34c 35c 36F 37F',
})

# A thin moustache over the mouth, and a shadow of stubble on the chin.
TOUCHES = [
    *[(x, 21, '#9a6650') for x in (28, 29, 30, 31)],
    *[(x, y, '#d49a7a') for x, y in ((27, 23), (29, 23), (31, 23), (28, 22), (32, 22))],
]


def cells(spec: str):
    for cell in spec.split():
        yield int(cell[:-1]), cell[-1]


def redraw(image):
    def put(x, y, ch):
        image.putpixel((x, y), (0, 0, 0, 0) if ch == '_' else hex_rgba(INK[ch]))

    for x0, x1, rows in (HAIR_ROWS, TROUSER_ROWS):
        for y, spec in rows.items():
            for x in range(x0, x1 + 1):
                image.putpixel((x, y), (0, 0, 0, 0))
            for x, ch in cells(spec):
                put(x, y, ch)
    for y in range(min(HAIR_ROWS[2])):  # nothing left of the hat above the hair
        for x in range(64):
            image.putpixel((x, y), (0, 0, 0, 0))
    for y, spec in HAIR_EDGES.items():
        for x, ch in cells(spec):
            put(x, y, ch)
    for x, y, colour in TOUCHES:
        image.putpixel((x, y), hex_rgba(colour))

if __name__ == '__main__':
    args = sys.argv[1:]
    image = remodel(Image.open(SRC))
    redraw(image)
    if '--preview' in args:
        image.save(args[args.index('--preview') + 1])
    elif OUT.exists() and '--force' not in args:
        sys.exit(f'{OUT} already exists (maybe with hand edits); add --force to redraw it')
    else:
        image.save(OUT)
        print(f'wrote {OUT}')
