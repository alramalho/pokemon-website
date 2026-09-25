"""Street furniture, the Memorial, the cars and the tram."""
from PIL import Image, ImageColor

from common import EMERALD_EXTERIOR, GAME, TILE, Canvas


def sign(c: Canvas):
    """Emerald's wooden sign, with its grass made transparent."""
    grass_colours = {(0x70, 0xc0, 0xa0), (0x40, 0xb0, 0x80), (0xa0, 0xd0, 0xc0)}
    emerald = Image.open(EMERALD_EXTERIOR).convert('RGB').crop((48, 48, 64, 64))
    for y in range(TILE):
        for x in range(TILE):
            rgb = emerald.getpixel((x, y))
            if rgb not in grass_colours:
                c.dot('#%02x%02x%02x' % rgb, x, y)


def lamp(c: Canvas):
    """A Lisbon iron street lantern on a post (1×2 tiles)."""
    c.rect('line', 7, 12, 2, 17)          # post
    c.vline('line2', 7, 13, 27)           # highlight on the post
    c.rect('line', 5, 28, 6, 3)           # foot
    c.hline('line2', 6, 9, 28)
    c.rect('line', 7, 0, 2, 2)            # finial
    c.hline('line', 5, 10, 2)             # lantern cap
    c.hline('line', 4, 11, 3)
    c.outline('line', 5, 4, 6, 7)         # lantern glass in its frame
    c.rect('lamp1', 6, 5, 4, 5)
    c.vline('lamp0', 9, 5, 9)
    c.hline('line', 6, 9, 11)
    c.vline('line', 7, 5, 9)              # glazing bar


def bench(c: Canvas):
    """A wooden park bench with iron legs (2×1 tiles)."""
    for y in (2, 4):                       # back rest slats
        c.hline('wood2', 2, 29, y)
        c.hline('wood0', 2, 29, y + 1)
    for y in (8, 10):                      # seat slats
        c.hline('wood2', 1, 30, y)
        c.hline('wood1', 1, 30, y + 1)
    c.hline('wood0', 1, 30, 12)
    for x in (3, 28):                      # iron frame
        c.vline('line', x, 1, 15)
    c.hline('line', 1, 30, 7)


def card_table(c: Canvas):
    """A little table with a game of sueca on it (1×1)."""
    c.outline('line', 1, 3, 14, 8)
    c.rect('wood2', 2, 4, 12, 6)
    c.hline('wood1', 2, 13, 9)
    c.rect('line', 2, 11, 2, 5)
    c.rect('line', 12, 11, 2, 5)
    c.hline('wood0', 1, 14, 11)
    for x, y, suit in ((4, 5, '#c83838'), (8, 4, '#303040'), (10, 6, '#c83838')):
        c.rect('lime0', x, y, 3, 3)
        c.dot(suit, x + 1, y + 1)


def memorial(c: Canvas):
    """The Memorial de Odivelas (3×4 tiles), after the photo: a steep gothic gable
    with crockets and a cross, pierced by a tall pointed arch you can see through;
    below it a cornice, an arcade of four pointed arches on slender columns, and
    a heavy stone plinth."""
    W = 48
    # Cross patée on top.
    c.rect('line', 21, 0, 6, 7)
    c.rect('line', 19, 2, 10, 3)
    c.rect('mem4', 22, 1, 4, 5)
    c.rect('mem4', 20, 3, 8, 1)
    c.hline('mem5', 22, 25, 1)
    c.dot('mem2', 25, 5)

    # Gable: a steep triangle of ashlar, lit from the left, with a moulded coping.
    apex, base = 6, 33
    for y in range(apex, base + 1):
        half = round((y - apex) / (base - apex) * 21)
        x0, x1 = 24 - half - 1, 23 + half + 1
        for x in range(x0, x1 + 1):
            if x in (x0, x1) or y == apex:
                colour = 'line'
            elif x <= x0 + 2:
                colour = 'mem5' if x == x0 + 1 else 'mem4'  # left coping catches the light
            elif x >= x1 - 2:
                colour = 'mem2' if x == x1 - 1 else 'mem3'
            else:
                colour = 'mem3' if x < 24 else 'mem2'
                if y % 5 == 0:
                    colour = 'mem1' if x >= 24 else 'mem2'  # block courses
                elif (x + (y // 5) * 5) % 10 == 0:
                    colour = 'mem2' if x < 24 else 'mem1'  # joints between blocks
            c.dot(colour, x, y)
        if y % 4 == 2 and y > apex + 2:  # crockets: little stone leaves up both slopes
            c.dot('line', x0 - 1, y)
            c.dot('mem4', x0, y - 1)
            c.dot('line', x1 + 1, y)
            c.dot('mem2', x1, y - 1)

    # The tall pointed arch, open right through: you see what's behind it.
    spring, top_y, half_w = 23, 13, 7
    for y in range(top_y, base + 1):
        if y < spring:
            half = round(half_w * ((y - top_y) / (spring - top_y)) ** 0.6)
        else:
            half = half_w
        for x in range(24 - half - 2, 24 + half + 2):
            inside = 24 - half <= x <= 23 + half
            if inside:
                c.dot('clear', x, y)
            elif x < 24:
                c.dot('mem5' if x == 24 - half - 1 else 'mem1', x, y)  # archivolt: lit inner edge
            else:
                c.dot('mem1' if x == 23 + half + 1 else 'mem3', x, y)
        if y == top_y:
            c.dot('line', 24, y - 1)

    # Cornice with a row of dentils.
    c.hline('line', 1, W - 2, 34)
    c.hline('mem5', 1, W - 2, 35)
    c.hline('mem3', 1, W - 2, 36)
    for x in range(1, W - 1):
        c.dot('mem1' if x % 3 == 0 else 'mem3', x, 37)
    c.hline('line', 1, W - 2, 38)

    # Arcade: four pointed arches on slender columns with capitals and bases.
    c.rect('mem2', 3, 39, W - 6, 13)
    c.vline('line', 2, 39, 51)
    c.vline('line', W - 3, 39, 51)
    for i in range(4):
        left = 5 + i * 10
        centre = left + 4
        for y in range(40, 52):  # pointed opening, deep shadow inside
            half = min(3, round((y - 40) * 0.9))
            if half >= 0:
                c.hline('mem0' if y > 42 else 'mem1', centre - half, centre + half - 1, y)
            if y >= 44:
                c.dot('line', centre - 3, y)
        c.dot('mem5', centre - 1, 41)
    for x in (3, 13, 23, 33, 43):  # columns between the arches
        c.vline('mem5', x, 41, 51)
        c.vline('mem3', x + 1, 41, 51)
        c.hline('mem4', x - 1, x + 2, 40)  # capital
        c.hline('mem3', x - 1, x + 2, 51)  # base

    # Ledge and plinth of big ashlar blocks.
    c.hline('line', 1, W - 2, 52)
    c.hline('mem5', 1, W - 2, 53)
    c.hline('mem2', 1, W - 2, 54)
    for y in range(55, 63):
        for x in range(1, W - 1):
            colour = 'mem4' if x < 4 else 'mem3' if y < 58 else 'mem2'
            if y == 58:
                colour = 'mem1'
            elif (y < 58 and x % 12 == 6) or (y > 58 and x % 12 == 0):
                colour = 'mem1'
            elif (x * 7 + y * 3) % 23 == 0:
                colour = 'mem2'  # weathering
            c.dot(colour, x, y)
    c.hline('line', 0, W - 1, 63)
    c.vline('line', 0, 52, 63)
    c.vline('line', W - 1, 52, 63)


# The cars are cut from generated pixel art with art/cut_sprite.py and touched up by hand;
# the PNGs in art/cars/ are the originals (edit them in any pixel editor). Each model comes
# in more colours by repainting its body: the paint's light and shade are kept, the hue changes.

CARS = GAME / 'art' / 'cars'


# Paint: dark, mid, light, highlight.
REPAINT = {
    'white': ('#8a8e9c', '#c4c8d4', '#e6e8ee', '#fbfbfd'),
    'red': ('#4c1414', '#8c2424', '#c0403a', '#e87868'),
    'cream': ('#7c6c44', '#b8a878', '#dccfa0', '#f6eed4'),
    'green': ('#1e3a2a', '#2f5c40', '#4c8460', '#84b890'),
    'yellow': ('#7a5c10', '#c09020', '#e8c040', '#fae890'),
    'navy': ('#1a2440', '#2c3c64', '#48608c', '#7c94bc'),
}


def repaint(image: Image.Image, paint: str, body: str) -> Image.Image:
    """Repaint a car's body. `body` says what its paint looks like now: 'grey' (silver cars;
    the bottom rows are left alone so the grey hubcaps stay grey) or 'red'."""
    image = image.copy()
    px = image.load()
    w, h = image.size
    lum = lambda p: 0.3 * p[0] + 0.59 * p[1] + 0.11 * p[2]

    def is_paint(p):
        r, g, b, a = p
        if not a:
            return False
        if body == 'grey':
            return max(r, g, b) - min(r, g, b) < 30 and lum(p) > 95
        return r > 110 and r > g * 1.8 and r > b * 1.8

    rows = h - 7 if body == 'grey' else h
    points = [(x, y) for y in range(rows) for x in range(w) if is_paint(px[x, y])]
    lo, hi = min(lum(px[p]) for p in points), max(lum(px[p]) for p in points)
    ramp = [ImageColor.getrgb(c) for c in REPAINT[paint]]
    for p in points:
        t = (lum(px[p]) - lo) / max(1, hi - lo) * (len(ramp) - 1)
        i = min(int(t), len(ramp) - 2)
        f = t - i
        px[p] = tuple(round(ramp[i][k] * (1 - f) + ramp[i + 1][k] * f) for k in range(3)) + (255,)
    return image


def car(file: str, paint: str = None, body: str = 'grey', lift: int = 2):
    """A car from art/cars/, centred in its slot and resting `lift` pixels above the slot's
    bottom, so its wheels sit on the road next to the kerb."""
    def draw(c: Canvas):
        image = Image.open(CARS / f'{file}.png').convert('RGBA')
        if paint:
            image = repaint(image, paint, body)
        w, h = image.size
        c.image.alpha_composite(image, (c.left + (c.size[0] - w) // 2, c.top + c.size[1] - lift - h))
    return draw


def cafe_table(c: Canvas):
    """A little round café table with two chairs (1×1)."""
    c.vline('line', 1, 5, 13)
    c.hline('line', 1, 3, 9)
    c.vline('line', 14, 5, 13)
    c.hline('line', 12, 14, 9)
    for y in range(3, 8):
        half = 4 if 4 <= y <= 6 else 3
        c.hline('lime0' if y < 6 else 'lime1', 8 - half, 7 + half, y)
    c.outline('line', 4, 2, 8, 7)
    c.vline('line', 7, 9, 13)
    c.hline('line', 5, 10, 14)
    c.dot('#c83030', 6, 4)
    c.dot('wood0', 9, 4)


def tram(c: Canvas):
    """Lisbon's yellow eléctrico 28, side view facing right (5×3 tiles).
    The game flips it when it drives left."""
    L, R = 3, 76
    # Trolley pole reaching up to the (imaginary) wire.
    for i in range(13):
        c.dot('line', 30 + i * 2, 11 - i // 1 if 11 - i >= 0 else 0)
        c.dot('line', 31 + i * 2, 11 - i if 11 - i >= 0 else 0)
    # Roof.
    c.rect('tramroof1', L + 3, 12, R - L - 5, 4)
    c.hline('tramroof2', L + 3, R - 3, 12)
    c.hline('tramroof0', L + 3, R - 3, 15)
    c.outline('line', L + 2, 11, R - L - 3, 6)
    # Body.
    c.rect('tram2', L, 17, R - L + 1, 21)
    c.hline('tram3', L, R, 17)
    c.rect('tram1', L, 31, R - L + 1, 6)
    c.hline('tram0', L, R, 37)
    # Windows along the side, and the big front window.
    for x in range(L + 4, R - 14, 9):
        c.outline('line', x, 19, 7, 9)
        c.rect('glass1', x + 1, 20, 5, 7)
        c.hline('glass0', x + 1, x + 5, 20)
        c.dot('glass2', x + 1, 21)
    c.outline('line', R - 12, 19, 11, 9)
    c.rect('glass1', R - 11, 20, 9, 7)
    c.hline('glass0', R - 11, R - 3, 20)
    c.rect('glass2', R - 10, 21, 2, 2)
    # A white band under the windows, a door, the route number.
    c.hline('lime0', L, R, 29)
    c.outline('line', R - 24, 19, 8, 18)
    c.rect('tram1', R - 23, 20, 6, 16)
    c.vline('tram0', R - 20, 20, 35)
    for i, (x, y) in enumerate(((R - 10, 31), (R - 9, 31), (R - 8, 31), (R - 8, 32), (R - 9, 33), (R - 10, 34), (R - 10, 35), (R - 9, 35), (R - 8, 35))):
        c.dot('line', x, y)  # a tiny "2"
    for x, y in ((R - 6, 31), (R - 5, 31), (R - 4, 31), (R - 6, 32), (R - 4, 32), (R - 5, 33), (R - 6, 34), (R - 4, 34), (R - 6, 35), (R - 5, 35), (R - 4, 35)):
        c.dot('line', x, y)  # and an "8"
    # Outline, bumpers, wheels.
    c.vline('line', L - 1, 17, 38)
    c.vline('line', R + 1, 17, 38)
    c.hline('line', L, R, 38)
    c.rect('bumper', L - 2, 35, 3, 3)
    c.rect('bumper', R, 35, 3, 3)
    c.rect('line', L + 4, 39, R - L - 7, 3)
    for wx in (L + 10, R - 13):
        c.rect('line', wx - 3, 39, 8, 5)
        c.rect('bas2', wx - 2, 40, 6, 3)
        c.dot('bas3', wx - 1, 40)


# (name, width, height in tiles, draw)
PIECES = [
    # Cars along the street, seen side on (nose to the left)…
    ('car-surf', 4, 3, car('side-blue-surfboard')),
    ('car-silver', 4, 2, car('side-silver')),
    ('car-silver-green', 4, 2, car('side-silver', 'green')),
    ('car-punto', 4, 2, car('side-punto')),
    ('car-punto-cream', 4, 2, car('side-punto', 'cream')),
    ('car-punto-navy', 4, 2, car('side-punto', 'navy')),
    ('car-106', 4, 2, car('side-106')),
    ('car-106-white', 4, 2, car('side-106', 'white', body='red')),
    ('car-106-yellow', 4, 2, car('side-106', 'yellow', body='red')),
    # …and along the lane, seen from above (nose down).
    ('car-top-silver', 2, 3, car('top-silver', lift=3)),
    ('car-top-silver-white', 2, 3, car('top-silver', 'white', lift=3)),
    ('car-top-punto', 2, 3, car('top-punto', lift=3)),
    ('car-top-punto-red', 2, 3, car('top-punto', 'red', lift=3)),
    ('cafe-table', 1, 1, cafe_table),
    ('memorial', 3, 4, memorial),
    ('table', 1, 1, card_table),
    ('tram', 5, 3, tram),
    ('bench', 2, 1, bench),
    ('lamp', 1, 2, lamp),
    ('sign', 1, 1, sign),
]
