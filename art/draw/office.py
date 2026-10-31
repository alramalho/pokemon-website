"""The WORK building: an office with one desk per job Alex has had, each with its company on the
monitor (in the company's colours, with a tiny version of its logo), an office chair, and a few
things on the walls: a whiteboard, a water cooler. Upstairs, a desk per project of his own, and on
the wall the chart of one of them. (The boxes of dropped projects in the corner up there aren't
drawn here: they're art/pieces/dropped-projects.png, made by art/pixelize.py from a generated
image, art/generated/dropped-projects.png, with
`--size 64x64 --colours 20 --blur 0.15 --contrast 1.35 --colour 0.85 --brightness 1.12 --ink 38`.)"""
from PIL import Image

from common import GAME, Canvas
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


def berlin(c: Canvas, x, y, w, h):
    """The Berlin building identifier: Berlin's TV tower against the sky, in a camera's corners."""
    c.rect('#78b8e8', x, y, w, h)
    c.rect('#a8d4f4', x, y, w, 3)
    c.rect('#5a8a50', x, y + h - 2, w, 2)                                  # the trees of the Tiergarten
    c.vline('#c8ccd4', x + 9, y + 2, y + h - 2)                            # the tower
    c.vline('#9aa0aa', x + 10, y + 4, y + h - 2)
    c.hline('#e4e8ee', x + 9, x + 10, y + 3)                               # its ball
    c.hline('#e4e8ee', x + 8, x + 10, y + 4)
    c.hline('#e4e8ee', x + 8, x + 10, y + 5)
    c.dot('#a8aeb8', x + 11, y + 4)
    c.dot('#a8aeb8', x + 11, y + 5)
    c.hline('#a8aeb8', x + 9, x + 10, y + 6)
    c.dot('#e04848', x + 9, y + 0)                                         # the antenna's tip
    c.dot('#f4f4f4', x + 9, y + 1)
    for cx, cy, dx, dy in ((x + 1, y + 1, 1, 1), (x + w - 2, y + 1, -1, 1), (x + 1, y + h - 4, 1, -1), (x + w - 2, y + h - 4, -1, -1)):
        c.dot('#f8f8f8', cx, cy)                                           # a viewfinder's corners
        c.dot('#f8f8f8', cx + dx, cy)
        c.dot('#f8f8f8', cx, cy + dy)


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


def ping_pong(c: Canvas):
    """4×2: a ping pong table, its net across the middle, two paddles and a ball."""
    top = ('#1f5a4a', '#2e7a62', '#3e9478')                                # green, dark to light
    c.rect(top[1], 1, 4, 62, 18)
    c.hline(top[2], 1, 62, 4)
    c.rect(top[0], 1, 22, 62, 3)                                           # the front edge
    for x in range(1, 63):                                                 # white lines round it, and down the middle
        c.dot('#f4f4f4', x, 5)
        c.dot('#f4f4f4', x, 20)
    for y in range(5, 21):
        c.dot('#f4f4f4', 2, y)
        c.dot('#f4f4f4', 61, y)
    c.hline('#e0e8e4', 3, 60, 12)
    c.rect(METAL[3], 31, 1, 2, 22)                                         # the net, standing up
    for y in range(2, 22, 2):
        c.dot(METAL[1], 31, y)
    c.dot(DARK[1], 31, 0)
    c.dot(DARK[1], 32, 0)
    for x in (5, 27, 36, 57):                                              # legs
        c.rect(DARK[1], x, 25, 2, 6)
    ellipse(c, '#d84040', 14, 14, 3.2, 2.6)                                # a red paddle…
    c.rect(PINE[1], 17, 14, 4, 2)
    ellipse(c, DARK[1], 50, 10, 3.2, 2.6)                                  # …a black one
    c.rect(PINE[1], 44, 10, 4, 2)
    c.dot('#ffffff', 40, 16)                                               # the ball
    c.dot('#ffffff', 41, 16)
    outline_all(c, 64, 32)


def rolling_whiteboard(c: Canvas):
    """2×3: a whiteboard on wheels, scribbled with a plan, for standing round."""
    c.rect(METAL[1], 1, 1, 30, 26)                                         # the frame
    c.rect(CANVAS[2], 2, 2, 28, 23)
    for bx, by in ((4, 5), (16, 5)):                                       # boxes and an arrow: the plan
        c.outline('#3c6cd0', bx, by, 9, 6)
    line(c, '#3c6cd0', 13, 8, 15, 8)
    line(c, '#d84040', 5, 15, 25, 15)                                      # a timeline, with milestones
    for x in (8, 15, 22):
        c.vline('#d84040', x, 13, 17)
    c.rect('#f8e070', 22, 18, 5, 5)                                        # a sticky note
    c.hline('#a89040', 23, 25, 20)
    line(c, '#48a058', 4, 22, 9, 19)                                       # a squiggle going up
    line(c, '#48a058', 9, 19, 13, 21)
    line(c, '#48a058', 13, 21, 18, 18)
    c.hline(METAL[0], 1, 30, 26)                                           # the pen tray
    for x in (6, 24):                                                      # the stand, and its wheels
        c.rect(METAL[0], x, 27, 2, 15)
    c.rect(METAL[0], 3, 41, 26, 2)
    for x in (3, 13, 18, 28):
        c.rect(DARK[1], x - 1, 43, 3, 3)
    outline_all(c, 32, 48)


# Emerald's own lounge furniture (from a lobby in public/assets/emerald/interior.png): a pair of
# orange armchairs, one facing each way, and a round table with a plant. Lifted off the lobby's
# floor, so they stand on any.
EMERALD_INTERIOR = GAME / 'public' / 'assets' / 'emerald' / 'interior.png'
LOBBY_FLOOR = {(240, 176, 152), (208, 168, 120), (200, 152, 120), (176, 136, 88), (192, 80, 48)}


def emerald(column, row, width, height):
    """A piece of Emerald's interior sheet, `width`×`height` tiles from (column, row), without
    the lobby floor behind it."""
    def draw(c: Canvas):
        sheet = Image.open(EMERALD_INTERIOR).convert('RGBA')
        piece = sheet.crop((column * 16, row * 16, (column + width) * 16, (row + height) * 16))
        piece.putdata([(0, 0, 0, 0) if p[:3] in LOBBY_FLOOR else p for p in piece.getdata()])
        c.paste(piece)
    return draw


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
    ('desk-berlin', 3, 2, desk(berlin)),
    ('chart', 2, 2, chart),
    ('ping-pong', 4, 2, ping_pong),
    ('rolling-whiteboard', 2, 3, rolling_whiteboard),
    ('armchair-right', 1, 2, emerald(16, 16, 1, 2)),
    ('armchair-left', 1, 2, emerald(17, 16, 1, 2)),
    ('lounge-table', 1, 2, emerald(18, 18, 1, 2)),
]
