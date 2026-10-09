"""The town's people, made Portuguese: Emerald's NPC frames with small changes of shape and new
colours, so the old folk look like the ones playing cards in any Lisbon garden.

    mom        a white summer dress printed with navy flowers, shoulders to hem; brown hair
    grandma    a black dress and charcoal cardigan; silver hair instead of lilac
    old-beard  (TÓNI) a black boina on his head, a brown tweed jacket, a burgundy tie
    old-cap    (ZÉ) the policeman's cap flattened into a grey tweed flat cap; a beige cardigan
    old-bald   (QUIM) dark braces over his white shirt, brown trousers
    old-grey   (MANEL) his spiky blue hair combed down, grey; a burgundy waistcoat, light shirt
    kid-alex   little Alex, in the arts studio: Alex's dark messy hair, a mustard t-shirt with
               paint on it, denim shorts, red trainers

Writes public/assets/npcs-lisbon.png: one block per person, three columns (down, side facing
left, up) by three rows (standing, then the two steps), each 16×24 frame boxed by a 1px cyan
line that the game skips (characters.ts). That PNG is the one to touch up by hand; this script
won't overwrite it unless you add --force.

    python3 art/npcs_lisbon.py [--force] [--preview /some/dir]
    python3 art/npcs_lisbon.py --only mom      # redraw just her block (or add it), keeping everyone else
"""
import argparse
from pathlib import Path

from PIL import Image

GAME = Path(__file__).resolve().parents[1]
SRC = GAME / 'public' / 'assets' / 'emerald' / 'npcs.png'
OUT = GAME / 'public' / 'assets' / 'npcs-lisbon.png'
W, H = 16, 24

# Where each person sits in Emerald's sheet ([column, row] of their top-left frame, in frames),
# and whether they have walking frames. The order here is the order of the blocks in OUT.
PEOPLE = {
    'mom': ((4, 0), False),
    'grandma': ((8, 4), False),
    'old-beard': ((1, 0), True),
    'old-cap': ((2, 0), True),
    'old-bald': ((24, 0), False),
    'old-grey': ((4, 8), False),
    'kid-alex': ((16, 8), True),
}
DIRECTIONS = [('down', 0), ('side', 1), ('up', 3)]  # and the row of each in Emerald's sheet
POSES = [0, 1, 3]  # the columns in Emerald's sheet: standing, left foot, right foot


def hexrgb(h):
    return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))


# New colours: (rows from the top of the sprite, from and to), {old colour: new colour}. Rows
# matter where one colour is used for two things (Manel's blue hair and blue shirt).
RECOLOUR = {
    'mom': [
        ((0, 11), {'#310019': '#2a1a14', '#6b3131': '#5a3a2a', '#9c634a': '#8a5e44'}),   # dark brown hair
        ((0, 24), {
            '#ffd621': '#f4f2ec', '#de9c10': '#c8cedb', '#6b3a08': '#8f98ae',   # the sleeves, and…
            '#c50031': '#f4f2ec', '#e65263': '#ffffff', '#630019': '#c8cedb',   # …one white summer dress
        }),
    ],
    'grandma': [
        ((0, 24), {
            '#9c9cbd': '#a8a8b0', '#4a4a7b': '#55555e', '#cecede': '#dadadd',   # silver hair
            '#427b00': '#3c3c43', '#73bd00': '#56565e', '#103a00': '#1d1d22',   # charcoal cardigan
            '#943a29': '#28282e', '#ce634a': '#3d3d45', '#521000': '#131316',   # black dress
        }),
    ],
    'old-beard': [
        ((0, 24), {
            '#522142': '#3e2c20', '#a54273': '#6e5238', '#d673a5': '#917458',   # brown tweed jacket
            '#081021': '#2e2e34', '#6b8cad': '#8a3030', '#424252': '#3a2b20',   # trousers, tie, shoes
        }),
    ],
    'old-cap': [
        ((0, 7), {                                                              # the cap: grey tweed
            '#103152': '#4a4540', '#5a8cbd': '#7a7268', '#94c5f7': '#948b7e',
            '#4a4a7b': '#4a4540', '#ffc594': '#7a7268', '#de9473': '#7a7268',
        }),
        ((7, 11), {'#103152': '#8a8a90', '#3a3a19': '#6e6e74'}),               # grey hair under it
        ((11, 17), {'#103152': '#8f7a57', '#5a8cbd': '#c4ae84', '#94c5f7': '#d8c69c'}),  # beige cardigan
        ((17, 24), {'#103152': '#4b4b50', '#5a8cbd': '#6e6e74',                # grey trousers
                    '#7b7342': '#3a2b20', '#3a3a19': '#2a1f17'}),              # brown shoes
    ],
    'old-bald': [
        ((0, 24), {
            '#427b00': '#7a5a3c', '#103a00': '#4a3524',                         # brown trousers
            '#4a4a7b': '#5e5e66', '#9c9cbd': '#b4b4ba',                         # grey shirt shading
        }),
    ],
    'old-grey': [
        ((0, 11), {'#103152': '#3c3c44', '#5a8cbd': '#a3a3ab', '#94c5f7': '#d6d6da'}),  # grey hair, moustache
        ((11, 24), {
            '#103152': '#3a1820', '#5a8cbd': '#7d2c3a', '#94c5f7': '#a1414f',   # burgundy waistcoat
            '#d66b7b': '#e2dccb', '#ffa5b5': '#f4f0e6',                         # light shirt
            '#7b7342': '#4c4c54', '#3a3a19': '#2c2c32',                         # dark grey trousers
        }),
    ],
    'kid-alex': [
        ((0, 10), {'#521000': '#1a120e', '#944129': '#473529', '#ce6952': '#6b5443'}),  # Alex's hair
        ((10, 18), {'#4a497b': '#a8741c', '#9ca2c6': '#e8b030', '#ced3e7': '#f8d868'}),  # mustard t-shirt
        ((13, 18), {'#000000': '#283868'}),                                             # denim shorts
        ((14, 18), {'#103800': '#7a2020', '#427900': '#e04848'}),                       # red trainers
    ],
}

# Prints: (rows from the top of the sprite, the colours printed on, the print colour). A dot
# every few pixels on a slant, which at this size reads as a small flower print.
PRINT = {
    'mom': [((11, 20), {'#f4f2ec', '#ffffff', '#c8cedb'}, '#2d3c63', 5)],   # …with navy flowers
    'kid-alex': [                                                           # paint on his t-shirt
        ((11, 15), {'#e8b030', '#f8d868'}, '#3c6cd0', 13),
        ((12, 15), {'#e8b030', '#f8d868'}, '#d84040', 17),
    ],
}

# Changes of shape, per person and direction: rows from the top of the sprite (so they follow
# the head when it bobs on a step). '.' keeps what's there, '_' clears it; letters paint.
INK = {
    'O': '#0e0e12', 'B': '#22222a', 'L': '#3a3a44',    # the boina: black wool
    'X': '#2a2a30',                                      # braces
    'a': '#3c3c44', 'b': '#a3a3ab', 'c': '#d6d6da',      # Manel's grey hair (after recolouring)
    'H': '#1a120e', 'T': '#473529',                      # little Alex's tufts
}
SHAPE = {
    'old-beard': {  # a black boina, with its little stalk, sitting on the bald top
        'down': (-2, ['.......OO.......', '....OOBBBBOO....', '..OOBBBLBBBBOO..', '..OBBBBBBBBBBO..']),
        'up': (-2, ['.......OO.......', '....OOBBBBOO....', '..OOBBBBBBBBOO..', '..OBBBBBBBBBBO..']),
        'side': (-2, ['........OO......', '.....OOBBBOO....', '...OOBBBLBBBOO..', '...OBBBBBBBBBO..']),
    },
    'old-cap': {  # the tall crown of the police cap goes: a flat cap sits lower
        'down': (0, ['________________']),
        'up': (0, ['________________']),
        'side': (0, ['________________']),
    },
    'old-bald': {  # braces over the shirt
        'down': (11, ['.....X....X.....', '.....X....X.....', '.....X....X.....']),
        'up': (11, ['.....X....X.....', '.....X....X.....', '.....X....X.....']),
        'side': (11, ['.......X........', '.......X........', '.......X........']),
    },
    'kid-alex': {  # tufts sticking up out of the top, like Alex's
        'down': (-1, ['......H..H......', '.....HTHHTH.....']),
        'up': (-1, ['.....H...H......', '.....HTHHTH.....']),
        'side': (-1, ['.......H..H.....', '......HTHHTH....']),
    },
    'old-grey': {  # the spikes combed down into a neat grey head of hair
        'down': (0, ['________________', '_____aaaaaa_____', '___abbcbbcbba___']),
        'up': (0, ['________________', '_____aaaaaa_____', '___aabbcbbbaa___', '__abbcbbbbcbba__',
                   '__abcbbbbbbcba__', '_abbbcbbbbcbbba_', '__abbbbbbbbbba__']),
        'side': (0, ['________________', '______aaaaa_____', '.....ddabbbba___', '....dhhhabbbbba_',
                     '...dhllhhabcbba_']),
    },
}
# Manel's side view keeps his own face colours in the rows it redraws.
FACE = {'d': '#7b4242', 'h': '#ffd6b5', 'l': '#ffffff'}


def top_of(img):
    for y in range(H):
        if any(img.getpixel((x, y))[3] for x in range(W)):
            return y
    return 0


def remake(name, direction, frame):
    img = frame.copy()
    top = top_of(img)
    px = img.load()
    for (y0, y1), mapping in RECOLOUR.get(name, []):
        table = {hexrgb(k): hexrgb(v) for k, v in mapping.items()}
        for y in range(max(0, top + y0), min(H, top + y1)):
            for x in range(W):
                p = px[x, y]
                if p[3] and p[:3] in table:
                    px[x, y] = table[p[:3]] + (255,)
    for (y0, y1), ground, ink, every in PRINT.get(name, []):
        ground = {hexrgb(c) for c in ground}
        for y in range(max(0, top + y0), min(H, top + y1)):
            for x in range(W):
                if px[x, y][3] and px[x, y][:3] in ground and (x + 2 * (y - top)) % every == 0:
                    px[x, y] = hexrgb(ink) + (255,)
    if name in SHAPE and direction in SHAPE[name]:
        offset, rows = SHAPE[name][direction]
        for i, row in enumerate(rows):
            y = top + offset + i
            if not 0 <= y < H:
                continue
            for x, ch in enumerate(row):
                if ch == '.':
                    continue
                if ch == '_':
                    px[x, y] = (0, 0, 0, 0)
                else:
                    colour = INK.get(ch) or FACE[ch]
                    px[x, y] = hexrgb(colour) + (255,)
    return img


def frames_of(sheet, name):
    (cx, cy), still = PEOPLE[name]
    out = {}
    for direction, row in DIRECTIONS:
        for pose, column in enumerate(POSES):
            c = cx + (0 if still else column)
            out[(direction, pose)] = sheet.crop((c * W, (cy + row) * H, c * W + W, (cy + row) * H + H))
    return out


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('--force', action='store_true', help='overwrite the sheet, even if edited by hand')
    parser.add_argument('--preview', type=Path, help='also write a zoomed before/after to this folder')
    parser.add_argument('--only', help="redraw just this person's block in the existing sheet")
    args = parser.parse_args()

    src = Image.open(SRC).convert('RGBA')
    before = {name: frames_of(src, name) for name in PEOPLE}
    after = {name: {k: remake(name, k[0], f) for k, f in fr.items()} for name, fr in before.items()}

    if args.only:
        sheet = Image.open(OUT).convert('RGBA')
        i = list(PEOPLE).index(args.only)
        width = (i * 3 + 3) * (W + 1) + 1
        if sheet.width < width:  # someone new: widen the sheet for their block
            wider = Image.new('RGBA', (width, sheet.height), (0, 255, 255, 255))
            wider.paste(sheet, (0, 0))
            sheet = wider
        for d, (direction, _) in enumerate(DIRECTIONS):
            for pose in range(3):
                x, y = 1 + (i * 3 + d) * (W + 1), 1 + pose * (H + 1)
                sheet.paste((0, 0, 0, 0), (x, y, x + W, y + H))
                sheet.alpha_composite(after[args.only][(direction, pose)], (x, y))
        sheet.save(OUT)
        print(f"redrew {args.only} in {OUT}")
    elif OUT.exists() and not args.force:
        print(f'{OUT} already exists (maybe with hand edits); add --force to redraw it')
    else:
        columns = 3 * len(PEOPLE)
        sheet = Image.new('RGBA', (columns * (W + 1) + 1, 3 * (H + 1) + 1), (0, 255, 255, 255))
        for i, name in enumerate(PEOPLE):
            for d, (direction, _) in enumerate(DIRECTIONS):
                for pose in range(3):
                    x, y = 1 + (i * 3 + d) * (W + 1), 1 + pose * (H + 1)
                    sheet.paste((0, 0, 0, 0), (x, y, x + W, y + H))
                    sheet.alpha_composite(after[name][(direction, pose)], (x, y))
        sheet.save(OUT)
        print(f'wrote {OUT}')

    if args.preview:
        Z = 8
        people = [n for n in PEOPLE if n != 'mom']
        prev = Image.new('RGBA', (len(people) * (3 * 17 + 6), 2 * 3 * 25 + 10), (152, 184, 128, 255))
        for i, name in enumerate(people):
            for d, (direction, _) in enumerate(DIRECTIONS):
                for pose in range(3):
                    x = i * (3 * 17 + 6) + d * 17
                    prev.alpha_composite(before[name][(direction, pose)], (x, pose * 25))
                    prev.alpha_composite(after[name][(direction, pose)], (x, 3 * 25 + 10 + pose * 25))
        prev.resize((prev.width * Z, prev.height * Z), Image.NEAREST).save(args.preview / 'npcs-compare.png')
        print(f'wrote {args.preview / "npcs-compare.png"}')
