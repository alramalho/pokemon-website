"""Alex's bag, for the BAG screen: a black nylon hip bag, after the photo. A front pocket held by
a strap with a little gold button and a clip, mesh either side of it, zipped pockets at the ends,
a zip across the top with a cord on its pull, and the waist strap with its buckle."""
import math

from common import Canvas

OUT = '#141418'
DARK, BODY, LIT, HIGH, SHINE = '#22222a', '#30303a', '#42424c', '#5a5a66', '#787886'
STITCH = '#62626e'
TEETH, METAL = '#9a9aa6', '#c4c4ce'
GOLD, GOLD_DARK = '#e8c050', '#a07c28'


def rounded(c: Canvas, colour: str, x0: int, y0: int, x1: int, y1: int, r: int):
    """Fill a rectangle with rounded corners."""
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            dx = max(x0 + r - x, 0, x - (x1 - r))
            dy = max(y0 + r - y, 0, y - (y1 - r))
            if dx * dx + dy * dy <= r * r + r:
                c.dot(colour, x, y)


def edge(c: Canvas, colour: str, x0: int, y0: int, x1: int, y1: int, r: int):
    """The outline of a rounded rectangle."""
    inside = set()
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            dx = max(x0 + r - x, 0, x - (x1 - r))
            dy = max(y0 + r - y, 0, y - (y1 - r))
            if dx * dx + dy * dy <= r * r + r:
                inside.add((x, y))
    for x, y in inside:
        if any((x + dx, y + dy) not in inside for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
            c.dot(colour, x, y)


def hip_bag(c: Canvas):
    # Its shadow, on the BAG screen's pale yellow.
    for y in range(50, 57):
        for x in range(4, 60):
            if ((x - 32) / 28) ** 2 + ((y - 53) / 3.5) ** 2 <= 1:
                c.dot('#e0cc88', x, y)
    # The waist strap, behind the bag, out to either side; the buckle on the right.
    for x0, x1 in ((0, 8), (55, 63)):
        c.rect(DARK, x0, 30, x1 - x0 + 1, 6)
        c.hline(LIT, x0, x1, 30)
        c.hline(OUT, x0, x1, 35)
        for x in range(x0 + 1, x1, 3):
            c.dot(BODY, x, 33)                                             # the webbing's weave
    rounded(c, OUT, 56, 26, 63, 39, 2)
    rounded(c, DARK, 57, 27, 62, 38, 1)
    c.vline(HIGH, 57, 28, 37)
    c.rect(OUT, 59, 30, 2, 6)

    # The body: the top seen from above, the front facing us.
    rounded(c, OUT, 5, 12, 56, 52, 9)
    rounded(c, BODY, 6, 13, 55, 51, 8)
    rounded(c, LIT, 8, 13, 53, 19, 5)                                      # the top
    c.hline(HIGH, 12, 49, 13)
    for x in range(10, 52, 5):
        c.vline(DARK, x, 22, 49)                                           # folds in the nylon
    c.hline(DARK, 7, 54, 20)                                               # where the top turns down

    # The zip across the top, and its pull with a cord.
    for x in range(11, 51):
        c.dot(TEETH if x % 2 else DARK, x, 16)
    c.rect(METAL, 49, 15, 3, 3)
    c.dot(SHINE, 49, 15)
    for y in range(18, 26):
        c.dot(TEETH, 52 + (y % 3 == 0), y)                                 # the cord, hanging
    c.dot(TEETH, 51, 26)

    # The pockets at the ends, zipped round their tops.
    for x0, x1 in ((8, 18), (44, 53)):
        rounded(c, OUT, x0, 23, x1, 49, 3)
        rounded(c, BODY, x0 + 1, 24, x1 - 1, 48, 2)
        c.hline(LIT, x0 + 2, x1 - 2, 24)
        for x in range(x0 + 2, x1 - 1):
            c.dot(TEETH if x % 2 else DARK, x, 26)

    # The front pocket: a lighter panel, stitched round, mesh either side of the strap.
    rounded(c, OUT, 19, 21, 44, 51, 4)
    rounded(c, LIT, 20, 22, 43, 50, 3)
    for y in range(23, 50):
        c.dot(BODY, 43, y)
    c.hline(HIGH, 22, 41, 22)
    for x in range(22, 42, 2):
        c.dot(STITCH, x, 48)
    for y in range(25, 47, 2):
        c.dot(STITCH, 21, y)
        c.dot(STITCH, 42, y)
    for x0 in (22, 36):                                                    # mesh panels
        for y in range(25, 34):
            for x in range(x0, x0 + 6):
                c.dot(DARK if (x + y) % 2 else BODY, x, y)
    c.hline(OUT, 22, 41, 34)

    # The strap down the front, its gold button, and the clip.
    c.rect(OUT, 28, 18, 8, 19)
    c.rect(DARK, 29, 18, 6, 18)
    c.vline(HIGH, 29, 18, 35)
    for y in range(20, 35, 3):
        c.hline(BODY, 30, 34, y)                                           # the webbing's weave
    for y in range(23, 30):
        for x in range(28, 37):
            d = math.hypot(x - 31.5, y - 26)
            if d <= 3.2:
                c.dot(OUT if d > 2.5 else GOLD if x + y < 58 else GOLD_DARK, x, y)
    c.dot('#fff4c0', 30, 25)
    rounded(c, OUT, 26, 36, 37, 45, 2)                                     # the clip
    rounded(c, DARK, 27, 37, 36, 44, 1)
    c.hline(HIGH, 28, 35, 37)
    c.rect(OUT, 30, 39, 4, 3)
    c.hline(LIT, 30, 33, 39)
    c.rect(OUT, 29, 45, 6, 3)                                              # its tongue, going under
    c.rect(DARK, 30, 45, 4, 2)


# (name, width, height in tiles, draw)
PIECES = [
    ('hip-bag', 4, 4, hip_bag),
]
