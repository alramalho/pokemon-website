"""What you walk on: calçada, asphalt, roads, lawns, flower beds, hedges, the fountain."""
import math

from common import TILE, Canvas, emerald_tile


def cobbles(c: Canvas, gap: str, shade: str, body: str, odd: str, light: str):
    """Small squarish setts on a 4px grid with 1px gaps. Each row is shifted a
    pixel so the gaps run diagonally instead of lining up like bricks. Tiles
    seamlessly."""
    c.rect(gap, 0, 0, TILE, TILE)
    for row in range(4):
        for col in range(4):
            left, top = col * 4 + row, row * 4
            fill = odd if (row * 3 + col) % 5 == 0 else body
            for dy in range(3):
                for dx in range(3):
                    colour = fill
                    if dx == 2 or dy == 2:
                        colour = shade  # lower-right edge in shade
                    if (dx, dy) == (0, 0):
                        colour = light  # top-left highlight
                    c.dot(colour, (left + dx) % TILE, top + dy)


def calcada(c: Canvas):
    """Calçada portuguesa: light limestone cobbles."""
    cobbles(c, 'cob2', 'cob1', 'cob0', 'cob1', 'cob3')


def road(c: Canvas):
    """A 3×3 stretch of basalt road: kerbs top and bottom, tram rails in the middle row.
    The three columns are the same, so the road can run any length."""
    for col in range(3):
        top = Canvas(c.image, c.left + col * TILE, c.top)
        cobbles(top, 'bas0', 'bas1', 'bas2', 'bas1', 'bas3')
        top.hline('lime0', 0, 15, 0)  # kerb stones, lit from above
        top.hline('lime1', 0, 15, 1)
        top.hline('lime2', 0, 15, 2)
        top.hline('line', 0, 15, 3)

        middle = Canvas(c.image, c.left + col * TILE, c.top + TILE)
        cobbles(middle, 'bas0', 'bas1', 'bas2', 'bas1', 'bas3')
        for y in (4, 11):  # the two rails
            middle.hline('rail2', 0, 15, y)
            middle.hline('rail1', 0, 15, y + 1)
            middle.hline('rail0', 0, 15, y + 2)

        bottom = Canvas(c.image, c.left + col * TILE, c.top + 2 * TILE)
        cobbles(bottom, 'bas0', 'bas1', 'bas2', 'bas1', 'bas3')
        bottom.hline('bas0', 0, 15, 12)  # the kerb's shadow on the road
        bottom.hline('lime2', 0, 15, 13)
        bottom.hline('lime0', 0, 15, 14)
        bottom.hline('lime1', 0, 15, 15)


def grass(c: Canvas):
    """A 3×3 stretch of lawn (Emerald's grass) edged with a limestone kerb and rounded corners."""
    lawn = emerald_tile(1, 0)
    for row in range(3):
        for col in range(3):
            piece = Canvas(c.image, c.left + col * TILE, c.top + row * TILE)
            piece.paste(lawn)
            for i in range(16):  # the kerb on the outside edges
                if row == 0:
                    piece.dot('lime0', i, 0)
                    piece.dot('lime2', i, 1)
                if row == 2:
                    piece.dot('lime1', i, 14)
                    piece.dot('lime0', i, 15)
                if col == 0:
                    piece.dot('lime0', 0, i)
                    piece.dot('lime2', 1, i)
                if col == 2:
                    piece.dot('lime1', 14, i)
                    piece.dot('lime2', 15, i)
            for (r, cc, x, y) in ((0, 0, 0, 0), (0, 2, 15, 0), (2, 0, 0, 15), (2, 2, 15, 15)):
                if (row, col) == (r, cc):  # round the corners onto the pavement
                    piece.dot('cob0', x, y)


def flowers(c: Canvas):
    """Emerald's flower bed, which sits on the same grass."""
    c.paste(emerald_tile(4, 0))


def hedge(c: Canvas):
    """A clipped box hedge (1×1), with see-through corners."""
    for y in range(2, 16):
        for x in range(16):
            corner = (x < 2 or x > 13) and (y < 4 or y > 14)
            if corner:
                continue
            edge = x in (0, 15) or y in (2, 15)
            colour = 'leaf0' if edge else 'leaf3' if (x + y) % 5 == 0 and y < 8 else 'leaf2' if y < 9 else 'leaf1'
            if not edge and (x * 3 + y * 7) % 11 == 0:
                colour = 'leaf1'
            c.dot(colour, x, y)


def fountain(c: Canvas):
    """A small round chafariz (2×2): stone basin, water, and a jet in the middle."""
    cx, cy = 15.5, 20
    for y in range(8, 32):
        for x in range(32):
            d = math.hypot((x - cx) / 15.5, (y - cy) / 10.5)
            if d > 1:
                continue
            if d > 0.86:
                colour = 'line'
            elif d > 0.7:
                colour = 'stone2' if y < cy else 'stone1'  # the basin's rim
            else:
                colour = 'water2' if (x + y) % 7 == 0 else 'water1' if y < cy + 2 else 'water0'
            c.dot(colour, x, y)
    c.rect('stone1', 13, 12, 6, 10)   # pedestal
    c.vline('stone2', 13, 12, 21)
    c.outline('line', 12, 11, 8, 11)
    c.rect('water2', 15, 2, 2, 9)     # the jet
    c.dot('water1', 14, 3)
    c.dot('water1', 17, 3)
    c.hline('water1', 13, 18, 1)


def asphalt(c: Canvas):
    """A 3×3 stretch of asphalt road with limestone kerbs on its outer edges."""
    for row in range(3):
        for col in range(3):
            piece = Canvas(c.image, c.left + col * TILE, c.top + row * TILE)
            for y in range(16):
                for x in range(16):
                    n = (x * 37 + y * 61 + (x * y) % 7) % 13
                    piece.dot('asph0' if n == 0 else 'asph2' if n == 1 else 'asph1', x, y)
            for i in range(16):
                if row == 0:
                    piece.dot('lime0', i, 0); piece.dot('lime2', i, 1); piece.dot('asph0', i, 2)
                if row == 2:
                    piece.dot('asph0', i, 13); piece.dot('lime2', i, 14); piece.dot('lime0', i, 15)
                if col == 0:
                    piece.dot('lime0', 0, i); piece.dot('lime2', 1, i)
                if col == 2:
                    piece.dot('lime2', 14, i); piece.dot('lime1', 15, i)


# (name, width, height in tiles, draw)
PIECES = [
    ('asphalt', 3, 3, asphalt),
    ('road', 3, 3, road),
    ('grass', 3, 3, grass),
    ('fountain', 2, 2, fountain),
    ('calcada', 1, 1, calcada),
    ('flowers', 1, 1, flowers),
    ('hedge', 1, 1, hedge),
]
