"""Alex as the player: Brendan's frames (from Emerald's player.png) with Alex's hair (dark,
shaggy, a fade at the sides, a small mullet), light stubble, and Alex's clothes (the green shirt
with the cream diagonal, cream trousers, a small black sling bag).

Writes public/assets/player-alex.png: 15×21 frames, one column per direction (down, up, side
facing left) and one row per pose (standing, then the two steps), each boxed by a 1px cyan
line that the game skips. That PNG is the one to touch up by hand: this script
won't overwrite it unless you add --force, so drawing from code never throws away hand edits.

    python3 art/player_alex.py                    # writes the sheet (if it isn't there yet)
    python3 art/player_alex.py --force            # redraws it from this file
    python3 art/player_alex.py --preview /tmp     # also: Brendan beside Alex, zoomed, to review
"""
import argparse
from pathlib import Path

from PIL import Image

GAME = Path(__file__).resolve().parents[1]
SRC = GAME / 'public' / 'assets' / 'emerald' / 'player.png'
OUT = GAME / 'public' / 'assets' / 'player-alex.png'

# Brendan's colours (as in player.png) and the new ones.
OLD = {
    'a': (0x00, 0x00, 0x00), 'b': (0xde, 0xe6, 0xef), 'c': (0x7b, 0x42, 0x42), 'd': (0x10, 0x21, 0x3a),
    'e': (0xf8, 0xf8, 0xf8), 'f': (0x3a, 0x4a, 0x7b), 'g': (0xde, 0x94, 0x73), 'h': (0x4a, 0x94, 0x52),
    'i': (0x73, 0xce, 0x73), 'j': (0xff, 0xd6, 0xb5), 'k': (0xff, 0xc5, 0x94), 'l': (0xc5, 0x42, 0x42),
    'm': (0xff, 0x63, 0x5a), 'n': (0x29, 0x3a, 0x63),
}
NEW = {
    'O': (0x1a, 0x12, 0x0e),  # hair outline
    'H': (0x2e, 0x21, 0x1a),  # hair, dark
    'R': (0x47, 0x35, 0x29),  # hair
    'T': (0x6b, 0x54, 0x43),  # hair, highlight
    'S': (0x2f, 0x72, 0x56),  # shirt green
    's': (0x20, 0x50, 0x3d),  # shirt green, shade
    'P': (0xec, 0xe6, 0xd5),  # the cream diagonal
    'p': (0xc6, 0xbe, 0xa9),  # cream, shade
    'Q': (0xdd, 0xd4, 0xbf),  # trousers
    'q': (0xae, 0xa4, 0x8c),  # trousers, shade
    'Z': (0x3a, 0x38, 0x3e),  # shoes
    'U': (0xc0, 0x86, 0x6c),  # stubble
    'F': (0x8a, 0x65, 0x52),  # the fade at the sides: short hair over skin
    'B': (0x24, 0x24, 0x29),  # the sling bag
}
RGB = {**OLD, **NEW}
CHAR = {v: k for k, v in OLD.items()}

# Hair, per direction: rows from the top of the frame. '.' keeps what's there; '_' clears it.
# Shaggy and messy, like the concept Alex liked, at Brendan's size: tufts poking out of an
# uneven outline, a fringe of separate strands down to the eyes, sideburns, and a small mullet
# down the back of the neck. The sides are a fade ('F'): short hair over skin, dimmer than the
# top, from the temples down past the ears. 'U' is stubble along the jaw.
HAIR = {
    'down': [
        '_____O_OO______',
        '___OOROTRO_O___',
        '__ORRTRRRTROO__',
        '_ORRTRRRRRTRRO_',
        'OORTRRRRRRRRTOO',
        '_ORRRRHRRRHRRO_',
        '_OFHRRHRRHRHFO_',
        '_OFHRHHRHHRHFO_',
        '..FHjHHjHjHF...',
        '...............',
        '..F........F...',
        '...UU....UU....',
    ],
    'up': [
        '_____O_OO______',
        '___OOROTRO_O___',
        '__ORRTRRRTROO__',
        '_ORRTRRRRRTRRO_',
        'OORRRRTRRRRRROO',
        '_ORRRHRRRRHRRO_',
        'OHRRHRRHRRHRRHO',
        '_OFRHHRHHRHHFO_',
        '..FHHRHHHRHF...',
        '..FHHHRHHHHF...',
        '...OHHRHHRO....',
        '...OHRHHRHO....',
        '....OHHHHO.....',
        '....O.OO.O.....',
    ],
    'side': [
        '______O_O______',
        '____OOROROO____',
        '__OORRTRRTRO___',
        '_ORRTRRRRRRROO_',
        'OORRRRRTRRRRRO_',
        'ORTRRRRRRRRRRRO',
        'ORRHRRRRRHRRRRO',
        'OHHHRHHRRRHRRO_',
        'cHjHHFFFFRRRHO_',
        '....F..FFRRHHO_',
        '.........OHHHO_',
        '..UUU.....OHHO_',
        '..........OHO..',
        '...........O...',
    ],
}


# The body from the collar down, per frame, drawn by hand over Brendan's pose: a short-sleeved
# green shirt with one cream band running diagonally shoulder to hip (mirrored from behind),
# bare forearms and hands, cream trousers, dark shoes. From the side the back is slimmer than
# Brendan's (no backpack) and a small black sling bag rides at the back of the hip; from behind
# it sits on the lower back. Starts at `row`.
BODY = {
    ('down', 0): (12, [
        '..ascggggcsa...',
        '.aSPPSSSSSSSa..',
        'csSaSPPSSSaSsc.',
        'cjjaSSSPPSajjc.',
        '.aaasSSSSPPaa..',
        '..aQQQQQQQQa...',
        '..aQQQaaQQQa...',
        '..aZZZaaZZZa...',
        '...aaa..aaa....',
    ]),
    ('down', 1): (12, [
        '..ascggggcsajc.',
        '.asSPPSSSSSajs.',
        '.saSSPPSSSSas..',
        '.ajjaSSPPSa....',
        '.ajjasSSSPa....',
        '..aQQQQQQQa....',
        '....aQQQqQa....',
        '......aZZZa....',
        '.......aaa.....',
    ]),
    ('down', 2): (11, [
        'jacgggkkgggc...',
        'cjascggggcsa...',
        'ssaSPPSSSSSsa..',
        '.saSSPPSSSSas..',
        '...aSSSPPajja..',
        '...asSSSPajja..',
        '...aQQQQQQQa...',
        '...aQqQQa......',
        '...aZZZa.......',
        '....aaa........',
    ]),
    ('up', 0): (12, [
        '..asSSSSSSsa...',
        '.asSSSSSSPPsa..',
        'csSaSSSPPSaSsc.',
        'cjjaSPPSSSajjc.',
        '.aaaPPSSSBBaa..',
        '..aQQQQQQBBa...',
        '..aQQQaaQQQa...',
        '..aZZZaaZZZa...',
        '...aaa..aaa....',
    ]),
    ('up', 1): (12, [
        '.ajSSccccSs....',
        '..asSSSSSPsa...',
        '..asSSSPPSsa...',
        '..aSSPPSSSajc..',
        '..aaPPSSBBajs..',
        '...aQQQBBQa....',
        '...aQQqQQa.....',
        '...aZZZa.......',
        '....aaa........',
    ]),
    ('up', 2): (12, [
        '...sSccccSsja..',
        '..asSSSSSPsa...',
        '..asSSSPPSsa...',
        '.cjaSPPSSSSa...',
        '.jjaPPSSSBBa...',
        '..aQQQQQBBa....',
        '....aQQqQQa....',
        '......aZZZa....',
        '.......aaa.....',
    ]),
    ('side', 0): (13, [
        '...aSSSSSa.....',
        '..asSPPSSa.....',
        '..ajSSSPPsa....',
        '..ajjaSSSBBa...',
        '...aQQQQBBa....',
        '...aQQQQQa.....',
        '..aZZZQQa......',
        '...aaaaa.......',
    ]),
    ('side', 1): (13, [
        '....aSSSSSa....',
        '...asSPPSSa....',
        '..ajsSSSPPsa...',
        '.ajjaSSSSBBa...',
        '.aqQQQQQQBBa...',
        '..aQQaaaaaQQa..',
        '...aa...aZZa...',
        '.........aa....',
    ]),
    ('side', 2): (13, [
        '...aSSSSSa.....',
        '..asSPPSSa.....',
        '..ajSSSPPsa....',
        '.ajjaSSSSBBa...',
        'aZQQQQQQBBa....',
        'aZaQQaaaaQQa...',
        '.aZZa....aa....',
        '..aa...........',
    ]),
}


def load_frames():
    im = Image.open(SRC).convert('RGBA')
    frames = {}
    for column, direction in enumerate(['down', 'up', 'side']):
        for pose in range(3):
            f = im.crop((column * 15, pose * 22, column * 15 + 15, pose * 22 + 21))
            frames[(direction, pose)] = [[CHAR[f.getpixel((x, y))[:3]] if f.getpixel((x, y))[3] else '.'
                                          for x in range(15)] for y in range(21)]
    return frames


def rehair(grid, direction):
    out = [row[:] for row in grid]
    for y, row in enumerate(HAIR[direction]):
        for x, ch in enumerate(row):
            if ch == '.':
                continue
            out[y][x] = '.' if ch == '_' else ch
    return out


def to_image(grid):
    img = Image.new('RGBA', (15, 21), (0, 0, 0, 0))
    for y, row in enumerate(grid):
        for x, ch in enumerate(row):
            if ch != '.':
                img.putpixel((x, y), RGB[ch] + (255,))
    return img


def dress(grid, key):
    out = [row[:] for row in grid]
    top, rows = BODY[key]
    for y in range(top, 21):
        out[y] = list(rows[y - top].ljust(15, '.')) if y - top < len(rows) else ['.'] * 15
    return out


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('--force', action='store_true', help='overwrite the sheet, even if edited by hand')
    parser.add_argument('--preview', type=Path, help='also write a zoomed before/after to this folder')
    args = parser.parse_args()

    frames = load_frames()
    new = {k: to_image(rehair(dress(g, k), k[0])) for k, g in frames.items()}

    if OUT.exists() and not args.force:
        print(f'{OUT} already exists (maybe with hand edits); add --force to redraw it')
    else:
        # A 1px cyan line round every frame, so the grid is plain to see when editing by hand.
        # The game cuts each frame out from just inside its lines (characters.ts), so the
        # cyan is never drawn.
        W, H = 15, 21
        sheet = Image.new('RGBA', (3 * (W + 1) + 1, 3 * (H + 1) + 1), (0, 255, 255, 255))
        for column, direction in enumerate(['down', 'up', 'side']):
            for pose in range(3):
                x, y = 1 + column * (W + 1), 1 + pose * (H + 1)
                sheet.paste((0, 0, 0, 0), (x, y, x + W, y + H))
                sheet.alpha_composite(new[(direction, pose)], (x, y))
        sheet.save(OUT)
        print(f'wrote {OUT}')

    if args.preview:
        old = {k: to_image(g) for k, g in frames.items()}
        Z = 10
        compare = Image.new('RGBA', (2 * 3 * 17 + 8, 3 * 23), (152, 184, 128, 255))
        for i, d in enumerate(['down', 'up', 'side']):
            for pose in range(3):
                compare.alpha_composite(old[(d, pose)], (i * 17, pose * 23))
                compare.alpha_composite(new[(d, pose)], (3 * 17 + 8 + i * 17, pose * 23))
        compare.resize((compare.width * Z, compare.height * Z), Image.NEAREST).save(args.preview / 'alex-compare.png')
        print(f'wrote {args.preview / "alex-compare.png"}')
