"""The walled garden of the square: its yellow wall, the gazebo, the trees, and the bushes
and flower beds between them."""
import math

from common import TILE, Canvas, blossom, branch, outline_edges


def garden_wall(c: Canvas):
    """The garden's yellow wall with its wavy top, in ten pieces: straight across (we see its
    face), straight up and down (we see its top), the four corners, and the four ends where
    the wall stops at a way in, each finished with a post like the corners."""
    def face(piece: Canvas, x0: int, x1: int):
        for x in range(x0, x1 + 1):
            piece.dot('line', x, 4)
            piece.dot('wall3', x, 5)
            for y in range(6, 15):
                piece.dot('wall2' if y < 8 else 'wall1', x, y)
            piece.dot('wall0', x, 15)
        for bx in range(x0 + 2, x1 - 1, 8):  # scrolls along the top
            for dx, dy in ((0, 0), (1, -1), (2, -1), (3, 0), (1, 0), (2, 0)):
                if x0 <= bx + dx <= x1:
                    piece.dot('wall3', bx + dx, 4 + dy)
            for dx, dy in ((-1, 0), (0, -1), (1, -2), (2, -2), (3, -1), (4, 0)):
                if x0 <= bx + dx <= x1:
                    piece.dot('line', bx + dx, 4 + dy)

    def top(piece: Canvas, y0: int, y1: int):
        for y in range(y0, y1 + 1):
            piece.dot('line', 5, y)
            piece.rect('wall3', 6, y, 2, 1)
            piece.rect('wall2', 8, y, 2, 1)
            piece.dot('line', 10, y)

    def post(piece: Canvas):
        piece.outline('line', 4, 2, 8, 13)
        piece.rect('wall3', 5, 3, 6, 4)
        piece.rect('wall1', 5, 7, 6, 7)
        piece.vline('wall0', 10, 7, 13)

    pieces = []
    for i in range(10):
        pieces.append(Canvas(c.image, c.left + i * TILE, c.top))
    face(pieces[0], 0, 15)                          # ─
    top(pieces[1], 0, 15)                           # │
    top(pieces[2], 8, 15); face(pieces[2], 8, 15); post(pieces[2])   # ┌
    top(pieces[3], 8, 15); face(pieces[3], 0, 7); post(pieces[3])    # ┐
    top(pieces[4], 0, 7); face(pieces[4], 8, 15); post(pieces[4])    # └
    top(pieces[5], 0, 7); face(pieces[5], 0, 7); post(pieces[5])     # ┘
    face(pieces[6], 0, 7); post(pieces[6])          # ╴ ends on the right
    face(pieces[7], 8, 15); post(pieces[7])         # ╶ ends on the left
    top(pieces[8], 0, 7); post(pieces[8])           # ╵ ends at the bottom
    top(pieces[9], 8, 15); post(pieces[9])          # ╷ ends at the top


def crown_tree(c: Canvas, ramp: tuple, bark: tuple, blobs: list, branches: list, trunk_w: int, seed: int, extras=None):
    """A tree (3×3, trunk on the middle bottom tile): trunk, branches, and a crown of
    clusters with gaps between them, outlined against whatever is behind."""
    tx = 24 - trunk_w // 2
    for y in range(30, 46):
        for x in range(tx, tx + trunk_w):
            c.dot(bark[1] if (x * 5 + y * 3) % 7 else bark[2], x, y)
        c.dot(bark[0], tx + trunk_w - 1, y)
    c.hline(bark[0], tx - 2, tx + trunk_w + 1, 46)
    c.dot(bark[1], tx - 1, 45)
    c.dot(bark[1], tx + trunk_w, 45)
    for x1, y1 in branches:
        branch(c, 23.5, 32, x1, y1, bark[0], 2)
    blossom(c, blobs, ramp, 0.7, seed, light_from=(24, 16, 16))
    if extras:
        extras(c)
    outline_edges(c, 48, 32, ramp[0], set(ramp[1:]))


def jacaranda(c: Canvas):
    """A jacaranda in bloom: lilac clusters on thin branches, a few petals fallen."""
    crown_tree(c, ('jac0', 'jac1', 'jac2', 'jac3', 'jac4'), ('bark0', 'bark1', 'bark1'),
               [(11, 16, 9), (20, 10, 9.5), (30, 9, 9), (38, 16, 8.5), (16, 24, 7), (33, 23, 7), (24, 17, 8)],
               [(10, 16), (18, 9), (30, 8), (38, 15), (15, 25), (34, 24)], 4, 7)
    for x, y in ((14, 44), (31, 45), (18, 47), (29, 42), (35, 47), (11, 46)):
        c.dot('jac3', x, y)


def plane_tree(c: Canvas):
    """A plane tree, like the ones in the garden: pale mottled trunk, knobbly branches,
    a loose crown of green leaves."""
    def mottle(cv: Canvas):
        for x, y in ((22, 34), (24, 38), (23, 42), (21, 40), (25, 35)):
            cv.dot('ptrunk3', x, y)
            cv.dot('ptrunk0', x + 1, y + 1)
    crown_tree(c, ('plane0', 'plane1', 'plane2', 'plane3', 'plane4'), ('ptrunk0', 'ptrunk1', 'ptrunk2'),
               [(10, 17, 9), (21, 10, 10), (33, 11, 9.5), (39, 19, 8), (16, 25, 6.5), (31, 25, 6.5), (24, 18, 7)],
               [(9, 18), (17, 8), (32, 9), (40, 19), (14, 26), (35, 25)], 5, 11, extras=mottle)


def gazebo(c: Canvas):
    """The garden's coreto (3×4): a green iron roof on slim columns, a railing, and a white
    octagonal base."""
    for y in range(2, 22):  # the roof, a wide tent
        half = 3 + round((y - 2) * 1.1)
        for x in range(24 - half, 24 + half):
            rib = (x - 24) % 6 == 0
            colour = 'iron3' if x < 24 - half + 3 else 'iron2' if x < 24 else 'iron1'
            if rib or y == 21:
                colour = 'iron0'
            c.dot(colour, x, y)
        if half < 24:  # the widest row already touches both sides of the piece
            c.dot('line', 24 - half - 1, y)
            c.dot('line', 24 + half, y)
    c.rect('line', 23, 0, 2, 2)
    for x in range(3, 45):  # fringe along the eaves
        if x % 3 != 2:
            c.dot('iron1', x, 22)
    for x in (6, 15, 24, 33, 42):  # columns
        c.vline('iron2', x - 1, 22, 40)
        c.vline('iron0', x, 22, 40)
    c.hline('iron0', 4, 43, 33)  # railing
    c.hline('iron0', 4, 43, 40)
    for x in range(5, 43, 3):
        c.vline('iron1', x, 34, 39)
    for y in range(41, 64):  # octagonal white base
        inset = max(0, 44 - y) + max(0, y - 60)
        for x in range(2 + inset, 46 - inset):
            colour = 'lime0' if y < 44 else 'lime1' if x < 24 else 'lime2'
            if y > 44 and (x - 2) % 11 == 0:
                colour = 'lime2'
            c.dot(colour, x, y)
        c.dot('line', 1 + inset, y)
        c.dot('line', 46 - inset, y)
    c.hline('line', 2, 45, 63)
    c.hline('line', 4, 43, 41)


def orange_tree(c: Canvas):
    """A small orange tree (1×2 tiles), the kind that lines Lisbon streets. The trunk runs up
    into the crown and forks there, so the leaves sit on it rather than float above it."""
    c.rect('bark1', 7, 16, 2, 15)
    c.vline('bark0', 8, 16, 30)
    c.hline('bark0', 6, 9, 31)
    branch(c, 7, 18, 5, 14, 'bark1')
    branch(c, 8, 18, 11, 13, 'bark1')
    blossom(c, [(8, 14, 7.5), (5, 18, 4), (11, 18, 4)], ('leaf0', 'leaf1', 'leaf2', 'leaf3'), 0.15, 3)
    outline_edges(c, 16, 24, 'leaf0', {'leaf1', 'leaf2', 'leaf3'})
    c.hline('bark0', 7, 8, 23)  # the crown's shade on the trunk
    for x, y in ((5, 11), (10, 10), (12, 16), (4, 17), (8, 19), (9, 14)):
        c.dot('#f08820', x, y)
        c.dot('#f8b048', x, y - 1)


def palm(c: Canvas):
    """A Canary palm (3×4 tiles): a thick patterned trunk and arching fronds."""
    for y in range(20, 63):
        sway = round(math.sin((y - 20) / 43 * math.pi) * 1.5)
        for x in range(21, 28):
            edge = x in (21, 27)
            chevron = (x - 24 + y) % 4 == 0 or (24 - x + y) % 4 == 0
            c.dot('bark0' if edge else 'bark0' if chevron else 'bark1', x + sway, y)
    c.hline('bark0', 19, 29, 63)
    for angle in range(0, 360, 36):  # fronds, drooping at the tips
        a = math.radians(angle)
        for i in range(22):
            t = i / 21
            x = 24 + math.cos(a) * i
            y = 18 + math.sin(a) * i * 0.55 + (t * t) * 10
            if not (0 <= x < 48 and 0 <= y < 64):
                continue
            colour = 'leaf3' if math.sin(a) < -0.3 and t < 0.6 else 'leaf2' if t < 0.7 else 'leaf1'
            c.dot(colour, round(x), round(y))
            c.dot('leaf2' if t < 0.5 else 'leaf1', round(x), round(y) + 1)
            if 2 < i < 21:  # leaflets hanging off each frond
                hang = 2 + (i % 3)
                for k in range(2, hang + 1):
                    if round(y) + k < 64:
                        c.dot('leaf1' if k < hang else 'leaf0', round(x), round(y) + k)
    for x, y in ((22, 21), (26, 21), (24, 22)):  # dates under the crown
        c.dot('#e08028', x, y)
    outline_edges(c, 48, 40, 'leaf0', {'leaf1', 'leaf2', 'leaf3'})


def ground_shadow(c: Canvas, cx: float, cy: float, rx: float, ry: float):
    """A soft oval of shade on the pavement, under something round."""
    for y in range(int(cy - ry), int(cy + ry) + 1):
        for x in range(int(cx - rx), int(cx + rx) + 1):
            if ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1 and (x + y) % 2 == 0:
                c.dot('shade0', x, y)


def bush(c: Canvas):
    """A big clipped bush (2×2), round as a ball, like the topiary in the garden."""
    ground_shadow(c, 17, 27, 14, 4)
    blossom(c, [(16, 15, 12), (9, 20, 7.5), (23, 20, 7.5), (16, 21, 8)], ('leaf0', 'leaf1', 'leaf2', 'leaf3'), 0.12, 7,
            light_from=(14, 13, 13))
    outline_edges(c, 32, 30, 'leaf0', {'leaf1', 'leaf2', 'leaf3'})


def shrub(c: Canvas):
    """A small flowering shrub (1×1), pink with oleander flowers."""
    ground_shadow(c, 8.5, 13.5, 7, 2.5)
    blossom(c, [(8, 8, 6.5), (5, 10, 4), (11, 10, 4)], ('leaf0', 'leaf1', 'leaf2', 'leaf3'), 0.2, 5, light_from=(7, 7, 7))
    outline_edges(c, 16, 14, 'leaf0', {'leaf1', 'leaf2', 'leaf3'})
    for x, y in ((5, 5), (9, 4), (12, 8), (4, 10), (8, 9), (11, 12), (6, 13)):
        c.dot('#e0689a', x, y)
        c.dot('#f8b0cc', x, y - 1)


def cedar(c: Canvas):
    """A cedar (2×3): dark blue-green branches in flat, drooping tiers, like the one by the
    convent gate."""
    c.rect('bark0', 15, 34, 3, 12)
    c.vline('bark1', 15, 34, 45)
    c.hline('bark0', 13, 19, 46)
    for top, half in ((2, 3), (7, 6), (13, 9), (19, 12), (26, 14), (32, 15)):
        for y in range(top, top + 6):
            droop = (y - top) / 5
            reach = round(half * (0.55 + 0.45 * droop))
            for x in range(16 - reach, 17 + reach):
                edge = abs(x - 16) >= reach - 1
                n = (x * 7 + y * 11) % 9
                lit = x < 16 and y - top < 3
                colour = 'cedar3' if lit and n < 4 else 'cedar2' if lit or n < 3 else 'cedar1'
                if y == top + 5 or (edge and n < 5):
                    colour = 'cedar0'
                c.dot(colour, x, y)
    outline_edges(c, 32, 40, 'cedar0', {'cedar1', 'cedar2', 'cedar3'})


def flower_bed(c: Canvas):
    """A 3×3 stretch of flower bed: low shrubs and flowers in dark soil, edged with a kerb of
    terracotta bricks (we see its top all round, and its face along the front)."""
    for row in range(3):
        for col in range(3):
            piece = Canvas(c.image, c.left + col * TILE, c.top + row * TILE)
            for y in range(16):  # round clumps of low shrub, 6px across, lit from the top-left
                for x in range(16):
                    X, Y = x + col * 16, y + row * 16
                    shift = 3 if (Y // 6) % 2 else 0
                    dx, dy = (X + shift) % 6 - 2.5, Y % 6 - 2.5
                    d = (dx * dx + dy * dy) ** 0.5
                    colour = 'leaf3' if d < 1.6 and dx + dy < -0.5 else 'leaf2' if d < 2 else 'leaf1' if d < 3 else 'leaf0'
                    if d >= 3.3 and (X + Y) % 3 == 0:
                        colour = 'soil0'
                    piece.dot(colour, x, y)
            for x, y in ((4, 5), (11, 9), (7, 13)):  # a few flowers
                fx, fy = (x + col * 5 + row * 3) % 16, (y + row * 7) % 16
                piece.dot('#f0c860' if (fx + fy) % 2 else '#f07048', fx, fy)
            if row == 0:
                piece.hline('roof0', 0, 15, 0)
                piece.hline('roof3', 0, 15, 1)
                piece.hline('roof1', 0, 15, 2)
            if row == 2:  # the kerb's face towards us
                piece.hline('roof3', 0, 15, 12)
                piece.hline('roof1', 0, 15, 13)
                piece.hline('roof0', 0, 15, 14)
                piece.hline('line2', 0, 15, 15)
                for x in range(3 if col == 0 else 1, 16, 6):
                    piece.dot('roof0', x, 13)
            if col == 0:
                piece.vline('roof0', 0, 0, 14)
                piece.vline('roof3', 1, 0, 14)
                piece.vline('roof1', 2, 1, 14)
            if col == 2:
                piece.vline('roof1', 13, 1, 14)
                piece.vline('roof2', 14, 0, 14)
                piece.vline('roof0', 15, 0, 14)


# (name, width, height in tiles, draw)
# The convent garden's cat: a ginger tabby curled up asleep, its head on its paws on the left,
# its tail wrapped round the front.
CAT = [
    '................',
    '................',
    '................',
    '................',
    '..#...#.........',
    '.#l#.#o#........',
    '.#llloo######...',
    '#llllooooOooo##.',
    '#leelleeooOoooo#',
    '#lllwwloooOOooo#',
    '.#llwpwloooooOo#',
    '..#wwwllooooooo#',
    '.#ooo###ooooOo#.',
    '#ooooooolll###..',
    '.##########.....',
    '................',
]
CAT_INK = {'#': '#5a3418', 'l': '#f0aa60', 'o': '#d8843c', 'O': '#a85a24', 'e': '#5a3418', 'w': '#fbe8d0', 'p': '#e88878'}


def cat(c: Canvas):
    """1×1: the convent garden's cat, asleep on the warm path."""
    for y, row in enumerate(CAT):
        for x, ch in enumerate(row):
            if ch != '.':
                c.dot(CAT_INK[ch], x, y)


PIECES = [
    ('cat', 1, 1, cat),
    ('bush', 2, 2, bush),
    ('shrub', 1, 1, shrub),
    ('cedar', 2, 3, cedar),
    ('flower-bed', 3, 3, flower_bed),
    ('garden-wall', 10, 1, garden_wall),
    ('gazebo', 3, 4, gazebo),
    ('plane', 3, 3, plane_tree),
    ('palm', 3, 4, palm),
    ('jacaranda', 3, 3, jacaranda),
    ('orange', 1, 2, orange_tree),
]
