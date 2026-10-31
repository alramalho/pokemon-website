"""The townhouses of Odivelas, built from a spec each, and the rooftops behind them."""

from common import AZULEJO, PLASTER, TILE, TRIM, WOOD, Canvas, roof_courses, window
from studio import ellipse


# Every building. Doors sit in the middle of tile `door` (counted from the left).
#   upper:  'each' (a balcony per window), 'long' (one balcony across), 'shutters' (no balconies)
#   ground: 'door', 'shop' (awning, shop window and door) or 'windows'
#   trim:   painted pilasters and bands (like the cream-and-orange houses of Odivelas)
#   sash:   painted window frames
#   frame:  what frames the windows and door, and runs along the cornice, if not limestone
#   roof:   'black' for a roof of black tiles instead of terracotta, 'lab' for a flat one with skylights
#   hoods:  little hoods over the ground floor's windows
BUILDINGS = {
    'home':       dict(w=3, h=5, wall=('plaster', 'yellow'), trim='white', upper='shutters', ground='door', door=1, wood='green', sash='green', chimney='left'),
    # WORK is the odd one out on purpose: charred cedar boards (shou sugi ban), black, with bare
    # cedar shutters, frames and door. Not very Lisbon, but it's what you should look at first.
    # Upstairs it's a lab, so it has a lab's flat roof with skylights, and round windows.
    'work':       dict(w=3, h=5, wall=('charred',), upper='portholes', ground='door', door=1, wood='sugi', sash='sugi', frame='cedar', roof='lab', hoods=True),
    'arts':       dict(w=4, h=5, wall=('plaster', 'ochre'), trim='white', upper='each', ground='door', door=1, wood='brown', dormer=True),
    'camara':     dict(w=5, h=7, wall=('plaster', 'white'), trim='ochre', upper='long', ground='door', door=2, wood='brown', sash='green', civic=True),
    'cafe':       dict(w=6, h=5, wall=('plaster', 'cream'), trim='orange', upper='each', ground='shop', door=3, wood='brown', awning=('#c83838', '#f8f4e8')),
    'cream-orange':      dict(w=3, h=5, wall=('plaster', 'cream'), trim='orange', upper='shutters', ground='windows', wood='green', sash='green'),
    'cream-orange-tall': dict(w=4, h=7, wall=('plaster', 'cream'), trim='orange', upper='long', ground='windows', wood='green', sash='green', dormer=True),
    'cream-narrow':      dict(w=2, h=5, wall=('plaster', 'cream'), trim='orange', upper='each', ground='windows', wood='green', chimney='left'),
    'ochre-white':       dict(w=3, h=5, wall=('plaster', 'ochre'), trim='white', upper='each', ground='windows', wood='green', sash='green'),
    'ochre-wide':        dict(w=4, h=5, wall=('plaster', 'ochre'), trim='white', upper='shutters', ground='windows', wood='brown'),
    'yellow-narrow':     dict(w=2, h=5, wall=('plaster', 'yellow'), trim='white', upper='shutters', ground='windows', wood='green', sash='green'),
    'yellow-tall':       dict(w=3, h=7, wall=('plaster', 'yellow'), trim='white', upper='each', ground='windows', wood='brown', chimney='left'),
    'white-ochre':       dict(w=3, h=7, wall=('plaster', 'white'), trim='ochre', upper='shutters', ground='windows', wood='green', sash='green'),
    'salmon':            dict(w=3, h=5, wall=('plaster', 'salmon'), trim='white', upper='shutters', ground='windows', wood='brown', sash='brown'),
    'red-narrow':        dict(w=2, h=5, wall=('plaster', 'red'), trim='white', upper='shutters', ground='windows', wood='green', sash='green'),
}


def shutters(c: Canvas, x: int, y: int, w: int, h: int, wood: tuple):
    """Louvred wooden shutters either side of a window."""
    dark, mid, light = wood
    for sx in (x - 4, x + w + 1):
        c.outline('line', sx, y, 4, h)
        for yy in range(y + 1, y + h - 1):
            c.hline(light if yy % 2 else mid, sx + 1, sx + 2, yy)
        c.vline(dark, sx + 2, y + 1, y + h - 2)


def balcony(c: Canvas, x0: int, x1: int, top: int):
    """A wrought-iron balcony: rail, bars, and a stone slab."""
    c.hline('line', x0, x1, top)
    for x in range(x0, x1 + 1, 2):
        c.vline('line', x, top + 1, top + 5)
    c.hline('lime0', x0 - 1, x1 + 1, top + 6)
    c.hline('lime2', x0 - 1, x1 + 1, top + 7)
    c.hline('line', x0 - 1, x1 + 1, top + 8)


def charred(c: Canvas, x0: int, y0: int, x1: int, y1: int):
    """Charred cedar boards, standing on end: a dark seam between boards 4px wide, and across
    each board the cracks of burnt wood, like alligator skin, catching a little light."""
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            board, i = divmod(x - x0, 4)
            if i == 3:
                colour = 'char0'  # the seam
            elif (y + board * 3) % 4 == 0:
                colour = 'char0' if i != 1 or (y + board) % 3 else 'char1'  # a crack across the board
            elif (y + board * 3) % 4 == 1 and i == 1:
                colour = 'char3' if (x * 5 + y * 3) % 7 else 'char4'  # the scale's raised edge, shining
            else:
                colour = 'char2' if i == 0 else 'char1'
            c.dot(colour, x, y)
    c.hline('char0', x0, x1, y0)


def wall(c: Canvas, spec: tuple, x0: int, y0: int, x1: int, y1: int):
    """Fill the facade with azulejos (in one of four patterns), lime-washed plaster, or charred
    boards."""
    if spec[0] == 'charred':
        charred(c, x0, y0, x1, y1)
    elif spec[0] == 'azulejo':
        white, light, mid, dark = AZULEJO[spec[1]]
        pattern = spec[2]
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                i, j = x % 4, y % 4
                if pattern == 'diamond':
                    colour = light if (i, j) == (1, 1) else mid if (i, j) in ((1, 0), (0, 1), (2, 1), (1, 2)) else white
                elif pattern == 'dots':
                    colour = mid if (i, j) == (1, 1) else light if (i, j) in ((3, 3),) else white
                elif pattern == 'tile':  # plain glazed tiles with white grout
                    colour = white if i == 3 or j == 3 else mid if (i, j) == (0, 0) else light
                else:  # 'check'
                    colour = mid if (x // 2 + y // 2) % 2 else white
                    if colour == white and (i, j) == (0, 0):
                        colour = light
                c.dot(colour, x, y)
        for x in range(x0, x1 + 1):
            c.dot(dark if x % 4 == 1 else light, x, y0)  # shadow under the cornice
    else:
        dark, mid, light = PLASTER[spec[1]]
        c.rect(mid, x0, y0, x1 - x0 + 1, y1 - y0 + 1)
        for y in range(y0, y1 + 1):  # a little texture in the lime wash
            for x in range(x0, x1 + 1):
                if (x * 7 + y * 13) % 29 == 0:
                    c.dot(light, x, y)
                elif (x * 11 + y * 5) % 37 == 0:
                    c.dot(dark, x, y)
        c.hline(dark, x0, x1, y0)
        c.vline(light, x0, y0 + 1, y1)


def wall_shadow(c: Canvas, spec: tuple, x0: int, x1: int, y: int):
    """Darken one row of wall, e.g. under a balcony slab."""
    for x in range(x0, x1 + 1):
        if spec[0] == 'charred':
            c.dot('char0', x, y)
        elif spec[0] == 'azulejo':
            _, _, mid, dark = AZULEJO[spec[1]]
            c.dot(dark if x % 4 == 1 else mid, x, y)
        else:
            c.dot(PLASTER[spec[1]][0], x, y)


def door(c: Canvas, cx: int, top: int, bottom: int, wood: tuple, frame: tuple = ('lime0', 'lime1')):
    """A door 14px wide centred on cx: limestone frame (or `frame`), transom window, two
    panelled leaves."""
    dark, mid, light = wood
    x = cx - 7
    c.outline('line', x, top, 14, bottom - top + 1)
    c.rect(frame[0], x + 1, top + 1, 12, bottom - top)
    c.vline(frame[1], x + 12, top + 1, bottom)
    c.outline('line', x + 2, top + 3, 10, 5)
    c.rect('glass1', x + 3, top + 4, 8, 3)
    c.dot('glass2', x + 3, top + 4)
    for bx in (x + 5, x + 8):
        c.vline(frame[0], bx, top + 4, top + 6)
    leaf_top = top + 8
    c.outline('line', x + 2, leaf_top, 10, bottom - leaf_top + 1)
    c.rect(mid, x + 3, leaf_top + 1, 8, bottom - leaf_top)
    c.vline(dark, x + 6, leaf_top + 1, bottom)
    c.vline(dark, x + 7, leaf_top + 1, bottom)
    panel = (bottom - leaf_top - 4) // 2
    for px in (x + 3, x + 8):
        c.outline(dark, px, leaf_top + 2, 3, panel)
        c.vline(light, px, leaf_top + 2, leaf_top + 1 + panel)
        c.outline(dark, px, leaf_top + 3 + panel, 3, panel)
        c.vline(light, px, leaf_top + 3 + panel, leaf_top + 2 + 2 * panel)
    c.dot('gold', x + 5, leaf_top + panel + 1)
    c.dot('gold', x + 8, leaf_top + panel + 1)


FRAMES = {  # light and shade; the cornice's three courses; the band between floors; window sills
    'lime': (('lime0', 'lime1'), ('lime0', 'lime1', 'lime2'), ('lime0', 'lime2'), ('lime0', 'lime2')),
    'cedar': (('sugi2', 'sugi1'), ('char3', 'char2', 'char1'), ('char3', 'char0'), ('sugi2', 'sugi0')),  # and charred wood
}
BLACK_ROOF = {'roof0': 'char0', 'roof1': 'char1', 'roof2': 'char2', 'roof3': 'char3', 'roof4': 'char4'}


def lab_roof(c: Canvas, W: int):
    """A flat roof seen from above, like a POKéMON lab's: a concrete parapet round a grid of
    skylights, and a boxy unit humming on one side."""
    c.outline('line', 0, 0, W, 19)
    c.rect('#a4a8b4', 1, 1, W - 2, 17)                                     # the parapet's top
    c.hline('#c8ccd6', 1, W - 2, 1)
    c.rect('#868a98', 3, 3, W - 6, 13)                                     # the roof, inside it
    c.hline('#6c707e', 3, W - 4, 3)
    for px in range(4, W - 16, 6):                                         # skylights
        for py in (5, 10):
            c.rect('#7a8296', px, py, 5, 4)
            c.rect('#c4d4e6', px + 1, py + 1, 3, 2)
            c.dot('#eef4fa', px + 1, py + 1)
    ux = W - 13                                                            # the unit: a vent on a box
    c.outline('line', ux, 4, 9, 10)
    c.rect('#a85a48', ux + 1, 5, 7, 8)
    c.hline('#c87a62', ux + 1, ux + 7, 5)
    c.vline('#7a3a2e', ux + 7, 6, 12)
    for y in (8, 10):
        c.hline('#5a2a22', ux + 2, ux + 6, y)
    c.hline('#5c606c', 1, W - 2, 18)                                       # its edge, in shadow


def porthole(c: Canvas, cx: int, cy: int, frame: tuple):
    """A round window, framed in `frame`."""
    ellipse(c, 'line', cx, cy, 6, 6)
    ellipse(c, frame[0], cx, cy, 5, 5)
    ellipse(c, 'glass1', cx, cy, 3.5, 3.5)
    c.dot('glass2', cx - 2, cy - 2)
    c.dot('glass2', cx - 1, cy - 2)
    c.dot('glass2', cx - 2, cy - 1)
    c.hline('glass0', cx - 2, cx + 2, cy - 3)


def building(c: Canvas, spec: dict):
    W, H = spec['w'] * TILE, spec['h'] * TILE
    wood = WOOD[spec['wood']]
    frame, cornice, band, sill = FRAMES[spec.get('frame', 'lime')]
    if spec.get('roof') == 'black':  # the same tiles, in black: draw them through a translation
        dot = c.dot
        c.dot = lambda colour, x, y: dot(BLACK_ROOF.get(colour, colour), x, y) if y < 19 else dot(colour, x, y)

    if spec.get('roof') == 'lab':
        lab_roof(c, W)
    else:
        pitched_roof(c, spec, W)

    # Cornice between roof and facade.
    if spec.get('roof') == 'black':
        del c.dot  # back to the Canvas's own
    c.hline('line', 0, W - 1, 19)
    c.hline(cornice[0], 0, W - 1, 20)
    c.hline(cornice[1], 0, W - 1, 21)
    c.hline(cornice[2], 0, W - 1, 22)
    c.hline('line', 0, W - 1, 23)

    facade(c, spec, W, H, wood, frame, band, sill)


def pitched_roof(c: Canvas, spec: dict, W: int):
    """A roof of terracotta tiles (or black ones), with a chimney and maybe a dormer."""
    c.hline('line', 1, W - 2, 0)
    c.hline('roof4', 1, W - 2, 1)  # ridge catching the light
    c.hline('roof3', 1, W - 2, 2)
    roof_courses(c, 1, W - 2, 3, 3)
    c.hline('roof0', 1, W - 2, 18)
    c.vline('roof4', 1, 1, 17)
    c.vline('roof0', W - 2, 1, 18)
    c.vline('line', 0, 1, 19)
    c.vline('line', W - 1, 1, 19)
    cx = 5 if spec.get('chimney') == 'left' else W - 13
    c.outline('line', cx, 2, 7, 9)
    c.rect('lime0', cx + 1, 3, 5, 7)
    c.vline('lime1', cx + 5, 3, 9)
    c.hline('roof0', cx, cx + 6, 2)
    c.hline('roof1', cx + 1, cx + 5, 3)
    c.hline('lime2', cx + 1, cx + 5, 9)
    if spec.get('dormer'):  # a little attic window poking out of the roof
        dx = W // 2 - 6
        c.outline('line', dx, 6, 12, 12)
        c.rect('lime0', dx + 1, 7, 10, 10)
        c.rect('glass1', dx + 3, 9, 6, 6)
        c.hline('glass0', dx + 3, dx + 8, 9)
        c.dot('glass2', dx + 3, 10)
        c.hline('roof1', dx - 1, dx + 12, 5)
        c.hline('roof0', dx - 1, dx + 12, 6)


def facade(c: Canvas, spec: dict, W: int, H: int, wood: tuple, frame: tuple, band: tuple, sill: tuple):
    """The walls, the windows and the door."""
    wall(c, spec['wall'], 1, 24, W - 2, H - 2)
    c.vline('line', 0, 24, H - 1)
    c.vline('line', W - 1, 24, H - 1)
    trim = TRIM.get(spec.get('trim'))
    sash = WOOD[spec['sash']][0] if spec.get('sash') else 'lime1'
    if trim:  # corner pilasters
        for x0 in (1, W - 4):
            c.rect(trim[1], x0, 24, 3, H - 25)
            c.vline(trim[2], x0, 24, H - 2)
            c.vline(trim[0], x0 + 2, 24, H - 2)

    # Upper floors: one per 28px, windows spread evenly across the width.
    floors = 1 if spec['h'] == 5 else 2
    ground_top = 24 + floors * 28
    count = spec['w'] - 1
    centres = [round((k + 0.5) * W / count) for k in range(count)]
    for f in range(floors):
        top = 24 + f * 28
        for cxw in centres:
            if spec['upper'] == 'portholes':
                porthole(c, cxw, top + 11, frame)
            elif spec['upper'] == 'shutters':
                window(c, cxw - 5, top + 3, 11, 18, sash=sash, frame=frame)
                shutters(c, cxw - 5, top + 3, 11, 18, wood)
            else:
                window(c, cxw - 6, top + 2, 13, 20, sash=sash, frame=frame)
                if spec['upper'] == 'each':
                    balcony(c, cxw - 7, cxw + 7, top + 14)
                    wall_shadow(c, spec['wall'], cxw - 8, cxw + 8, top + 23)
        if spec['upper'] == 'long':
            balcony(c, 3, W - 4, top + 14)
            wall_shadow(c, spec['wall'], 2, W - 3, top + 23)
        c.hline(trim[2] if trim else band[0], 1, W - 2, top + 26)  # band between floors
        c.hline(trim[0] if trim else band[1], 1, W - 2, top + 27)

    # Ground floor.
    bottom = H - 1
    door_tile = spec.get('door')
    plinth_gaps = []
    if spec['ground'] == 'shop':
        stripe_a, stripe_b = spec['awning']
        for x in range(1, W - 1):  # striped awning with a scalloped edge
            colour = stripe_a if (x // 4) % 2 == 0 else stripe_b
            c.vline(colour, x, ground_top + 1, ground_top + 6)
            if x % 4 in (1, 2):
                c.dot(colour, x, ground_top + 7)
        c.hline('line', 0, W - 1, ground_top)
        c.hline('line', 1, W - 2, ground_top + 8)
        for x in range(1, W - 1):
            if x % 4 in (1, 2):
                c.dot('line', x, ground_top + 8 if x % 4 == 0 else ground_top + 8)
        # Shop window across the width, leaving room for the door.
        dx0 = door_tile * TILE + 1
        for x0, x1 in ((2, dx0 - 2), (dx0 + 15, W - 3)):
            if x1 - x0 < 8:
                continue
            c.outline('line', x0, ground_top + 11, x1 - x0 + 1, bottom - ground_top - 17)
            c.rect('glass1', x0 + 1, ground_top + 12, x1 - x0 - 1, bottom - ground_top - 19)
            c.hline('glass0', x0 + 1, x1 - 1, ground_top + 12)
            c.rect('glass2', x0 + 2, ground_top + 13, 2, 3)
            c.hline('lime0', x0, x1, bottom - 6)
        door(c, door_tile * TILE + 8, ground_top + 10, bottom, wood)
        plinth_gaps.append((door_tile * TILE + 1, door_tile * TILE + 14))
    else:
        for t in range(spec['w']):
            centre = t * TILE + 8
            if spec['ground'] == 'door' and t == door_tile:
                door(c, centre, ground_top + 2, bottom, wood, frame)
                plinth_gaps.append((centre - 7, centre + 6))
            else:
                window(c, centre - 4, ground_top + 3, 9, 15, bars=not spec.get('sash'), sash=sash, frame=frame)
                if spec.get('hoods'):  # a little flat hood over the window
                    c.rect(wood[1], centre - 6, ground_top + 1, 13, 2)
                    c.hline(wood[2], centre - 6, centre + 6, ground_top + 1)
                    c.hline('line', centre - 6, centre + 6, ground_top + 3)
                c.hline(sill[0], centre - 5, centre + 5, ground_top + 18)
                c.hline(sill[1], centre - 5, centre + 5, ground_top + 19)

    # Base along the bottom, broken by any door: a painted band, or stone with joints.
    for x in range(1, W - 1):
        if any(a <= x <= b for a, b in plinth_gaps):
            continue
        if trim:
            c.dot(trim[0], x, bottom - 6)
            for y in range(bottom - 5, bottom):
                c.dot(trim[2] if y == bottom - 5 else trim[1], x, y)
        else:
            c.dot('lime2', x, bottom - 6)
            for y in range(bottom - 5, bottom):
                c.dot('stone0' if x % 8 == 7 and y > bottom - 5 else 'stone2' if y == bottom - 5 else 'stone1', x, y)
        c.dot('line2', x, bottom)

    if spec.get('civic'):  # the town hall: coat of arms over the door, and the flag
        mid = spec['door'] * TILE + 8
        c.outline('line', mid - 5, ground_top - 9, 10, 8)
        c.rect('lime0', mid - 4, ground_top - 8, 8, 6)
        c.rect('#4868b8', mid - 2, ground_top - 7, 4, 4)
        c.dot('gold', mid - 1, ground_top - 6)
        c.dot('gold', mid, ground_top - 5)
        pole = W - 10
        c.vline('line', pole, 1, 22)
        c.dot('gold', pole, 0)
        c.rect('#2a7a3a', pole + 1, 2, 4, 7)   # Portuguese flag: green, red, and the gold sphere
        c.rect('#c83030', pole + 5, 2, 5, 7)
        c.rect('gold', pole + 4, 4, 2, 3)


def rooftops(c: Canvas):
    """Roofs of the buildings further back, filling the gaps above shorter ones."""
    roof_courses(c, 0, 15, 0, 4, height=4)


def roof_ridge(c: Canvas):
    """Rooftops where one roof ends and the next begins: a shadowed gutter, then a ridge."""
    roof_courses(c, 0, 15, 0, 4, height=4)
    c.hline('line', 0, 15, 0)
    c.hline('roof4', 0, 15, 1)
    c.hline('roof3', 0, 15, 2)


def roof_chimney(c: Canvas):
    """Rooftops with a little white chimney poking up."""
    roof_courses(c, 0, 15, 0, 4, height=4)
    c.outline('line', 5, 3, 6, 9)
    c.rect('lime0', 6, 4, 4, 7)
    c.vline('lime1', 9, 4, 10)
    c.hline('roof0', 5, 10, 3)
    c.hline('lime2', 6, 9, 10)
    c.hline('roof0', 4, 11, 12)


PIECES = [(name, spec['w'], spec['h'], lambda c, spec=spec: building(c, spec)) for name, spec in BUILDINGS.items()]
PIECES += [
    ('rooftops', 1, 1, rooftops),
    ('roof-ridge', 1, 1, roof_ridge),
    ('roof-chimney', 1, 1, roof_chimney),
]
