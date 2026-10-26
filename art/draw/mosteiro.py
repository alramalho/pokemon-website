"""The Mosteiro de Odivelas, as seen from the square: a U around a little courtyard.
Built from parts that the map puts together: the church with its gothic apse and chapels
rounding out into the square (the left arm), the long white convent wing with its
colonnade (the back), and the east wing coming forward to face the square (the right arm),
the colonnade turning the corner down its side. Under the east wing, a lane runs to a closed
gate in the wall of the convent's garden; the statue of the Rainha Santa Isabel stands in
front, and the cloister courtyard lies among the roofs behind."""
import math

from PIL import Image

from common import AZULEJO, GAME, TILE, WOOD, Canvas, emerald_tile, outline_edges, pointed_arch, roof_courses, window


def convent_upper(c: Canvas):
    """Eaves, white wall, and two floors of small windows (rows 0–2 of a convent column)."""
    c.hline('roof0', 0, 15, 0)
    c.hline('line', 0, 15, 1)
    c.hline('lime0', 0, 15, 2)
    c.hline('lime2', 0, 15, 3)
    c.rect('conv1', 0, 4, 16, 44)
    c.hline('conv0', 0, 15, 4)
    for top in (9, 29):
        c.outline('line', 4, top, 9, 13)
        c.rect('lime0', 5, top + 1, 7, 11)
        c.rect('glass1', 6, top + 2, 5, 9)
        c.hline('glass0', 6, 10, top + 2)
        c.vline(WOOD['green'][0], 8, top + 2, top + 10)
        c.hline(WOOD['green'][0], 6, 10, top + 5)
        c.dot('glass2', 6, top + 3)


def convent(c: Canvas):
    """One 16px column of the convent wing (1×4): windows up top, a barred window below."""
    convent_upper(c)
    c.rect('conv1', 0, 48, 16, 16)
    window(c, 4, 49, 9, 10, bars=True)
    c.hline('apse2', 0, 15, 59)
    c.rect('apse1', 0, 60, 16, 3)
    c.hline('line2', 0, 15, 63)


def colonnade(c: Canvas):
    """One column of the convent's colonnade (1×4): windows up top, then a lean-to roof over
    a shady walk behind a white stone column."""
    convent_upper(c)
    roof_courses(c, 0, 15, 44, 1, height=4)
    c.hline('line', 0, 15, 48)
    c.rect('#6c6874', 0, 49, 16, 13)
    c.rect('#58545f', 0, 49, 16, 3)  # the shade under the roof
    c.rect('lime0', 6, 50, 4, 12)
    c.vline('lime2', 9, 50, 61)
    c.hline('lime0', 5, 10, 49)
    c.hline('lime2', 5, 10, 61)
    c.rect('apse2', 0, 62, 16, 2)
    c.hline('line2', 0, 15, 63)


def lancet(c: Canvas, cx: int, top: int, bottom: int, half: int = 2):
    """A tall, narrow gothic window."""
    pointed_arch(c, cx, top - 1, bottom + 1, half + 1, 'apse0', spring_at=0.12)
    pointed_arch(c, cx, top, bottom, half, 'glass0', spring_at=0.12)
    c.vline('glass1', round(cx - half), top + 4, bottom - 2)


def apse(c: Canvas, x0: int, x1: int, roof_top: int, eave: int, base: int, side: int):
    """A polygonal apse seen from the square, from x0 to x1: a hipped cap of tiles narrowing
    towards the top, then three faces of limestone (the middle one catching the light) with
    weathered buttresses where they meet, standing on a plinth at `base`."""
    for y in range(roof_top, eave):
        inset = round((eave - y) * (x1 - x0) / 2 / (eave - roof_top) * 0.7)
        for x in range(x0 - 2 + inset, x1 + 3 - inset):
            k = (x + ((y - roof_top) // 4) * 4) % 8
            colour = ('roof1', 'roof3', 'roof3', 'roof2', 'roof2', 'roof2', 'roof1', 'roof0')[k]
            c.dot('roof0' if (eave - y) % 4 == 1 else colour, x, y)
        c.dot('line', x0 - 3 + inset, y)
        c.dot('line', x1 + 3 - inset, y)
    c.hline('line', x0 - 2, x1 + 2, eave)
    for y in range(eave + 1, base):
        for x in range(x0, x1 + 1):
            face = 0 if x < x0 + side else 2 if x > x1 - side else 1
            colour = ('apse1', 'apse3', 'apse1')[face] if (x + (y // 6) * 6) % 12 else 'apse0'
            if y % 6 == 0:
                colour = ('apse0', 'apse2', 'apse0')[face]
            if y > base - 14 and (x * 7 + y * 3) % 11 == 0:
                colour = 'weather1'  # rain splashed up from the ground
            c.dot(colour, x, y)
    for bx in (x0 + side - 3, x1 - side - 1):  # buttresses at the corners, weathered dark
        for y in range(eave, base):
            step = 1 if y > (eave + base) // 2 else 0
            for x in range(bx - step, bx + 5 + step):
                streak = (x * 7 + y * 3) % 9 == 0 or (y > eave + 20 and (x + y) % 5 == 0)
                c.dot('weather0' if streak else 'apse2' if x < bx + 2 else 'apse1', x, y)
            c.dot('line', bx - step - 1, y)
            c.dot('line', bx + 5 + step, y)
        c.hline('line', bx - 1, bx + 5, eave - 1)
    c.rect('apse0', x0, base - 4, x1 - x0 + 1, 4)
    c.hline('weather1', x0, x1, base - 4)
    c.hline('line', x0 - 1, x1 + 1, base)
    c.vline('line', x0 - 1, eave, base)
    c.vline('line', x1 + 1, eave, base)


def church(c: Canvas):
    """The church (7×8): the white gable of the nave behind, and in front its east end
    rounding out into the square. The tall apse in the middle; on each side a smaller chapel
    with its own little roof, set a step back; and at the edges a low weathered wall, a step
    further back, meeting the convent. The corners at the bottom are left open: they're
    pavement, so the church stands out into the square as a curve rather than a box."""
    W = 112
    roof_courses(c, 0, W - 1, 0, 14)
    # The nave's white gable end, with its round window.
    for y in range(4, 70):
        half = min(50, round((y - 4) * 1.35))
        for x in range(56 - half, 56 + half):
            edge = x in (56 - half, 56 + half - 1)
            c.dot('line' if edge else 'conv2' if x < 56 else 'conv1', x, y)
    for y in range(18, 29):
        for x in range(50, 62):
            d = math.hypot(x + 0.5 - 56, y + 0.5 - 23)
            if d < 5.5:
                c.dot('line' if d > 4.5 else 'lime2' if d > 3.5 else 'conv0', x, y)
    pointed_arch(c, 56, 30, 48, 8, 'line', spring_at=0.5)
    pointed_arch(c, 56, 32, 48, 6, 'glass0', spring_at=0.5)
    c.vline('lime1', 56, 34, 48)
    # The low walls at the edges, where the church meets the convent.
    for x0, x1 in ((0, 9), (W - 10, W - 1)):
        roof_courses(c, x0, x1, 70, 3, height=5)
        c.hline('line', x0, x1, 85)
        for y in range(86, 100):
            for x in range(x0, x1 + 1):
                streak = (x * 5 + y * 3) % 7 == 0 or (x + y * 2) % 5 == 0
                c.dot('weather0' if streak else 'weather1' if y > 92 else 'apse1', x, y)
        c.hline('apse0', x0, x1, 99)
        c.hline('line', x0, x1, 100)
    # The two chapels, then the apse in front of them.
    apse(c, 9, 35, 60, 75, 111, 6)
    apse(c, W - 36, W - 10, 60, 75, 111, 6)
    lancet(c, 22, 86, 104, 1)
    lancet(c, W - 23, 86, 104, 1)
    apse(c, 32, 79, 36, 57, 127, 10)
    lancet(c, 51, 68, 108, 2)
    lancet(c, 60, 68, 108, 2)
    for y in range(62, 67):  # the trefoil above the pair
        c.dot('apse0', 55, y)
        c.dot('apse0', 56, y)
    lancet(c, 37, 76, 106, 1)
    lancet(c, 74, 76, 106, 1)


def wing_roof(c: Canvas):
    """The east wing's roof seen from above (4×1, repeated down the wing): its ridge runs away
    from us, so the tiles run in columns, the left slope in the light and the right in shade."""
    W = 64
    darker = {'roof4': 'roof3', 'roof3': 'roof2', 'roof2': 'roof1', 'roof1': 'roof0', 'roof0': 'roof0'}
    for x in range(2, W - 2):
        column = (x - 2) // 5
        k0 = 4 if column % 2 else 0
        for y in range(16):
            k = (y + k0) % 8
            colour = ('roof1', 'roof3', 'roof3', 'roof2', 'roof2', 'roof2', 'roof1', 'roof0')[k]
            if (x - 2) % 5 == 4:
                colour = 'roof1' if k in (1, 2, 3) else 'roof0'  # where one column overlaps the next
            if 29 <= x <= 34:  # ridge tiles
                colour = 'roof4' if x == 30 and k in (0, 1, 2) else 'roof3' if x < 32 else 'roof2'
                if k == 7:
                    colour = 'roof0'
            c.dot(colour if x < 32 else darker[colour], x, y)
    for y in range(16):
        c.dot('line', 0, y)
        c.dot('roof0', 1, y)
        c.dot('roof0', W - 2, y)
        c.dot('line', W - 1, y)
        c.dot('roof0', 28, y)
        c.dot('roof0', 35, y)


def wing_end(c: Canvas):
    """The end of the east wing (4×5), facing the square: a plain white facade with two
    floors of windows, and on the ground floor a wall of blue-and-white azulejos with barred
    windows (the colonnade runs down the other side of the wing, not this one)."""
    W, H = 64, 80
    white, light, mid, dark = AZULEJO['blue']
    # Eaves, then the white wall with two floors of windows.
    c.hline('roof0', 0, W - 1, 0)
    c.hline('line', 0, W - 1, 1)
    c.hline('lime0', 0, W - 1, 2)
    c.hline('lime2', 0, W - 1, 3)
    c.rect('conv1', 0, 4, W, 46)
    c.hline('conv0', 0, W - 1, 4)
    for top in (8, 29):
        for wx in (8, 45):
            c.outline('line', wx, top, 11, 13)
            c.rect('lime0', wx + 1, top + 1, 9, 11)
            c.rect('glass1', wx + 2, top + 2, 7, 9)
            c.hline('glass0', wx + 2, wx + 8, top + 2)
            c.vline(WOOD['green'][0], wx + 5, top + 2, top + 10)
            c.hline(WOOD['green'][0], wx + 2, wx + 8, top + 5)
            c.dot('glass2', wx + 2, top + 3)
    c.hline('lime0', 0, W - 1, 50)  # a band between the white wall and the azulejos
    c.hline('lime1', 0, W - 1, 51)
    c.hline('line2', 0, W - 1, 52)
    # Downstairs: azulejos (4px tiles with a flower in the middle), a barred window, columns.
    for y in range(53, H - 3):
        for x in range(W):
            tx, ty = x % 4, (y - 53) % 4
            colour = mid if (tx, ty) in ((1, 1), (2, 2)) else dark if (tx, ty) in ((2, 1), (1, 2)) else light if tx == 0 or ty == 0 else white
            if y < 56:  # shade under the slab
                colour = dark if colour in (mid, light) else mid
            c.dot(colour, x, y)
    for wx in (9, 45):
        c.outline('line', wx, 58, 10, 13)
        c.rect(WOOD['brown'][1], wx + 1, 59, 8, 11)
        c.rect('glass0', wx + 2, 60, 6, 9)
        for bx in range(wx + 3, wx + 8, 2):
            c.vline('line2', bx, 60, 68)
    # No columns on this side, just the azulejo panel framed in white plaster.
    c.rect('conv1', 0, 53, 4, H - 56)
    c.rect('conv1', W - 4, 53, 4, H - 56)
    c.hline('lime0', 0, W - 1, 53)
    c.hline('conv0', 0, W - 1, 54)
    c.vline('conv0', 4, 55, H - 4)
    c.vline('conv0', W - 5, 55, H - 4)
    c.hline('apse2', 0, W - 1, H - 3)
    c.hline('apse1', 0, W - 1, H - 2)
    c.hline('line2', 0, W - 1, H - 1)
    c.vline('line', 0, 2, H - 1)
    c.vline('line', W - 1, 2, H - 1)


def convent_wall(c: Canvas):
    """The convent's white garden wall with its stone coping, in ten pieces like the garden's:
    straight across (we see its face, and trees peeping over), straight up and down (we see
    its top along the tile's left edge, so flower beds meet it, and the convent's lawn on
    its right, as by the lane), the four corners, and
    the four ends (plain: where it stops, it's at the gate, whose posts finish it)."""
    def face(piece: Canvas, x0: int, x1: int):
        for x in range(x0, x1 + 1):
            for y in range(0, 6):  # the convent garden's trees behind the wall
                n = (x * 7 + y * 13 + (x // 5) * 3) % 11
                if y >= 3 or n > 2:
                    piece.dot('leaf0' if n < 4 else 'leaf1' if n < 8 else 'leaf2', x, y)
            piece.dot('line', x, 6)
            piece.dot('lime0', x, 7)
            piece.dot('lime2', x, 8)
            for y in range(9, 15):
                piece.dot('conv1' if (x * 3 + y * 5) % 23 else 'conv0', x, y)
            piece.dot('apse1', x, 15)

    def top(piece: Canvas, y0: int, y1: int, x: int = 5):
        for y in range(y0, y1 + 1):
            piece.dot('line', x, y)
            piece.rect('lime0', x + 1, y, 2, 1)
            piece.rect('lime1', x + 3, y, 2, 1)
            piece.dot('line', x + 5, y)

    pieces = [Canvas(c.image, c.left + i * TILE, c.top) for i in range(10)]
    for i in (0, 6, 7):
        face(pieces[i], 0, 15)
    for i in (1, 8, 9):  # up and down, it runs along the left edge, the lawn filling the rest
        pieces[i].paste(emerald_tile(1, 0).crop((6, 0, 16, 16)), 6, 0)
        top(pieces[i], 0, 15, x=0)
    face(pieces[2], 5, 15)  # ┌
    top(pieces[2], 7, 15)
    face(pieces[3], 0, 10)  # ┐
    top(pieces[3], 7, 15)
    face(pieces[4], 5, 15)  # └
    top(pieces[4], 0, 8)
    face(pieces[5], 0, 10)  # ┘
    top(pieces[5], 0, 8)


def east_gate(c: Canvas, open: bool = False):
    """The gate at the end of the lane (1×2), in the convent wall where it runs away from us
    (along the tile's left edge, like the wall): the tops of its two stone posts, the iron gate
    between them seen edge-on, with its spikes and lock, and the convent's lawn beyond. Open, the
    gate has swung in against the garden side and the calçada runs on through."""
    lawn = emerald_tile(1, 0).crop((8, 0, 16, 16))
    c.paste(lawn, 8, 0)
    c.paste(lawn, 8, 16)
    if open:
        cobbles = Image.open(GAME / 'art' / 'pieces' / 'calcada.png').convert('RGBA')
        c.paste(cobbles.crop((0, 0, 16, 16)), 0, 8)                           # the way through
        c.paste(cobbles.crop((0, 0, 16, 8)), 0, 16)
        for x in range(7, 16):  # the gate, swung in: its face, bars and rails, hung on the post
            for y in range(8, 15):
                if y in (8, 14) or x % 2:
                    c.dot('iron0', x, y)  # the lawn shows between the bars
            if x % 2:
                c.dot('iron1', x, 7)  # its spikes
        c.hline('iron2', 7, 15, 9)
        c.rect('gold', 13, 11, 2, 2)  # the lock, open
    else:
        for y in range(7, 25):  # the gate: a band of iron bars and rails
            c.dot('iron0', 0, y)
            c.dot('iron0', 5, y)
            for x in range(1, 5):
                c.dot('iron0' if y % 3 == 0 else 'iron2' if x < 3 else 'iron1', x, y)
            if y % 3 == 1:
                c.dot('iron0', 6, y)  # spikes along the top
        c.rect('gold', 2, 15, 2, 2)  # the lock
    for top in (0, 21):  # the posts: a capped top, then the face that looks our way
        c.outline('line', 0, top, 8, 4)
        c.rect('lime0', 1, top + 1, 6, 2)
        c.outline('line', 0, top + 3, 8, 5)
        c.rect('conv1', 1, top + 4, 6, 3)
        c.vline('conv2', 1, top + 4, top + 6)
        c.vline('conv0', 6, top + 4, top + 6)
    c.hline('line2', 0, 7, 29)


def lean_to(c: Canvas, y0: int, y1: int):
    """Rows y0..y1 of the colonnade's lean-to where it runs down the side of the east wing,
    seen from above: its tiles run down to the eave on the left, the wing's wall on the right."""
    for y in range(y0, y1 + 1):
        for x in range(1, 14):
            k = (y + (4 if (x - 1) // 5 % 2 else 0)) % 8
            colour = ('roof1', 'roof3', 'roof3', 'roof2', 'roof2', 'roof2', 'roof1', 'roof0')[k]
            if (x - 1) % 5 == 4:
                colour = 'roof1' if k in (1, 2, 3) else 'roof0'
            c.dot(colour, x, y)
        c.dot('line', 0, y)
        c.dot('roof0', 1, y)
        c.dot('shade0', 14, y)  # where it meets the wing's wall
        c.dot('line', 15, y)


def colonnade_corner(c: Canvas):
    """The corner of the U where the colonnade turns (1×4): the convent wing's upper floors,
    then the lean-to roof coming along from the left and bending down the side of the east
    wing, in one piece, like an L."""
    convent_upper(c)
    roof_courses(c, 0, 15, 44, 1, height=4)
    lean_to(c, 48, 63)
    for i in range(4):  # the hip where the two runs of roof meet
        c.dot('roof0', 1 + i, 48 - i)
    c.vline('line', 15, 44, 63)


def colonnade_side(c: Canvas):
    """The colonnade coming round the corner of the U, down the inner side of the east wing
    (1×5, beside the wing's end): its lean-to roof seen from above, ending in a hip, a triangle
    of tiles facing the square, then the eave, over the shade of the walk and two columns,
    level with the wing's ground floor."""
    eave, top = 52, 38  # the hip runs from the eave's outer corner up to the wing's wall
    hip = {x: eave - round(x * (eave - top) / 14) for x in range(16)}
    lean_to(c, 0, eave)
    for x in range(1, 15):  # the triangle: courses running across, like any roof facing us
        for y in range(hip[x], eave + 1):
            k = (x + (4 if (eave - y) // 4 % 2 else 0)) % 8
            colour = ('roof1', 'roof3', 'roof3', 'roof2', 'roof2', 'roof2', 'roof1', 'roof0')[k]
            c.dot('roof0' if (eave - y) % 4 == 3 else colour, x, y)
        c.dot('roof4', x, hip[x])  # the hip tiles along the diagonal
        c.dot('roof0', x, hip[x] - 1)
    c.hline('line', 0, 15, eave + 1)
    c.rect('shade1', 0, eave + 2, 16, 76 - eave - 1)
    c.rect('shade0', 0, eave + 2, 16, 3)
    for cx in (1, 10):  # two columns
        c.rect('lime0', cx, eave + 3, 3, 76 - eave - 3)
        c.vline('lime2', cx + 3, eave + 3, 75)
        c.hline('lime0', cx - 1, cx + 4, eave + 2)
        c.hline('lime2', cx - 1, cx + 4, 76)
    c.hline('apse2', 0, 15, 77)
    c.hline('apse1', 0, 15, 78)
    c.hline('line2', 0, 15, 79)
    c.vline('line', 0, 0, 79)
    c.vline('line', 15, 0, 76)


def statue(c: Canvas):
    """The Rainha Santa Isabel (2×4), in bronze gone green: crowned and veiled, holding up
    the fold of her robe where the bread turned to roses. She stands on a granite pedestal
    with a bronze plaque of her arms."""
    W = 32
    # The pedestal: a stepped granite block, lit from the left.
    c.rect('granite2', 9, 37, 14, 2)  # the slab she stands on
    c.hline('granite3', 9, 22, 37)
    c.rect('granite1', 7, 39, 18, 7)  # the upper block
    c.vline('granite2', 7, 39, 45)
    c.vline('granite0', 24, 39, 45)
    c.rect('granite1', 4, 46, 24, 16)  # the base, wider, with piers at the sides
    c.rect('granite2', 4, 46, 3, 16)
    c.rect('granite0', 25, 46, 3, 16)
    c.hline('granite3', 4, 27, 46)
    for x, y in ((9, 49), (20, 55), (13, 59), (22, 50), (6, 53)):
        c.dot('granite0', x, y)  # speckles in the granite
    c.outline('bronze0', 11, 48, 10, 11)  # the plaque with its coat of arms
    c.rect('bronze1', 12, 49, 8, 9)
    c.rect('bronze2', 14, 51, 4, 5)
    c.hline('bronze3', 14, 17, 50)
    c.hline('granite0', 4, 27, 62)
    # The queen. Her cloak first: from the veil over her shoulders, flaring out behind her.
    for y in range(9, 37):
        half = 4 + round((y - 9) * 0.24) if y > 11 else 3 + (y - 9)
        for x in range(16 - half, 16 + half):
            c.dot('bronze2' if x < 16 - half + 2 else 'bronze0' if x > 16 + half - 3 else 'bronze1', x, y)
    for y in range(14, 37):  # her gown in front, falling in folds
        half = 2 + round((y - 14) * 0.18)
        for x in range(16 - half, 16 + half):
            fold = (x - 16 + half) % 3 == 2 and y > 25
            c.dot('bronze1' if fold else 'bronze3' if x < 16 - half + 2 else 'bronze2', x, y)
    for x in range(12, 21):  # the fold of her skirt held up at the waist: the roses
        for y in range(18, 23):
            if abs(x - 16) + abs(y - 20) * 1.5 < 6:
                c.dot('bronze3' if (x + y) % 3 else 'bronze2', x, y)
    for x, y in ((12, 19), (20, 19)):  # her hands at the fold
        c.dot('bronze3', x, y)
        c.dot('bronze2', x, y + 1)
    for y in range(3, 10):  # head, with the veil down each side of her face
        half = 3 if 4 <= y <= 8 else 2
        for x in range(16 - half, 16 + half):
            c.dot('bronze1' if x in (16 - half, 16 + half - 1) else 'bronze3' if x < 16 else 'bronze2', x, y)
    c.dot('bronze0', 15, 6)  # eyes, cast down
    c.dot('bronze0', 17, 6)
    c.hline('bronze2', 13, 18, 1)  # the crown, with its points
    c.hline('bronze3', 13, 18, 2)
    for x in (13, 15, 16, 18):
        c.dot('bronze3', x, 0)
    outline_edges(c, W, 38, 'line', {'bronze0', 'bronze1', 'bronze2', 'bronze3'})


def bust(c: Canvas):
    """A bronze bust on a white stone pillar (1×2), in the flower bed by the gate."""
    for y in range(1, 13):  # a round head on a neck, broad shoulders in a jacket
        half = (2, 3, 3, 3, 3, 2, 1, 4, 5, 5, 5, 5)[y - 1]
        for x in range(8 - half, 8 + half):
            c.dot('bronze3' if x < 8 - half + 2 and y < 7 else 'bronze2' if x < 8 else 'bronze1', x, y)
    c.dot('bronze0', 9, 4)  # an eye, and the lapels
    c.vline('bronze0', 7, 8, 11)
    c.dot('bronze0', 8, 9)
    outline_edges(c, 16, 13, 'line', {'bronze1', 'bronze2', 'bronze3', 'bronze0'})
    c.rect('lime0', 3, 13, 10, 2)  # the pillar's cap, then the pillar
    c.outline('line', 2, 12, 12, 4)
    c.rect('conv1', 4, 16, 8, 14)
    c.vline('conv2', 4, 16, 29)
    c.vline('conv0', 11, 16, 29)
    c.vline('line', 3, 16, 30)
    c.vline('line', 12, 16, 30)
    c.hline('line', 3, 12, 30)
    c.hline('line2', 2, 13, 31)


def cloister(c: Canvas):
    """A 3×3 stretch: the cloister courtyard seen from above. The north side shows the
    arcade facing us; the other sides are the eaves of the roofs around it."""
    lawn = emerald_tile(1, 0)
    for row in range(3):
        for col in range(3):
            piece = Canvas(c.image, c.left + col * TILE, c.top + row * TILE)
            piece.paste(lawn)
            if row == 0:  # the arcade on the north side
                roof_courses(piece, 0, 15, 0, 1, height=5)
                piece.hline('line', 0, 15, 5)
                piece.rect('conv1', 0, 6, 16, 10)
                for ax in (4, 12):
                    pointed_arch(piece, ax, 8, 15, 3, '#58545f', spring_at=0.3)
                piece.hline('conv0', 0, 15, 15)
            if row == 2:
                roof_courses(piece, 0, 15, 11, 1, height=5)
                piece.hline('line', 0, 15, 10)
            if col == 0:
                for y in range(16):
                    for x in range(5):
                        piece.dot('roof2' if (x + y // 4) % 3 else 'roof1', x, y)
                    piece.dot('line', 5, y)
            if col == 2:
                for y in range(16):
                    for x in range(11, 16):
                        piece.dot('roof2' if (x + y // 4) % 3 else 'roof1', x, y)
                    piece.dot('line', 10, y)


# (name, width, height in tiles, draw)
PIECES = [
    ('church', 7, 8, church),
    ('convent', 1, 4, convent),
    ('colonnade', 1, 4, colonnade),
    ('cloister', 3, 3, cloister),
    ('wing-roof', 4, 1, wing_roof),
    ('wing-end', 4, 5, wing_end),
    ('colonnade-corner', 1, 4, colonnade_corner),
    ('colonnade-side', 1, 5, colonnade_side),
    ('convent-wall', 10, 1, convent_wall),
    ('east-gate', 1, 2, east_gate),
    ('east-gate-open', 1, 2, lambda c: east_gate(c, open=True)),
    ('statue', 2, 4, statue),
    ('bust', 1, 2, bust),
]
