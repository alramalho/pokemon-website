"""The WORK building: an office with one desk per job Alex has had, each with its company on the
monitor (in the company's colours, with a tiny version of its logo), an office chair, and a few
things on the walls: a whiteboard, a water cooler. Upstairs, a desk per project of his own, on the
wall the chart of one of them, and in the corner a skip heaped with all the ones he dropped."""
from common import Canvas
from studio import CANVAS, DARK, LEAF, METAL, PAINT, PINE, ellipse, line, outline_all  # noqa: F401

DESK = ('#b8bcc4', '#d4d8de', '#eceef2', '#f8f9fb')  # a white office desk, lit from the left


def desk(screen):
    """3×2: a white desk with a monitor (its screen drawn by `screen`), a keyboard, a mouse, a mug
    and some papers."""
    def draw(c: Canvas):
        dark, mid, light, pale = DESK
        c.rect(light, 0, 9, 48, 12)                                        # the top
        c.hline(pale, 0, 47, 9)
        c.rect(mid, 0, 21, 48, 3)                                          # the front
        c.hline(dark, 0, 47, 23)
        for x in (2, 42):
            c.rect(METAL[1], x, 24, 4, 8)                                  # legs
            c.vline(METAL[0], x + 3, 24, 31)
        # The monitor: a dark frame round its screen, on a stand.
        c.rect(DARK[1], 12, 0, 22, 15)
        c.hline(DARK[3], 12, 33, 0)
        c.rect(DARK[0], 21, 15, 4, 2)
        c.rect(DARK[1], 18, 17, 10, 1)
        screen(c, 14, 2, 18, 11)
        # Keyboard and mouse.
        c.rect(METAL[3], 14, 18, 18, 3)
        for x in range(15, 31, 2):
            c.dot(METAL[1], x, 19)
        ellipse(c, METAL[3], 36, 19.5, 1.6, 1.4)
        # A mug, and papers.
        c.rect(CANVAS[2], 39, 11, 4, 5)
        c.vline(CANVAS[0], 42, 11, 15)
        c.dot(CANVAS[1], 43, 13)
        c.rect('#6a4030', 40, 11, 2, 1)
        c.rect(CANVAS[2], 3, 12, 8, 6)
        c.rect(CANVAS[1], 5, 11, 8, 6)
        for y in (13, 15):
            c.hline(METAL[1], 6, 11, y)
        outline_all(c, 48, 32)
    return draw


def armin(c: Canvas, x, y, w, h):
    """armin: blue, and a chat bubble (it talks to customers)."""
    c.rect('#4f62f0', x, y, w, h)
    c.rect('#6c7cf8', x, y, w, 2)
    c.rect(PAINT['white'], x + 5, y + 3, 9, 5)
    c.dot(PAINT['white'], x + 6, y + 8)
    for dx in (7, 9, 11):
        c.dot('#4f62f0', x + dx, y + 5)


def gnosis(c: Canvas, x, y, w, h):
    """Gnosis Pay: deep violet, and its card."""
    c.rect('#3a22c8', x, y, w, h)
    c.rect('#5a44e0', x, y, w, 2)
    c.rect('#f4f2ff', x + 4, y + 3, 10, 6)
    c.rect('#e0b040', x + 5, y + 5, 2, 2)                                  # the chip
    c.hline('#8a7ae8', x + 9, x + 12, y + 7)


def hippo(c: Canvas, x, y, w, h):
    """Hippo AI: white, and a hippo's face in pink and orange."""
    c.rect('#fbf6f2', x, y, w, h)
    ellipse(c, '#f0688a', x + 9, y + 6, 5, 4)
    ellipse(c, '#fbf6f2', x + 9, y + 6, 3.6, 2.8)
    c.dot('#f59a4a', x + 5, y + 1)                                         # its ears
    c.dot('#f59a4a', x + 13, y + 1)
    c.dot('#f0688a', x + 7, y + 5)                                         # eyes
    c.dot('#f0688a', x + 11, y + 5)
    c.hline('#f59a4a', x + 7, x + 11, y + 8)                               # its snout


def volkswagen(c: Canvas, x, y, w, h):
    """Volkswagen: dark, and a round badge with a V over a W."""
    c.rect('#0e2632', x, y, w, h)
    ellipse(c, '#e8eef2', x + 9, y + 5.5, 4.5, 4.5)
    ellipse(c, '#0e2632', x + 9, y + 5.5, 3.5, 3.5)
    line(c, '#e8eef2', x + 7, y + 3, x + 9, y + 6)                         # V
    line(c, '#e8eef2', x + 11, y + 3, x + 9, y + 6)
    line(c, '#e8eef2', x + 6, y + 5, x + 7, y + 8)                         # W
    line(c, '#e8eef2', x + 12, y + 5, x + 11, y + 8)


def chair(c: Canvas):
    """1×1: an office chair, from behind: its back, the seat, five feet on wheels."""
    c.rect(DARK[1], 3, 0, 10, 8)
    c.hline(DARK[3], 4, 11, 0)
    c.vline(DARK[2], 3, 1, 7)
    c.rect(DARK[2], 2, 8, 12, 3)
    c.rect(METAL[0], 7, 11, 2, 2)
    for x in (2, 5, 10, 13):
        c.dot(METAL[0], x, 14)
    c.hline(METAL[0], 3, 12, 13)
    outline_all(c, 16, 16)


def whiteboard(c: Canvas):
    """2×2 on the wall: a whiteboard of boxes and arrows, and sticky notes."""
    c.rect(METAL[2], 1, 3, 30, 22)
    c.rect(CANVAS[2], 2, 4, 28, 19)
    for bx, by in ((4, 6), (14, 6), (9, 15)):                              # boxes, joined by arrows
        c.outline('#3c6cd0', bx, by, 7, 5)
    line(c, '#3c6cd0', 11, 8, 13, 8)
    line(c, '#d84040', 8, 11, 11, 14)
    line(c, '#d84040', 17, 11, 15, 14)
    c.rect('#f8e070', 23, 6, 5, 5)
    c.rect('#f0a0c0', 23, 13, 5, 5)
    c.rect(METAL[1], 2, 23, 28, 2)                                         # the ledge, with pens
    c.hline('#d84040', 6, 8, 23)
    c.hline('#3c6cd0', 11, 13, 23)
    outline_all(c, 32, 32)


def water_cooler(c: Canvas):
    """1×2: a water cooler, its blue bottle upside down on top."""
    c.rect('#a8d4f0', 4, 1, 8, 9)
    c.vline('#d4ecfa', 5, 2, 8)
    c.hline('#78b0d8', 4, 11, 9)
    c.rect(METAL[3], 3, 10, 10, 20)
    c.vline(METAL[2], 12, 10, 29)
    c.rect('#3c6cd0', 5, 14, 2, 2)
    c.rect('#d84040', 9, 14, 2, 2)
    c.rect(METAL[1], 4, 18, 8, 2)
    outline_all(c, 16, 32)


def jarvis(c: Canvas, x, y, w, h):
    """heyjarvis: a dark screen and a glowing ring, like an assistant listening."""
    c.rect('#0c1422', x, y, w, h)
    ellipse(c, '#2ad4e8', x + 9, y + 5.5, 4.5, 4.5)
    ellipse(c, '#0c1422', x + 9, y + 5.5, 3.2, 3.2)
    ellipse(c, '#8af0fa', x + 9, y + 5.5, 1.4, 1.4)
    c.dot('#8af0fa', x + 6, y + 2)


def gameboy(c: Canvas, x, y, w, h):
    """alexramalho.dev: a little Game Boy, open, the game on its screen."""
    c.rect('#d8cbb6', x, y, w, h)
    c.rect('#bbbcc1', x + 5, y + 1, 8, 9)
    c.rect('#1b1c20', x + 6, y + 2, 6, 4)
    c.rect('#7cc860', x + 7, y + 3, 4, 2)
    c.dot('#8a8c94', x + 7, y + 8)
    c.dot('#c0405a', x + 11, y + 7)
    c.dot('#c0405a', x + 10, y + 8)


def chart(c: Canvas):
    """2×2 on the wall: a chart that climbs, flattens, and stops at a red cross."""
    c.rect(METAL[2], 1, 3, 30, 22)
    c.rect(CANVAS[2], 2, 4, 28, 19)
    c.vline(METAL[0], 5, 6, 20)                                           # axes
    c.hline(METAL[0], 5, 27, 20)
    points = [(6, 19), (9, 18), (12, 16), (15, 13), (18, 10), (21, 9), (23, 9)]
    for (x0, y0), (x1, y1) in zip(points, points[1:]):
        line(c, '#48a058', x0, y0, x1, y1)
    for d in range(-2, 3):                                                # where it stopped
        c.dot('#d84040', 25 + d, 9 + d)
        c.dot('#d84040', 25 + d, 9 - d)
    c.rect('#f8e070', 20, 13, 7, 5)                                       # a sticky note
    c.hline('#a89040', 21, 25, 15)
    outline_all(c, 32, 32)


BEIGE = ('#a89870', '#c4b694', '#d8ccb0', '#ece2c8')                    # old computers' plastic
SKIP = ('#173826', '#24543a', '#2e6a4a', '#3a8a5e')                     # a green metal skip


def crt(c: Canvas, x: int, y: int, w: int, h: int, glow: bool = False):
    """An old CRT monitor: a beige box with a dark, rounded screen (still showing code, maybe)."""
    c.rect(BEIGE[1], x, y, w, h)
    c.hline(BEIGE[3], x, x + w - 1, y)
    c.vline(BEIGE[2], x, y, y + h - 1)
    c.vline(BEIGE[0], x + w - 1, y, y + h - 1)
    c.hline(BEIGE[0], x, x + w - 1, y + h - 1)
    c.rect('#2a3038', x + 2, y + 2, w - 4, h - 5)
    if glow:
        for i, ly in enumerate(range(y + 3, y + h - 3, 2)):
            c.hline('#58c878', x + 3, x + 3 + (i * 3) % (w - 7) + 1, ly)
    else:
        c.dot('#4a5664', x + 3, y + 3)


def tower(c: Canvas, x: int, y: int, w: int, h: int):
    """A beige PC tower, its drive slots and a power light."""
    c.rect(BEIGE[2], x, y, w, h)
    c.vline(BEIGE[3], x, y, y + h - 1)
    c.vline(BEIGE[0], x + w - 1, y, y + h - 1)
    for sy in (y + 2, y + 4):
        c.hline(BEIGE[0], x + 1, x + w - 2, sy)
    c.dot('#58c878', x + 1, y + h - 3)


def computer_pile(c: Canvas):
    """3×3: every project Alex dropped, heaped in a skip in the corner: CRT monitors (one still
    showing code), towers, a laptop, keyboards, tangled cables, a floppy disk."""
    # The skip: its lid flung open behind, its sloping sides, ribs, little wheels.
    c.rect(SKIP[1], 4, 14, 40, 6)
    c.hline(SKIP[3], 4, 43, 14)
    for y in range(31, 45):
        inset = (y - 31) // 5
        c.hline(SKIP[2], 2 + inset, 45 - inset, y)
        c.dot(SKIP[3], 2 + inset, y)
        c.dot(SKIP[0], 45 - inset, y)
    for x in (10, 18, 26, 34):
        c.vline(SKIP[1], x, 33, 42)
    c.hline(SKIP[3], 1, 46, 31)                                           # the rim
    c.hline(SKIP[0], 3, 44, 44)
    for x in (8, 37):
        c.rect(DARK[0], x, 45, 3, 3)
    # The heap, back to front, spilling over the rim.
    tower(c, 30, 6, 7, 13)
    crt(c, 7, 10, 13, 11)
    crt(c, 19, 4, 12, 11, glow=True)
    c.rect(METAL[2], 32, 17, 11, 6)                                       # a laptop, open
    c.rect('#20304a', 33, 13, 9, 5)
    c.rect(METAL[1], 32, 12, 11, 1)
    tower(c, 3, 17, 6, 9)
    crt(c, 14, 15, 14, 11)
    c.rect(BEIGE[3], 26, 21, 14, 3)                                       # a keyboard, askew
    for x in range(27, 39, 2):
        c.dot(BEIGE[0], x, 22)
    # …and more, over the rim: a tower on its side, another monitor, another keyboard.
    c.rect(BEIGE[2], 2, 25, 14, 6)
    c.hline(BEIGE[3], 2, 15, 25)
    c.hline(BEIGE[0], 2, 15, 30)
    for x in (5, 7):
        c.vline(BEIGE[0], x, 26, 29)
    c.dot('#58c878', 13, 28)
    crt(c, 27, 24, 12, 9)
    c.rect(BEIGE[3], 14, 28, 13, 3)
    for x in range(15, 26, 2):
        c.dot(BEIGE[0], x, 29)
    for (x0, y0), (x1, y1) in (((9, 23), (15, 27)), ((28, 18), (34, 26)), ((36, 9), (42, 16)), ((40, 22), (44, 27))):
        line(c, DARK[0], x0, y0, x1, y1)                                  # cables everywhere
    c.rect('#3a3a48', 40, 4, 5, 5)                                        # a floppy disk on top
    c.rect(METAL[2], 41, 4, 3, 2)
    outline_all(c, 48, 48)
    # Spilled on the floor in front: a keyboard and a mouse on its cable.
    c.rect(BEIGE[3], 4, 46, 9, 2)
    ellipse(c, BEIGE[2], 19.5, 46.5, 1.5, 1)
    line(c, DARK[1], 21, 46, 25, 47)


# (name, width, height in tiles, draw)
PIECES = [
    ('desk-armin', 3, 2, desk(armin)),
    ('desk-gnosis', 3, 2, desk(gnosis)),
    ('desk-hippo', 3, 2, desk(hippo)),
    ('desk-volkswagen', 3, 2, desk(volkswagen)),
    ('office-chair', 1, 1, chair),
    ('whiteboard', 2, 2, whiteboard),
    ('water-cooler', 1, 2, water_cooler),
    ('desk-jarvis', 3, 2, desk(jarvis)),
    ('desk-gameboy', 3, 2, desk(gameboy)),
    ('chart', 2, 2, chart),
    ('computer-pile', 3, 3, computer_pile),
]
