"""Indoors, made Lisbon: a herringbone parquet floor ("tacos em espinha", the floor of old
Lisbon flats) and an Arraiolos rug (Portugal's embroidered wool rugs: a cream field of
flowers inside a coloured border)."""
from common import TILE, Canvas

# Honey oak, a few tones so the blocks don't all match; each block's far side a shade deeper,
# a thin gap at its ends, and a glint of grain.
OAK = ['#c99052', '#d49c5e', '#bf874a', '#d8a466']
OAK_SHADE = ['#b67e44', '#c08a50', '#ab763e', '#c69256']
OAK_GAP = '#9a6536'
OAK_GRAIN = '#e3b47a'


def herringbone():
    """Blocks 4×2 laid in a herringbone that repeats every 16px, so the tile tiles. Each
    horizontal block has a vertical one tucked under its left end; the pairs repeat along
    (2, 2) and (4, -4). Returns {(x, y): (block, horizontal, along, across)} for the tile."""
    L, W = 4, 2
    cells = {}
    block = 0
    for i in range(-16, 16):
        for j in range(-16, 16):
            ox, oy = 2 * i + 4 * j, 2 * i - 4 * j
            for horizontal, (bx, by, bw, bh) in ((True, (0, 0, L, W)), (False, (0, W, W, L))):
                for dy in range(bh):
                    for dx in range(bw):
                        x, y = ox + bx + dx, oy + by + dy
                        if 0 <= x < 16 and 0 <= y < 16:
                            if (x, y) in cells:
                                raise ValueError('the herringbone overlaps itself')
                            along, across = (dx, dy) if horizontal else (dy, dx)
                            cells[(x, y)] = (block, horizontal, along, across)
                block += 1
    if len(cells) != 16 * 16:
        raise ValueError('the herringbone leaves gaps')
    return cells


def parquet(c: Canvas):
    """A 1×1 floor tile of honey-oak herringbone."""
    for (x, y), (block, horizontal, along, across) in herringbone().items():
        tone = (block * 7) % len(OAK)
        colour = OAK_SHADE[tone] if across == 1 else OAK[tone]
        if along == 0:
            colour = OAK_GAP              # the end of the block
        elif along == 2 and across == 0:
            colour = OAK_GRAIN            # a glint of grain
        c.dot(colour, x, y)


# The Arraiolos rug: cream wool, a terracotta border stitched with cream between navy lines,
# navy corner squares, and red flowers with gold hearts and green leaves across the field.
CREAM, CREAM_SHADE = '#efe2c2', '#dccb9f'
NAVY, RED, RED_DARK, GOLD, GREEN = '#2d3c63', '#b4442f', '#8a2f22', '#d9a441', '#5a7a3a'


def arraiolos(c: Canvas):
    """A 3×3 rug that stretches: corners, edges that repeat every 16px, and a middle tile
    with one flower that repeats."""
    size = 3 * TILE
    c.rect(CREAM, 0, 0, size, size)
    # The field: a flower in the middle of each middle tile.
    for tx in range(1, 2):
        for ty in range(1, 2):
            fx, fy = tx * TILE + 8, ty * TILE + 8
            for dx, dy in ((0, -2), (0, 2), (-2, 0), (2, 0)):   # four petals
                c.rect(RED, fx + dx - 1, fy + dy - 1, 2, 2)
            c.dot(RED_DARK, fx + 1, fy + 3)
            c.dot(RED_DARK, fx + 3, fy + 1)
            c.rect(GOLD, fx - 1, fy - 1, 2, 2)                    # its heart
            c.dot(GREEN, fx - 4, fy + 3)                          # leaves
            c.dot(GREEN, fx - 3, fy + 4)
            c.dot(GREEN, fx + 4, fy - 4)
            c.dot(GREEN, fx + 3, fy - 3)
    # The border, 6px deep all round: navy, cream, three rows of terracotta stitched with cream
    # every 4px, navy.
    for d, colour in ((0, NAVY), (1, CREAM_SHADE), (2, RED), (3, RED), (4, RED), (5, NAVY)):
        c.rect(colour, d, d, size - 2 * d, 1)
        c.rect(colour, d, size - 1 - d, size - 2 * d, 1)
        c.rect(colour, d, d, 1, size - 2 * d)
        c.rect(colour, size - 1 - d, d, 1, size - 2 * d)
    for i in range(6, size - 6, 4):
        for d in (3,):
            c.dot(CREAM, i + 1, d)
            c.dot(CREAM, i + 1, size - 1 - d)
            c.dot(CREAM, d, i + 1)
            c.dot(CREAM, size - 1 - d, i + 1)
    # Navy squares in the corners of the border, each with a cream stitch.
    for x, y in ((1, 1), (size - 6, 1), (1, size - 6), (size - 6, size - 6)):
        c.rect(NAVY, x, y, 5, 5)
        c.dot(GOLD, x + 2, y + 2)


# (name, width, height in tiles, draw)
PIECES = [
    ('parquet', 1, 1, parquet),
    ('arraiolos', 3, 3, arraiolos),
]
