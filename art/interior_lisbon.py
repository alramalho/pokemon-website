"""Emerald's interior sheet, on the new floor.

Emerald's furniture comes with its yellow floorboards painted in around it, so on our parquet
the bed and the table sat on patches of the old floor. This writes a copy of interior.png,
public/assets/interior-lisbon.png, in which:

  - the old floor painted in around the furniture is repainted with the parquet
    (art/pieces/parquet.png). The parquet repeats every 16px, like the tiles, so it lines up
    with the floor tiles around it. Only floor reached from the edge of each piece is touched,
    so outlines drawn in the floor's dark line colour stay.
  - the blue rug under the dining table becomes an Arraiolos: cream, terracotta and navy.

It also writes art/pieces/dining.png: that table and its chairs on a square rug, closed all
round (Emerald's runs on into the wall above). Run art/pack.py after it.

    python3 art/interior_lisbon.py
"""
from collections import deque
from pathlib import Path

from PIL import Image

GAME = Path(__file__).resolve().parents[1]
SRC = GAME / 'public' / 'assets' / 'emerald' / 'interior.png'
PARQUET = GAME / 'art' / 'pieces' / 'parquet.png'
OUT = GAME / 'public' / 'assets' / 'interior-lisbon.png'
DINING = GAME / 'art' / 'pieces' / 'dining.png'  # the table and chairs on a square rug
T = 16


def rgb(h):
    return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))


BOARDS = {rgb(c) for c in ('#907028', '#a88838', '#b0a048', '#c8c058')}  # Emerald's floorboards
LINE = rgb('#505068')  # the lines between them (also used for outlines)

# Furniture standing on the floor: [column, row, width, height] in tiles.
ON_THE_FLOOR = {
    'bed': (8, 49, 3, 2),
    'table on its rug': (8, 35, 6, 3),
    'chair by the PC': (9, 44, 1, 1),
    'doormat': (10, 32, 2, 1),
}
RUG = {rgb('#6890c0'): rgb('#efe2c2'), rgb('#88b8f0'): rgb('#b4442f'), rgb('#b8d8f8'): rgb('#2d3c63')}


def old_floor(img, x0, y0, w, h):
    """The pixels of old floor in this rectangle that can be reached from its edge."""
    px = img.load()

    def is_board(x, y):
        return px[x, y][:3] in BOARDS

    def is_floor(x, y):
        if is_board(x, y):
            return True
        if px[x, y][:3] != LINE:
            return False
        # A line pixel is floor when it lies between boards, not along a piece of furniture.
        boards = sum(1 for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))
                     if x0 <= x + dx < x0 + w and y0 <= y + dy < y0 + h and is_board(x + dx, y + dy))
        return boards >= 2

    seen, queue = set(), deque()
    for x in range(x0, x0 + w):
        for y in (y0, y0 + h - 1):
            queue.append((x, y))
    for y in range(y0, y0 + h):
        for x in (x0, x0 + w - 1):
            queue.append((x, y))
    while queue:
        x, y = queue.popleft()
        if (x, y) in seen or not (x0 <= x < x0 + w and y0 <= y < y0 + h) or not is_floor(x, y):
            continue
        seen.add((x, y))
        queue.extend(((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)))
    return seen


def main():
    img = Image.open(SRC).convert('RGBA')
    parquet = Image.open(PARQUET).convert('RGBA')
    px, pq = img.load(), parquet.load()
    for name, (c, r, w, h) in ON_THE_FLOOR.items():
        x0, y0 = c * T, r * T
        floor = old_floor(img, x0, y0, w * T, h * T)
        for x, y in floor:
            px[x, y] = pq[x % T, y % T]
        print(f'{name}: {len(floor)} pixels of old floor repainted')
    c, r, w, h = ON_THE_FLOOR['table on its rug']
    for y in range(r * T, (r + h) * T):
        for x in range(c * T, (c + w) * T):
            if px[x, y][:3] in RUG:
                px[x, y] = RUG[px[x, y][:3]] + (255,)
    img.save(OUT)
    print(f'wrote {OUT}')
    dining(img.crop((c * T, r * T, (c + w) * T, (r + h) * T)), parquet).save(DINING)
    print(f'wrote {DINING} (run art/pack.py to put it in the sheet)')


def dining(stamp, parquet):
    """The table and chairs on a square rug. Emerald's rug is a wide strip that runs on into the
    wall above, with no top border; this one is as tall as it is wide, closed all round with its
    bottom border, and the furniture sits in its middle."""
    size = stamp.width
    out = Image.new('RGBA', (size, size))
    sp, op, pq = stamp.load(), out.load(), parquet.load()
    border = stamp.height - 8  # the bottom border: cream, line, cream, line, cream, then floor
    for y in range(size):
        # The bottom border upside down, then the plain middle, then the bottom border.
        sy = border + 7 - y if y < 8 else border - 8 if y < size - 8 else border + y - (size - 8)
        for x in range(size):
            floor = not (3 <= x < size - 3 and 3 <= y < size - 3)
            op[x, y] = pq[x % T, y % T] if floor else sp[x, sy]
    # The furniture: everything on the old rug that isn't rug, moved down to the middle.
    wool = set(RUG.values())
    rows = [y for y in range(border) for x in range(8, size - 8) if sp[x, y][:3] not in wool]
    top, bottom = min(rows), max(rows)
    dy = (size - (bottom - top + 1)) // 2 - top
    for y in range(top, bottom + 1):
        for x in range(8, size - 8):
            if sp[x, y][:3] not in wool:
                op[x, y + dy] = sp[x, y]
    return out


if __name__ == '__main__':
    main()
