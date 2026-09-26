"""Alex's running frames (B held), from Brendan's: his running body in Alex's clothes, with
Alex's head from the hand-edited walking frames (player-alex.png) put where Brendan's head is.

Writes public/assets/player-alex-run.png in the same layout as player-alex.png (15×21 frames
boxed by cyan lines; columns down, up, side; rows the three poses). Touch that PNG up by hand;
this script won't overwrite it unless you add --force.

    python3 art/player_alex_run.py [--force] [--preview /some/dir]
"""
import argparse
from pathlib import Path

from PIL import Image

GAME = Path(__file__).resolve().parents[1]
SHEET = GAME / 'public' / 'assets' / 'player-alex-run.png'
brendan = Image.open(GAME / 'public' / 'assets' / 'emerald' / 'player.png').convert('RGBA')
alex = Image.open(GAME / 'public' / 'assets' / 'player-alex.png').convert('RGBA')
W, H = 15, 21
DIRS = ['down', 'up', 'side']

# Brendan's running frames: (left, top, right, bottom) of each, found as blobs in player.png.
RUN = {
    ('down', 0): (0, 66, 13, 84), ('down', 1): (0, 86, 14, 104), ('down', 2): (0, 106, 14, 124),
    ('up', 0): (15, 66, 28, 84), ('up', 1): (16, 86, 29, 105), ('up', 2): (16, 107, 29, 126),
    ('side', 0): (30, 65, 43, 84), ('side', 1): (31, 86, 44, 105), ('side', 2): (31, 107, 44, 126),
}


def hexrgb(h):
    return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))


B = {k: hexrgb(v) for k, v in {
    'a': '#000000', 'b': '#dee6ef', 'c': '#7b4242', 'd': '#10213a', 'e': '#f8f8f8', 'f': '#3a4a7b',
    'g': '#de9473', 'h': '#4a9452', 'i': '#73ce73', 'j': '#ffd6b5', 'k': '#ffc594', 'l': '#c54242',
    'm': '#ff635a', 'n': '#293a63'}.items()}
NEW = {k: hexrgb(v) for k, v in {
    'S': '#2f7256', 's': '#20503d', 'P': '#ece6d5', 'Q': '#ddd4bf', 'q': '#aea48c', 'Z': '#3a383e',
    'j': '#ffd6b5'}.items()}


def run_frame(key):
    """Brendan's running frame in a 15×21 box, standing on the bottom row like the walking ones."""
    l, t, r, b = RUN[key]
    blob = brendan.crop((l, t, r + 1, b + 1))
    col = DIRS.index(key[0])
    box = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    box.alpha_composite(blob, (l - col * 15, H - blob.height))
    return box


def walk_frame(img, key, gridded):
    col, pose = DIRS.index(key[0]), key[1]
    if gridded:  # Alex's sheet: frames boxed by a 1px cyan line
        return img.crop((1 + col * 16, 1 + pose * 22, 1 + col * 16 + W, 1 + pose * 22 + H))
    return img.crop((col * 15, pose * 22, col * 15 + W, pose * 22 + H))


def head_offset(walk, run, rows=11):
    """Where Brendan's head (the top `rows` rows of his walking frame) sits in the running one."""
    best = None
    for dy in range(-1, 4):
        for dx in range(-2, 3):
            miss = 0
            for y in range(rows):
                for x in range(W):
                    p = walk.getpixel((x, y))
                    if not p[3]:
                        continue
                    X, Y = x + dx, y + dy
                    q = run.getpixel((X, Y)) if 0 <= X < W and 0 <= Y < H else (0, 0, 0, 0)
                    miss += p != q
            if best is None or miss < best[0]:
                best = (miss, dx, dy)
    return best[1], best[2]


def redress(img, neck):
    """Brendan's body from the neck down in Alex's clothes."""
    px = img.load()
    rev = {v: k for k, v in B.items()}

    def edge(x, y):
        return any(not (0 <= x + dx < W and 0 <= y + dy < H) or not px[x + dx, y + dy][3]
                   for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))

    legs = neck + 4  # where the shirt ends and the trousers start (he's crouching)
    out = {}
    for y in range(neck, H):
        for x in range(W):
            p = px[x, y]
            if not p[3]:
                continue
            ch = rev.get(p[:3])
            torso = y < legs
            if ch == 'a' and not edge(x, y):
                out[(x, y)] = 'S' if torso else ('Q' if y < H - 2 else 'Z')
            elif ch in ('d', 'n'):
                out[(x, y)] = 'S' if torso else 'Q'
            elif ch in ('l', 'm'):
                out[(x, y)] = 'j' if torso else 'Z'   # gloves become hands; red shoes go dark
            elif ch in ('h', 'i', 'e', 'b'):
                out[(x, y)] = 'S' if torso else 'Z'   # the backpack and shoe trim
            elif ch == 'c' and not torso and not edge(x, y):
                out[(x, y)] = 'q'                     # Brendan's knees, in the trousers
            elif ch is None:
                out[(x, y)] = None                    # a stray pixel in Emerald's sheet
    for (x, y), ch in out.items():
        px[x, y] = (0, 0, 0, 0) if ch is None else NEW[ch] + (255,)
    # The cream band, shoulder to hip, across the shirt.
    for y in range(neck, legs):
        for x in range(W):
            if px[x, y][:3] == NEW['S'] and 6 <= x + (y - neck) <= 7:
                px[x, y] = NEW['P'] + (255,)


parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
parser.add_argument('--force', action='store_true', help='overwrite the sheet, even if edited by hand')
parser.add_argument('--preview', type=Path, help='also write walking beside running, zoomed, to this folder')
args = parser.parse_args()

frames = {}
for key in RUN:
    run = run_frame(key)
    bwalk = walk_frame(brendan, (key[0], 0), gridded=False)
    awalk = walk_frame(alex, (key[0], 0), gridded=True)
    dx, dy = head_offset(bwalk, run)
    neck = 12 + dy
    # Clear Brendan's head, then put Alex's there.
    px = run.load()
    for y in range(0, max(0, neck)):
        for x in range(W):
            px[x, y] = (0, 0, 0, 0)
    redress(run, neck)
    for y in range(12):
        for x in range(W):
            p = awalk.getpixel((x, y))
            X, Y = x + dx, y + dy
            if p[3] and 0 <= X < W and 0 <= Y < H:
                px[X, Y] = p
    frames[key] = run

if args.preview:
    Z = 9
    prev = Image.new('RGBA', (2 * 3 * 17 + 8, 3 * 23), (152, 184, 128, 255))
    for c, d in enumerate(DIRS):
        for pose in range(3):
            prev.alpha_composite(walk_frame(alex, (d, pose), True), (c * 17, pose * 23))
            prev.alpha_composite(frames[(d, pose)], (3 * 17 + 8 + c * 17, pose * 23))
    prev.resize((prev.width * Z, prev.height * Z), Image.NEAREST).save(args.preview / 'alex-run.png')
    print(f'wrote {args.preview / "alex-run.png"}')

if SHEET.exists() and not args.force:
    print(f'{SHEET} already exists (maybe with hand edits); add --force to redraw it')
else:
    sheet = Image.new('RGBA', (3 * 16 + 1, 3 * 22 + 1), (0, 255, 255, 255))
    for c, d in enumerate(DIRS):
        for pose in range(3):
            x, y = 1 + c * 16, 1 + pose * 22
            sheet.paste((0, 0, 0, 0), (x, y, x + W, y + H))
            sheet.alpha_composite(frames[(d, pose)], (x, y))
    sheet.save(SHEET)
    print(f'wrote {SHEET}')
