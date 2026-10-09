"""The arts studio: an experimental room, messy on purpose. An easel, a paint table, a classical
guitar, a desk of electronics, boxes of everything, bunting, paint on the floor, and the stairs to
the floor below roped off for now.

Two of the pictures are Alex's own watercolours (art/paintings/): the raccoon on the easel,
averaged down from the painting, and the lantern framed on the wall, redrawn in pixels. Each has
an empty version, for once it's been taken."""
import math
import sys
from itertools import pairwise

from PIL import Image, ImageColor, ImageEnhance

from common import GAME, Canvas, outline_edges

sys.path.insert(0, str(GAME / 'art'))
from paintings import MINI, framed  # noqa: E402  (art/paintings.py: how each painting is cropped)
from interior import parquet

LINE = 'line'
PINE = ('#8a5a32', '#b07a48', '#d0a068', '#e8c890')        # easel, stool, paint table
WOOD = ('#5a3a26', '#7a5038', '#9a6a48', '#b88660')        # shelves, frames, desks
CANVAS = ('#c8c2b0', '#e6e0d0', '#f8f6ee')
CORK = ('#9a6a38', '#b8844c', '#d4a468')
METAL = ('#606070', '#9090a0', '#c0c0cc', '#e4e4ec')
DARK = ('#22222e', '#34344a', '#4c4c64', '#68687e')         # synth, camera, robot eyes
CLAY = ('#8a4428', '#b8643e', '#d88a5e', '#f0b088')
CARD = ('#a07848', '#c49a62', '#dcb880', '#ecd4a4')         # cardboard
LEAF = ('#1e5a3a', '#2e7a4a', '#48a060', '#78c880')
GLASS = ('#88a8c0', '#b8d4e4', '#e0f0f8')
PAINT = {
    'red': '#d84040', 'blue': '#3c6cd0', 'yellow': '#f0c030', 'green': '#48a058',
    'pink': '#e070a0', 'teal': '#30a8b0', 'purple': '#8050b0', 'orange': '#f08030',
    'white': '#f8f8f8', 'black': '#2a2a34',
}


# --- helpers -------------------------------------------------------------------------------

def ellipse(c: Canvas, colour: str, cx: float, cy: float, rx: float, ry: float):
    for y in range(math.floor(cy - ry), math.ceil(cy + ry) + 1):
        for x in range(math.floor(cx - rx), math.ceil(cx + rx) + 1):
            if ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1:
                c.dot(colour, x, y)


def line(c: Canvas, colour: str, x0: float, y0: float, x1: float, y1: float, width: int = 1):
    steps = int(max(abs(x1 - x0), abs(y1 - y0))) + 1
    for i in range(steps + 1):
        t = i / steps
        x, y = round(x0 + (x1 - x0) * t), round(y0 + (y1 - y0) * t)
        for k in range(width):
            c.dot(colour, x + k, y)


def box3(c: Canvas, ramp: tuple, x: int, y: int, w: int, h: int):
    """A filled block lit from the top-left: light top row and left column, dark right and bottom."""
    dark, mid, light = ramp[0], ramp[1], ramp[2]
    c.rect(mid, x, y, w, h)
    c.hline(light, x, x + w - 1, y)
    c.vline(light, x, y, y + h - 1)
    c.hline(dark, x, x + w - 1, y + h - 1)
    c.vline(dark, x + w - 1, y, y + h - 1)


def outline_all(c: Canvas, w: int, h: int):
    """Outline everything drawn so far wherever it meets the transparent background."""
    px = c.image.load()
    colours = {px[c.left + x, c.top + y][:3] for y in range(h) for x in range(w) if px[c.left + x, c.top + y][3]}
    outline_edges(c, w, h, LINE, {'#%02x%02x%02x' % rgb for rgb in colours})


PAPER = '#f8f6ee'


def lantern_mini() -> Image.Image:
    """The lantern watercolour, 16×24, redrawn in pixels: a pagoda lantern glowing orange,
    hanging from a bare branch with red leaves, on a wash of yellow."""
    image = Image.new('RGBA', (16, 24), PAPER)
    c = Canvas(image, 0, 0, image.size)
    ellipse(c, '#f6e6a8', 10, 9, 5, 8)                                    # the yellow wash
    ellipse(c, '#f6e6a8', 4, 19, 4, 3)
    ellipse(c, '#f4d488', 5, 13, 4.5, 4.5)                                # the glow round the lantern
    for (x0, y0), (x1, y1) in pairwise(((13, 0), (12, 6), (11, 12), (10, 17), (8, 23))):
        line(c, '#8a6448', x0, y0, x1, y1, 2)                             # the trunk
        line(c, '#5a4030', x0 + 1, y0, x1 + 1, y1)
    line(c, '#5a4030', 11, 3, 8, 3)                                       # the bough, and twigs
    line(c, '#5a4030', 8, 3, 3, 5)
    line(c, '#5a4030', 8, 3, 8, 1)
    line(c, '#5a4030', 3, 5, 1, 3)
    line(c, '#5a4030', 3, 5, 1, 7)
    line(c, '#5a4030', 11, 16, 14, 14)
    line(c, '#5a4030', 9, 20, 5, 21)
    for x, y in ((8, 0), (9, 1), (7, 1), (1, 2), (0, 4), (2, 3), (0, 7), (1, 8), (14, 13), (15, 14), (13, 13),
                 (4, 20), (5, 22), (6, 20), (13, 9), (14, 11), (3, 23), (12, 20), (6, 2)):
        c.dot('#8a2838', x, y)                                            # red leaves, falling
    c.dot('#2a2a34', 5, 5)                                                # the hook
    c.hline('#4a5560', 4, 6, 6)                                           # the roof, its eaves turned up
    c.hline('#4a5560', 2, 8, 7)
    c.dot('#4a5560', 0, 7)
    c.dot('#4a5560', 10, 7)
    c.hline('#75808c', 1, 9, 8)
    c.hline('#4a5560', 2, 8, 9)
    for y, colour in ((10, '#d87820'), (11, '#f0a030'), (12, '#f0a030'), (13, '#f0c860'), (14, '#f0c860'), (15, '#f0c860')):
        c.hline(colour, 2, 8, y)                                          # the glowing paper
    for x in (2, 5, 8):
        c.vline('#2a2a34', x, 10, 15)
    c.hline('#75808c', 1, 9, 16)                                          # the base
    c.hline('#4a5560', 2, 8, 17)
    c.dot('#2a2a34', 3, 18)
    c.dot('#2a2a34', 7, 18)
    return image


def raccoon_mini() -> Image.Image:
    """The raccoon watercolour at 20×28: the painting averaged down (each pixel the mean of the
    patch of painting it covers), the paper made one clean off-white and the colours lifted a
    little so they hold up when this small."""
    image = framed('raccoon').resize(MINI['raccoon']['size'], Image.BOX)
    image = ImageEnhance.Color(image).enhance(1.25)
    paper = ImageColor.getrgb(PAPER)
    for y in range(image.height):
        for x in range(image.width):
            r, g, b = image.getpixel((x, y))
            if min(r, g, b) > 175 and max(r, g, b) - min(r, g, b) < 28:
                image.putpixel((x, y), paper)
    return image.convert('RGBA')


MINIS = {'raccoon': raccoon_mini, 'lantern': lambda: lantern_mini()}


def splat(c: Canvas, colour: str, cx: int, cy: int, r: int, seed: int):
    """A blob of paint with a few drops flicked around it."""
    for y in range(cy - r - 2, cy + r + 3):
        for x in range(cx - r - 2, cx + r + 3):
            d = math.hypot(x - cx, y - cy)
            wobble = ((x * 92821) ^ (y * 68917) ^ seed) % 7 / 7
            if d <= r - 0.3 + wobble:
                c.dot(colour, x, y)
    for k in range(4):
        a = (seed * 37 + k * 97) % 360 * math.pi / 180
        dist = r + 2 + (seed + k) % 3
        c.dot(colour, round(cx + math.cos(a) * dist), round(cy + math.sin(a) * dist))


# --- on the walls --------------------------------------------------------------------------

# Where each little painting sits inside its piece, in pixels: (x, y). The game needs it too, to
# lift the painting off exactly where it is (src/paintings.ts).
LANTERN_AT = (8, 3)
RACCOON_AT = (6, 2)


def lantern_frame(c: Canvas, painting: bool = True):
    """2×2 on the wall: the lantern watercolour in a wooden frame (or the frame left empty)."""
    x, y, w, h = 6, 1, 20, 28
    c.rect(WOOD[2], x, y, w, h)
    c.hline(WOOD[3], x, x + w - 1, y + 1)
    c.vline(WOOD[1], x + w - 2, y + 1, y + h - 2)                        # shade on the frame
    c.hline(WOOD[1], x + 1, x + w - 2, y + h - 2)
    if painting:
        c.paste(lantern_mini(), *LANTERN_AT)
    else:
        c.rect(CANVAS[1], *LANTERN_AT, 16, 24)                            # the backing board
        c.hline(CANVAS[0], LANTERN_AT[0], LANTERN_AT[0] + 15, LANTERN_AT[1])
    c.outline(LINE, x, y, w, h)


def corkboard(c: Canvas):
    """2×2 on the wall: a corkboard crowded with sketches, a photo, notes and paint swatches."""
    x0, y0, w, h = 1, 3, 30, 22
    c.rect(WOOD[2], x0, y0, w, h)
    c.rect(CORK[1], x0 + 1, y0 + 1, w - 2, h - 2)
    for i in range(60):                                                   # cork speckle
        sx, sy = x0 + 2 + (i * 7) % (w - 4), y0 + 2 + (i * 11) % (h - 4)
        c.dot(CORK[0] if i % 3 else CORK[2], sx, sy)
    # A sketch on white paper: a few pencil lines and a circle.
    c.rect(CANVAS[2], 3, 5, 9, 10)
    c.hline(CANVAS[0], 3, 11, 14)
    line(c, METAL[0], 4, 12, 7, 8)
    line(c, METAL[0], 7, 8, 10, 11)
    c.dot(METAL[1], 6, 7)
    c.dot(METAL[1], 9, 7)
    # A photo: a blue sky over green.
    c.rect(CANVAS[2], 13, 4, 8, 9)
    c.rect('#70b8f0', 14, 5, 6, 4)
    c.rect(LEAF[2], 14, 9, 6, 2)
    c.dot(PAINT['yellow'], 18, 6)
    # A sticky note, a bit crooked.
    c.rect('#f8e070', 23, 6, 6, 6)
    c.dot('#d8c050', 28, 11)
    c.hline('#a89040', 24, 27, 8)
    c.hline('#a89040', 24, 26, 10)
    # Paint swatches in a row.
    for i, colour in enumerate(('red', 'orange', 'yellow', 'green', 'teal', 'blue', 'purple')):
        c.rect(PAINT[colour], 4 + i * 2, 17, 2, 3)
    c.hline(CANVAS[2], 4, 17, 20)
    # A torn page of a little drawing: a sun.
    c.rect(CANVAS[2], 20, 14, 8, 8)
    ellipse(c, PAINT['orange'], 24, 18, 2, 2)
    for dx, dy in ((0, -3), (0, 3), (-3, 0), (3, 0)):
        c.dot(PAINT['orange'], 23 + dx, 17 + dy)
    # Pins.
    for px, py, colour in ((7, 5, 'red'), (17, 4, 'blue'), (25, 6, 'green'), (10, 17, 'pink'), (23, 14, 'red')):
        c.dot(PAINT[colour], px, py)
    c.outline(LINE, x0, y0, w, h)


def shelf(c: Canvas):
    """2×2 on the wall: two planks of jars, books, a cactus, spray cans and a trailing plant."""
    # Planks.
    for y in (12, 26):
        c.hline(WOOD[3], 0, 31, y)
        c.hline(WOOD[1], 0, 31, y + 1)
        c.hline(LINE, 0, 31, y + 2)
        c.dot(WOOD[0], 2, y + 3)
        c.dot(WOOD[0], 29, y + 3)                                         # brackets
        c.dot(WOOD[0], 2, y + 4)
        c.dot(WOOD[0], 29, y + 4)
    # Top: a jar of brushes, leaning books, a cactus, a trailing plant.
    c.rect(GLASS[1], 2, 6, 5, 6)
    c.vline(GLASS[2], 2, 6, 11)
    c.vline(GLASS[0], 6, 6, 11)
    for bx, tip in ((3, 'red'), (4, 'blue'), (5, 'yellow')):
        c.vline(WOOD[2], bx, 2, 7)
        c.dot(PAINT[tip], bx, 1 + (bx % 2))
    for i, colour in enumerate(('#c04848', '#4868b8', '#e0b040', '#5a9a58')):
        c.rect(colour, 9 + i * 2, 4 + (i % 2), 2, 8 - (i % 2))
        c.dot(CANVAS[2], 9 + i * 2, 6 + (i % 2))
    line(c, '#9858a8', 17, 5, 19, 11, 2)                                  # one book fallen over
    c.rect(CLAY[1], 21, 8, 4, 4)                                          # cactus in a pot
    c.hline(CLAY[2], 21, 24, 8)
    c.rect(LEAF[2], 22, 4, 2, 4)
    c.dot(LEAF[3], 22, 4)
    c.dot(LEAF[1], 24, 5)
    c.rect(CANVAS[1], 26, 8, 5, 4)                                        # a pot, and its plant…
    for i, (lx, ly) in enumerate(((26, 6), (28, 5), (30, 7), (27, 13), (29, 14), (28, 16), (30, 17), (29, 19), (27, 15))):
        c.dot(LEAF[2 + i % 2], lx, ly)
        c.dot(LEAF[1], lx + 1, ly)
    # Bottom: spray cans, a stack of sketchbooks, a little clay head.
    for i, colour in enumerate(('red', 'teal', 'yellow')):
        x = 2 + i * 4
        c.rect(PAINT[colour], x, 19, 3, 7)
        c.hline(METAL[2], x, x + 2, 18)
        c.dot(METAL[1], x + 1, 17)
        c.vline(PAINT['white'], x, 20, 24)
    for i, colour in enumerate(('#3a3a48', '#7a3030', '#e8e0c8', '#305a48')):
        c.rect(colour, 14 + (i % 2), 22 - i * 2 + 2, 9, 2)
    ellipse(c, CLAY[2], 27, 22, 3, 3)                                     # a clay head
    c.rect(CLAY[1], 25, 24, 5, 2)
    c.dot(CLAY[0], 26, 21)
    c.dot(CLAY[0], 28, 21)
    outline_all(c, 32, 32)


def stairs_closed(c: Canvas):
    """3×2, over the stairs down: two brass posts, a red rope between them, and a sign."""
    brass = ('#a07020', '#d8a840', '#f8e080')
    for x in (3, 43):
        c.rect(brass[1], x, 19, 2, 11)
        c.vline(brass[2], x, 19, 29)
        ellipse(c, brass[1], x + 1, 18, 2, 2)
        c.dot(brass[2], x, 17)
        c.rect(brass[0], x - 1, 29, 4, 2)
        c.hline(brass[1], x - 1, x + 2, 29)
    for x in range(5, 43):                                                # the rope sags
        t = (x - 24) / 19
        y = round(19 + 5 * (1 - t * t))
        c.dot('#b02838', x, y)
        c.dot('#e04858', x, y - 1)
    # The sign: a little tattoo flash card, a heart with a banner across it.
    c.rect(CANVAS[2], 18, 22, 12, 9)
    for dx, dy in ((2, 0), (3, 0), (5, 0), (6, 0)):
        c.dot(PAINT['red'], 19 + dx, 23 + dy)
    c.rect(PAINT['red'], 20, 24, 8, 2)
    c.rect(PAINT['red'], 21, 26, 6, 1)
    c.rect(PAINT['red'], 22, 27, 4, 1)
    c.rect(PAINT['red'], 23, 28, 2, 1)
    c.hline('#305a98', 19, 28, 25)
    c.dot('#d02838', 21, 24)
    outline_all(c, 48, 32)


# --- on the floor --------------------------------------------------------------------------

def easel(c: Canvas, painting: bool = True):
    """2×3: a wooden easel holding the raccoon watercolour (or a blank canvas)."""
    dark, mid, light, pale = PINE
    c.rect(mid, 15, 0, 2, 44)                                             # the mast, behind
    c.vline(dark, 16, 0, 44)
    line(c, dark, 16, 33, 16, 46)                                         # back leg
    # The canvas: the picture fills it, edge to edge, so it can lift off whole.
    c.rect(CANVAS[2], 5, 1, 22, 30)
    if painting:
        c.paste(raccoon_mini(), *RACCOON_AT)
    else:
        c.vline(CANVAS[1], 25, 2, 29)
        c.hline(CANVAS[1], 6, 25, 29)
    c.rect(mid, 14, 0, 4, 2)                                              # the clamp on top
    c.hline(light, 14, 17, 0)
    # The ledge it stands on, with drips of paint.
    c.rect(mid, 4, 31, 24, 3)
    c.hline(pale, 4, 27, 31)
    c.hline(dark, 4, 27, 33)
    for x, colour in ((8, 'red'), (13, 'blue'), (22, 'yellow')):
        c.dot(PAINT[colour], x, 32)
        c.dot(PAINT[colour], x, 34)
    # Front legs, splayed, and a crossbar.
    line(c, mid, 10, 34, 5, 47, 2)
    line(c, mid, 20, 34, 25, 47, 2)
    line(c, dark, 11, 35, 6, 47)
    line(c, dark, 21, 35, 26, 47)
    c.hline(dark, 8, 23, 41)
    outline_all(c, 32, 48)


def paint_table(c: Canvas):
    """3×2: a pine table buried in painting things."""
    dark, mid, light, pale = PINE
    c.rect(light, 0, 6, 48, 15)                                           # the top
    c.hline(pale, 0, 47, 6)
    for x in range(0, 48, 6):
        c.vline(mid, x + 5, 7, 20)                                        # boards
    c.rect(mid, 0, 21, 48, 3)                                             # the front edge
    c.hline(dark, 0, 47, 23)
    for x in (1, 43):
        c.rect(mid, x, 24, 4, 8)
        c.vline(dark, x + 3, 24, 31)
    # Stains soaked into the wood, and a drip down the front.
    for x, y, colour in ((10, 18, 'blue'), (30, 9, 'pink'), (44, 18, 'teal')):
        c.dot(PAINT[colour], x, y)
        c.dot(PAINT[colour], x + 1, y)
    c.vline(PAINT['red'], 40, 21, 26)
    c.dot(PAINT['red'], 40, 28)
    # A jar of brushes.
    c.rect(GLASS[1], 3, 9, 6, 9)
    c.vline(GLASS[2], 3, 9, 17)
    c.vline(GLASS[0], 8, 9, 17)
    c.rect('#a8c8d8', 4, 13, 4, 4)                                        # murky water
    for bx, top, tip in ((4, 1, 'red'), (5, 3, 'blue'), (6, 0, 'yellow'), (7, 2, 'green')):
        c.vline(WOOD[2], bx, top + 2, 10)
        c.rect(PAINT[tip], bx, top, 1, 2)
    # The palette, its paints and a brush lying across it.
    ellipse(c, CANVAS[2], 19, 15, 7, 4)
    c.dot(light, 22, 16)                                                  # thumb hole
    for x, y, colour in ((14, 14, 'red'), (16, 12, 'yellow'), (19, 12, 'blue'), (22, 13, 'green'), (15, 17, 'white'), (19, 17, 'purple')):
        c.rect(PAINT[colour], x, y, 2, 2)
    line(c, WOOD[1], 13, 19, 25, 11)
    c.dot(PAINT['orange'], 25, 11)
    # Sheets of paper with colour tests, and squashed tubes of paint.
    c.rect(CANVAS[2], 27, 7, 12, 7)
    for i, colour in enumerate(('red', 'orange', 'yellow', 'teal')):
        c.rect(PAINT[colour], 28 + i * 3, 9, 2, 3)
    for i, colour in enumerate(('blue', 'red', 'yellow')):
        y = 15 + i * 2
        c.rect(METAL[2], 29, y, 6, 2)
        c.rect(PAINT[colour], 29, y, 3, 2)
        c.dot(DARK[0], 35, y)
    # A tin of red paint, open, dripping.
    c.rect(METAL[1], 38, 9, 7, 9)
    c.vline(METAL[2], 38, 9, 17)
    c.vline(METAL[0], 44, 9, 17)
    ellipse(c, PAINT['red'], 41.5, 9, 3.5, 2)
    c.vline(PAINT['red'], 40, 10, 13)
    outline_all(c, 48, 32)


def canvases(c: Canvas):
    """1×2: canvases leaning on the wall, the front one an abstract in blue and yellow."""
    c.rect(CANVAS[1], 1, 1, 13, 24)                                       # one turned round
    c.rect(WOOD[3], 2, 2, 11, 22)
    c.rect(CANVAS[1], 4, 4, 7, 18)
    line(c, WOOD[2], 4, 4, 10, 21)
    c.rect('#3c6cd0', 2, 9, 13, 22)                                       # and one facing out
    c.rect('#70a0e8', 3, 10, 6, 6)
    ellipse(c, PAINT['yellow'], 10, 15, 3, 3)
    c.rect(PAINT['teal'], 3, 22, 11, 3)
    line(c, PAINT['white'], 3, 27, 13, 19)
    c.rect(PAINT['pink'], 5, 25, 3, 3)
    c.vline('#28489a', 14, 9, 30)
    c.hline('#28489a', 2, 14, 30)
    outline_all(c, 16, 32)


def guitar(c: Canvas):
    """1×2: a classical guitar standing against the wall: a broad figure-of-eight body in pale
    spruce, a rosette round the sound hole, a tied bridge and a slotted head."""
    top = ('#c89a58', '#e0bc78', '#f0d8a0', '#faecc8')
    ellipse(c, top[1], 8, 26, 6.6, 5.6)                                   # lower bout
    ellipse(c, top[1], 8, 18.5, 5.2, 4.6)                                 # upper bout
    c.rect(top[1], 3, 19, 10, 5)                                          # the waist between them
    ellipse(c, top[2], 6.5, 17.5, 2.6, 2.4)                               # light on the top
    ellipse(c, top[2], 6, 24.5, 3.2, 2.8)
    c.dot(top[3], 5, 16)
    c.vline(top[0], 13, 21, 24)                                           # shade down the right
    c.vline(top[0], 14, 24, 28)
    ellipse(c, '#7a5a3a', 8, 20, 2.6, 2.6)                                # the rosette, a ring of
    for i, (x, y) in enumerate(((6, 18), (10, 18), (6, 22), (10, 22), (8, 17), (8, 23), (5, 20), (11, 20))):
        c.dot('#3a6a4a' if i % 2 else '#e8d8b0', x, y)                    # wood mosaic…
    ellipse(c, DARK[0], 8, 20, 1.6, 1.6)                                  # …round the sound hole
    c.rect('#4a2e1e', 5, 27, 7, 2)                                        # the bridge
    c.hline('#e8e0d0', 6, 10, 27)                                         # strings tied over it
    c.rect('#3a2a20', 7, 4, 2, 12)                                        # the fingerboard
    c.vline('#5a3a26', 6, 5, 15)
    c.vline('#5a3a26', 9, 5, 15)
    c.hline(METAL[3], 7, 8, 8)                                            # frets catching the light
    c.hline(METAL[3], 7, 8, 12)
    c.vline('#e8e0d0', 8, 4, 27)                                          # the strings
    c.rect('#7a5038', 5, 0, 6, 4)                                         # the slotted head
    c.vline(DARK[0], 7, 1, 2)
    c.vline(DARK[0], 8, 1, 2)
    for y in (1, 2):
        c.dot('#f0e8d8', 4, y)                                            # tuning pegs
        c.dot('#f0e8d8', 11, y)
    outline_all(c, 16, 32)


def camera(c: Canvas):
    """1×2: a camera on a tripod."""
    c.rect(DARK[1], 2, 4, 12, 8)                                          # the body
    c.hline(DARK[3], 2, 13, 4)
    c.rect(DARK[2], 4, 2, 4, 2)                                           # the viewfinder hump
    c.dot(PAINT['red'], 12, 5)
    ellipse(c, DARK[0], 8, 8.5, 3, 3)                                     # the lens
    ellipse(c, '#4878a8', 8, 8.5, 1.8, 1.8)
    c.dot('#b0d8f8', 7, 7)
    c.rect(METAL[0], 7, 12, 3, 2)                                         # the head
    line(c, METAL[1], 7, 14, 2, 30)                                       # legs
    line(c, METAL[1], 9, 14, 14, 30)
    line(c, METAL[0], 8, 14, 8, 28)
    outline_all(c, 16, 32)


def tinker_desk(c: Canvas):
    """2×2: a desk of electronics: a laptop, a circuit board, and a little robot half built."""
    dark, mid, light = WOOD[0], WOOD[1], WOOD[2]
    c.rect(light, 0, 12, 32, 9)
    c.rect(mid, 0, 21, 32, 3)
    c.hline(dark, 0, 31, 23)
    for x in (1, 27):
        c.rect(mid, x, 24, 4, 8)
        c.vline(dark, x + 3, 24, 31)
    # The laptop.
    c.rect(DARK[1], 11, 2, 13, 9)
    c.rect('#20304a', 12, 3, 11, 7)
    for i, colour in enumerate(('#58d8a0', '#f0c030', '#58d8a0', '#e070a0')):
        c.hline(colour, 13 + (i % 2) * 2, 13 + (i % 2) * 2 + 3 + i, 4 + i)
    c.rect(METAL[2], 10, 11, 15, 3)
    c.hline(METAL[1], 10, 24, 13)
    # The robot: a box head with round eyes, an antenna.
    c.rect(METAL[2], 2, 4, 7, 6)
    c.rect(METAL[1], 3, 10, 5, 5)
    c.vline(METAL[3], 2, 4, 9)
    c.dot(DARK[0], 4, 6)
    c.dot(DARK[0], 7, 6)
    c.dot('#58d8a0', 4, 6)
    c.hline(DARK[1], 4, 7, 8)
    c.vline(METAL[0], 5, 1, 3)
    c.dot(PAINT['red'], 5, 0)
    # A green circuit board, and a coil of red and blue wire.
    c.rect('#2e7a4a', 25, 14, 6, 5)
    c.rect(DARK[0], 26, 15, 2, 2)
    c.dot(PAINT['yellow'], 29, 17)
    c.dot(METAL[3], 29, 15)
    for x, y, colour in ((14, 16, 'red'), (15, 17, 'red'), (17, 17, 'red'), (18, 16, 'blue'), (19, 17, 'blue'), (21, 16, 'blue')):
        c.dot(PAINT[colour], x, y)
    outline_all(c, 32, 32)


def boxes(c: Canvas):
    """2×2: cardboard boxes, stacked and spilling: yarn, rolls of paper, a skateboard wheel."""
    dark, mid, light, pale = CARD
    box3(c, (dark, mid, light), 1, 14, 16, 17)                           # bottom left
    c.hline(dark, 1, 16, 18)
    box3(c, (dark, mid, light), 16, 17, 15, 14)                          # bottom right, open
    c.rect(dark, 17, 18, 13, 3)
    ellipse(c, PAINT['teal'], 20, 17, 3, 3)                              # a ball of yarn
    c.dot('#80d8e0', 19, 16)
    c.rect(CANVAS[2], 24, 9, 3, 11)                                       # a roll of paper
    c.hline(CANVAS[0], 24, 26, 9)
    c.rect(CANVAS[1], 27, 12, 2, 8)
    box3(c, (dark, mid, light), 3, 2, 12, 12)                            # one on top
    c.hline(pale, 3, 14, 7)                                               # tape
    c.rect(PAINT['white'], 6, 9, 6, 3)                                    # a label, scribbled
    c.hline(DARK[1], 7, 10, 10)
    c.vline(dark, 9, 15, 30)                                              # a seam
    outline_all(c, 32, 32)


def stool(c: Canvas):
    """1×1: a wooden stool, paint on its seat."""
    dark, mid, light, pale = PINE
    for x in (3, 11):
        c.rect(mid, x, 8, 2, 8)
        c.vline(dark, x + 1, 8, 15)
    c.hline(dark, 4, 11, 12)
    ellipse(c, light, 8, 6, 6, 3.5)
    ellipse(c, pale, 7, 5, 3, 1.5)
    c.hline(mid, 3, 12, 9)
    c.dot(PAINT['blue'], 10, 6)
    c.dot(PAINT['blue'], 11, 6)
    c.dot(PAINT['yellow'], 5, 7)
    outline_all(c, 16, 16)


def skateboard(c: Canvas):
    """1×1: a skateboard left lying on the floor, stickered."""
    c.rect('#e8504a', 1, 6, 14, 4)
    c.hline('#f88070', 2, 13, 6)
    c.hline('#a83030', 2, 13, 9)
    c.dot('#e8504a', 0, 7)
    c.dot('#e8504a', 0, 8)
    c.dot('#e8504a', 15, 7)
    c.dot('#e8504a', 15, 8)
    c.rect(PAINT['yellow'], 6, 7, 3, 2)                                   # a sticker
    for x in (3, 12):
        c.rect('#f0e8d0', x - 1, 10, 3, 2)                                # wheels
    outline_all(c, 16, 16)


def monstera(c: Canvas):
    """1×2: a monstera in a pot, a bit too big for the room."""
    c.rect(CLAY[1], 4, 23, 8, 8)
    c.hline(CLAY[2], 3, 12, 22)
    c.hline(CLAY[2], 3, 12, 23)
    c.vline(CLAY[2], 4, 24, 30)
    c.vline(CLAY[0], 11, 24, 30)
    c.hline('#4a3426', 4, 11, 24)
    for (cx, cy, rx, ry) in ((5, 8, 4.5, 4), (11, 6, 4.5, 4.5), (8, 14, 5, 4), (3, 17, 3, 3), (13, 15, 3, 3.5)):
        ellipse(c, LEAF[1], cx, cy, rx, ry)
        ellipse(c, LEAF[2], cx - 0.7, cy - 0.7, rx - 1.5, ry - 1.5)
        c.dot(LEAF[3], round(cx - 2), round(cy - 2))
    for x, y in ((5, 7), (11, 5), (8, 13), (10, 7)):                     # the holes in the leaves
        c.dot(LEAF[0], x, y)
    line(c, LEAF[0], 8, 18, 8, 22)
    line(c, LEAF[0], 6, 12, 8, 20)
    outline_all(c, 16, 32)


# --- the floor, with paint on it (each one a parquet tile with something on it) -----------

def floor_splat(c: Canvas):
    parquet(c)
    splat(c, PAINT['red'], 5, 6, 2, 3)
    splat(c, PAINT["blue"], 10, 9, 2, 11)


def floor_drips(c: Canvas):
    parquet(c)
    splat(c, PAINT['yellow'], 9, 5, 3, 5)
    for x, y in ((4, 11), (6, 13), (2, 9), (12, 13)):
        c.dot(PAINT['yellow'], x, y)
    c.dot(PAINT['green'], 13, 10)


def floor_paper(c: Canvas):
    parquet(c)
    c.rect(CANVAS[2], 2, 3, 8, 7)                                         # a dropped sketch
    c.outline(CANVAS[0], 2, 3, 8, 7)
    line(c, METAL[1], 3, 8, 8, 4)
    ellipse(c, CANVAS[1], 11.5, 11.5, 2.5, 2.5)                          # a crumpled ball
    c.dot(CANVAS[2], 11, 10)
    c.dot(CANVAS[0], 12, 12)
    c.dot('#8a8a96', 12, 14)


def bunting(c: Canvas):
    """3×1, along the top of the wall: a string of paper flags, sagging between pins."""
    for x in range(48):
        t = ((x % 24) - 12) / 12
        y = round(4 + 2 * (1 - t * t))
        c.dot(DARK[2], x, y)
        flag = x // 6
        if 1 <= x % 6 <= 5:                                             # a flag hangs off each stretch
            colour = PAINT[('red', 'yellow', 'teal', 'pink', 'blue', 'orange', 'green', 'purple')[flag]]
            depth = 5 - abs(x % 6 - 3)
            c.vline(colour, x, y + 1, y + 1 + depth)


def ladder(c: Canvas):
    """1×2: a stepladder against the wall, splashed with every colour in the room."""
    dark, mid, light, pale = PINE
    for x in (2, 12):
        c.rect(mid, x, 1, 2, 31)
        c.vline(light, x, 1, 31)
    for y in (6, 13, 20, 27):
        c.rect(light, 4, y, 8, 2)
        c.hline(dark, 4, 11, y + 1)
    for x, y, colour in ((3, 9, 'red'), (7, 14, 'blue'), (12, 18, 'yellow'), (5, 21, 'teal'), (9, 7, 'pink'), (2, 25, 'green')):
        c.dot(PAINT[colour], x, y)
    c.rect(METAL[1], 6, 15, 5, 5)                                        # a tin hanging off a rung
    c.hline(PAINT['teal'], 6, 10, 15)
    c.vline(METAL[0], 10, 16, 19)
    outline_all(c, 16, 32)


def paint_tins(c: Canvas):
    """1×1: tins of paint, stacked and dripping."""
    for x, y, colour in ((1, 7, 'blue'), (8, 8, 'yellow'), (4, 1, 'red')):
        c.rect(METAL[1], x, y + 1, 7, 7)
        c.vline(METAL[2], x, y + 1, y + 7)
        c.vline(METAL[0], x + 6, y + 1, y + 7)
        c.rect(PAINT[colour], x, y + 3, 7, 3)                           # the label
        c.hline(METAL[3], x, x + 6, y)
        c.dot(PAINT[colour], x + 2, y + 1)                              # a drip
    outline_all(c, 16, 16)


def book_pile(c: Canvas):
    """1×1: a pile of books on the floor, one open on top."""
    for i, colour in enumerate(('#305a48', '#7a3030', '#4868b8', '#e0b040')):
        y = 13 - i * 3
        x = 1 + (i % 2)
        c.rect(colour, x, y, 13, 3)
        c.hline(CANVAS[2], x + 1, x + 11, y + 1)
    c.rect(CANVAS[2], 3, 1, 10, 4)                                       # the open one
    c.vline(CANVAS[0], 8, 1, 4)
    c.hline(METAL[1], 4, 6, 2)
    c.hline(METAL[1], 9, 11, 3)
    outline_all(c, 16, 16)


def floor_footprints(c: Canvas):
    parquet(c)
    for x, y in ((2, 9), (8, 3)):                                       # small blue feet, walking off
        c.rect(PAINT['blue'], x, y + 1, 3, 4)
        c.rect(PAINT['blue'], x + 4, y + 2, 3, 4)
        c.dot('#28489a', x + 1, y)
        c.dot('#28489a', x + 5, y + 1)


def floor_brush(c: Canvas):
    parquet(c)
    splat(c, PAINT["red"], 11, 10, 1, 8)
    line(c, WOOD[3], 2, 4, 9, 9)                                         # a dropped brush
    line(c, WOOD[1], 2, 5, 9, 10)
    c.rect(METAL[2], 9, 9, 2, 2)
    c.dot(PAINT['red'], 11, 11)


def drop_cloth(c: Canvas):
    """3×3, stretches: a canvas drop cloth on the floor, creased, with paint flicked all over it."""
    cloth = ('#cfc4a8', '#e6dcc2', '#f2ead6')
    c.rect(cloth[1], 0, 0, 48, 48)
    for y in range(48):                                                   # soft creases
        for x in range(48):
            if (x + 2 * y) % 23 == 0:
                c.dot(cloth[0], x, y)
            elif (x + 2 * y) % 23 == 1:
                c.dot(cloth[2], x, y)
    c.outline(cloth[0], 0, 0, 48, 48)                                     # the hem
    c.hline(cloth[2], 1, 46, 1)
    for x, y, colour in ((20, 19, 'red'), (26, 26, 'blue')):
        c.rect(PAINT[colour], x, y, 2, 2)                                 # the middle tile repeats, so
        c.dot(PAINT[colour], x + 3, y - 1)                                # keep its drops off its edges
        c.dot(PAINT[colour], x - 1, y + 3)
    for x, y, colour in ((5, 6, 'green'), (40, 7, 'orange'), (8, 40, 'purple'), (39, 41, 'red'), (24, 4, 'blue'), (44, 24, 'yellow'), (4, 26, 'pink'), (24, 43, 'teal')):
        splat(c, PAINT[colour], x, y, 1, x * 7 + y)


def beanbag(c: Canvas):
    """2×2: a slumped yellow beanbag, with a sketchbook left on it."""
    bag = ('#c08820', '#e8b030', '#f8d060', '#fbe8a0')
    ellipse(c, bag[0], 16, 20, 14, 10)
    ellipse(c, bag[1], 15, 18, 13, 9)
    ellipse(c, bag[2], 12, 14, 8, 6)
    ellipse(c, bag[0], 18, 17, 6, 3)                                      # the dent where you sit
    c.dot(bag[3], 9, 11)
    c.dot(bag[3], 10, 10)
    c.rect('#305a48', 18, 20, 9, 6)                                       # a sketchbook
    c.rect(CANVAS[2], 19, 21, 7, 4)
    line(c, METAL[0], 20, 24, 24, 22)
    outline_all(c, 32, 32)


def bucket(c: Canvas):
    """1×1: a bucket full of brushes and rollers."""
    for x, top, tip in ((4, 0, 'red'), (6, 2, 'yellow'), (9, 1, 'blue'), (11, 3, 'green')):
        c.vline(WOOD[2], x, top + 2, 8)
        c.rect(PAINT[tip], x, top, 1, 2)
    c.rect(PAINT['teal'], 6, 0, 4, 2)                                      # a roller
    c.vline(METAL[1], 8, 2, 7)
    c.rect(METAL[1], 2, 7, 12, 8)
    c.vline(METAL[2], 2, 7, 14)
    c.vline(METAL[0], 13, 7, 14)
    c.hline(METAL[3], 2, 13, 7)
    c.vline(PAINT['red'], 5, 8, 11)
    outline_all(c, 16, 16)


def floor_tubes(c: Canvas):
    parquet(c)
    for x, y, colour in ((2, 3, 'red'), (8, 9, 'blue'), (3, 11, 'yellow')):
        c.rect(METAL[3], x, y, 6, 2)
        c.rect(PAINT[colour], x, y, 3, 2)
        c.dot(DARK[0], x + 6, y)
        c.dot(PAINT[colour], x + 7, y + 1)                                # squeezed out


# (name, width, height in tiles, draw)
PIECES = [
    ('lantern-frame', 2, 2, lantern_frame),
    ('lantern-frame-empty', 2, 2, lambda c: lantern_frame(c, painting=False)),
    ('corkboard', 2, 2, corkboard),
    ('studio-shelf', 2, 2, shelf),
    ('stairs-closed', 3, 2, stairs_closed),
    ('easel', 2, 3, easel),
    ('easel-empty', 2, 3, lambda c: easel(c, painting=False)),
    ('paint-table', 3, 2, paint_table),
    ('canvases', 1, 2, canvases),
    ('guitar', 1, 2, guitar),
    ('camera', 1, 2, camera),
    ('tinker-desk', 2, 2, tinker_desk),
    ('boxes', 2, 2, boxes),
    ('stool', 1, 1, stool),
    ('skateboard', 1, 1, skateboard),
    ('monstera', 1, 2, monstera),
    ('floor-splat', 1, 1, floor_splat),
    ('floor-drips', 1, 1, floor_drips),
    ('floor-paper', 1, 1, floor_paper),
    ('bunting', 3, 1, bunting),
    ('ladder', 1, 2, ladder),
    ('paint-tins', 1, 1, paint_tins),
    ('book-pile', 1, 1, book_pile),
    ('floor-footprints', 1, 1, floor_footprints),
    ('floor-brush', 1, 1, floor_brush),
    ('drop-cloth', 3, 3, drop_cloth),
    ('beanbag', 2, 2, beanbag),
    ('bucket', 1, 1, bucket),
    ('floor-tubes', 1, 1, floor_tubes),
]
