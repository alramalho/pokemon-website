"""What every drawing shares: the palette, the Canvas, and helpers used across sections."""
import math
from pathlib import Path

from PIL import Image, ImageColor

GAME = Path(__file__).resolve().parents[2]
EMERALD_EXTERIOR = GAME / 'public' / 'assets' / 'emerald' / 'exterior.png'
TILE = 16


# Palette. Ramps go dark → light, like Emerald's (e.g. its roof: #c84050 #d86860 #e89070 #f8b880).
C = {
    'line': '#404868', 'line2': '#606078', 'clear': None,
    'roof0': '#903828', 'roof1': '#b85038', 'roof2': '#d06848', 'roof3': '#e88c60', 'roof4': '#f8b880',
    'lime0': '#f8f4e8', 'lime1': '#e0d8c0', 'lime2': '#b8ac90',
    'glass0': '#283858', 'glass1': '#70b8f0', 'glass2': '#c0e4f8',
    'gold': '#f0c860',
    'stone0': '#888890', 'stone1': '#a8a8b0', 'stone2': '#c8c8d0',
    'cob0': '#f0ece0', 'cob1': '#ddd5c2', 'cob2': '#bdb4a0', 'cob3': '#fcfaf2',
    'bas0': '#50505c', 'bas1': '#6e6e7a', 'bas2': '#8a8a96', 'bas3': '#a8a8b2',
    'rail0': '#606070', 'rail1': '#c8c8d4', 'rail2': '#e8e8f0',
    'lamp0': '#f0c860', 'lamp1': '#f8e8a0',
    'wood0': '#784830', 'wood1': '#a86c48', 'wood2': '#c88c60',
    'jac0': '#40285a', 'jac1': '#6a4a98', 'jac2': '#8a68bc', 'jac3': '#ac8ed8', 'jac4': '#d0b8f0',
    'bark0': '#5a3a2a', 'bark1': '#7a5038',
    'wall0': '#b08a30', 'wall1': '#d8b048', 'wall2': '#ecc860', 'wall3': '#f8e098',
    'conv0': '#d8d0c0', 'conv1': '#eee8dc', 'conv2': '#faf7f0',
    'apse0': '#8c8272', 'apse1': '#b8ae98', 'apse2': '#d8cfb8', 'apse3': '#ece4d0',
    'iron0': '#24402e', 'iron1': '#346048', 'iron2': '#4e8462', 'iron3': '#78aa84',
    'plane0': '#2c5424', 'plane1': '#487832', 'plane2': '#6a9a44', 'plane3': '#94bc5c', 'plane4': '#bcd688',
    'ptrunk0': '#7a7462', 'ptrunk1': '#a8a08a', 'ptrunk2': '#ccc6b0', 'ptrunk3': '#e4dfcc',
    'asph0': '#5c5c64', 'asph1': '#6e6e76', 'asph2': '#808088',
    'mem0': '#3c3a48', 'mem1': '#5e5a68', 'mem2': '#7e7a86', 'mem3': '#9e9aa4', 'mem4': '#c0bcc2', 'mem5': '#dcd8da',
    'leaf0': '#1e5a3a', 'leaf1': '#2e7a4a', 'leaf2': '#48a060', 'leaf3': '#78c880',
    'water0': '#4880c8', 'water1': '#70b8f0', 'water2': '#b8e0f8',
    'tram0': '#b07808', 'tram1': '#e0a818', 'tram2': '#f8c830', 'tram3': '#f8e070',
    'tramroof0': '#a0a0a8', 'tramroof1': '#d8d8dc', 'tramroof2': '#f4f4f4', 'bumper': '#a03028',
    'weather0': '#5c564c', 'weather1': '#736b5e',  # rain streaks on old limestone
    'shade0': '#58545f', 'shade1': '#6c6874',  # deep shade under a colonnade or loggia
    'bronze0': '#1f3229', 'bronze1': '#33503e', 'bronze2': '#4d7658', 'bronze3': '#78a283',
    'granite0': '#7a6c68', 'granite1': '#a4948c', 'granite2': '#c6b8ae', 'granite3': '#ddd2c8',
    'cedar0': '#17302b', 'cedar1': '#23463d', 'cedar2': '#335f50', 'cedar3': '#4f8068',
    'soil0': '#4a3426', 'soil1': '#654834',
    'char0': '#121015', 'char1': '#1d1a21', 'char2': '#29252e', 'char3': '#3d3844', 'char4': '#5a5464',  # charred wood
    'sugi0': '#7a4a2a', 'sugi1': '#a8703f', 'sugi2': '#d09a60', 'sugi3': '#ecc088',  # fresh cedar
}


PLASTER = {  # dark, mid, light — the colours of Odivelas: mostly cream, ochre and yellow
    'cream': ('#d4c49c', '#f2e6c6', '#fbf4e2'),
    'ochre': ('#c09040', '#e0b058', '#f0cc80'),
    'yellow': ('#c8a038', '#e8c050', '#f8dc88'),
    'white': ('#c8c0b0', '#eee8dc', '#fbf8f0'),
    'salmon': ('#b86858', '#dc8c78', '#eeac98'),
    'red': ('#882828', '#b43636', '#cc5a50'),
    'pink': ('#c07878', '#e0a098', '#f0bcb0'),
    'blue': ('#5070a0', '#7898c8', '#a0bce0'),
}


TRIM = {  # painted corner pilasters, bands between floors and base band
    'orange': ('#c07030', '#e49050', '#f4b070'),
    'white': ('#cfc9bc', '#f4f0e6', '#fdfbf6'),
    'ochre': ('#b08030', '#d8a048', '#ecbc68'),
}


AZULEJO = {  # white, light, mid, dark
    'blue': ('#eef2f8', '#b0c4ec', '#6484cc', '#405898'),
    'green': ('#eef6f0', '#b4dcc4', '#50a078', '#2f7050'),
    'yellow': ('#fbf6e6', '#f4e0a0', '#d8b040', '#a88420'),
}


WOOD = {  # doors and shutters: dark, mid, light
    'green': ('#204830', '#306848', '#488c60'),
    'red': ('#582828', '#784040', '#985858'),
    'blue': ('#283868', '#384c88', '#5068a8'),
    'brown': ('#4a3020', '#6a4630', '#8a6040'),
    'sugi': ('#7a4a2a', '#a8703f', '#d09a60'),  # bare cedar, against charred boards
}


class Canvas:
    """Draws into one slot of the sheet, with coordinates relative to the slot."""

    def __init__(self, image: Image.Image, left: int, top: int, size: tuple = (0, 0)):
        self.image, self.left, self.top = image, left, top
        self.size = size  # the slot's width and height in pixels
        self.spilled = 0  # dots that fell outside the image, and were dropped

    def dot(self, colour: str, x: int, y: int):
        value = C.get(colour, colour)
        rgba = (0, 0, 0, 0) if value is None else ImageColor.getrgb(value)[:3] + (255,)
        at = (self.left + x, self.top + y)
        if not (0 <= at[0] < self.image.width and 0 <= at[1] < self.image.height):
            self.spilled += 1
            return
        self.image.putpixel(at, rgba)

    def rect(self, colour: str, x: int, y: int, w: int, h: int):
        for yy in range(y, y + h):
            for xx in range(x, x + w):
                self.dot(colour, xx, yy)

    def hline(self, colour: str, x0: int, x1: int, y: int):
        self.rect(colour, x0, y, x1 - x0 + 1, 1)

    def vline(self, colour: str, x: int, y0: int, y1: int):
        self.rect(colour, x, y0, 1, y1 - y0 + 1)

    def outline(self, colour: str, x: int, y: int, w: int, h: int):
        self.hline(colour, x, x + w - 1, y)
        self.hline(colour, x, x + w - 1, y + h - 1)
        self.vline(colour, x, y, y + h - 1)
        self.vline(colour, x + w - 1, y, y + h - 1)

    def paste(self, source: Image.Image, x: int = 0, y: int = 0):
        self.image.paste(source, (self.left + x, self.top + y))


def roof_courses(c: Canvas, x0: int, x1: int, y0: int, courses: int, height: int = 5):
    """Courses of terracotta canal tiles seen from above, staggered each course."""
    for course in range(courses):
        top = y0 + course * height
        shift = 4 if course % 2 else 0
        for x in range(x0, x1 + 1):
            k = (x + shift) % 8
            body = ('roof1', 'roof3', 'roof3', 'roof2', 'roof2', 'roof2', 'roof1', 'roof0')[k]
            for dy in range(height - 1):
                c.dot('roof4' if dy == 0 and k == 1 else body, x, top + dy)
            c.dot('roof1' if k in (1, 2, 3) else 'roof0', x, top + height - 1)  # tile ends overlap the course below


def window(c: Canvas, x: int, y: int, w: int, h: int, bars: bool = False, sash: str = 'lime1',
           frame: tuple = ('lime0', 'lime1')):
    """A limestone-framed window (or framed in `frame`, light and shade): outline, frame, glass
    with a centre divider (painted `sash` colour, e.g. the dark green of Lisbon window frames)."""
    light, shade = frame
    c.outline('line', x, y, w, h)
    c.rect(light, x + 1, y + 1, w - 2, h - 2)
    c.vline(shade, x + w - 2, y + 1, y + h - 2)  # shaded right side of the frame
    c.hline(shade, x + 1, x + w - 2, y + h - 2)
    gx0, gy0, gx1, gy1 = x + 3, y + 3, x + w - 4, y + h - 4
    c.rect('glass1', gx0, gy0, gx1 - gx0 + 1, gy1 - gy0 + 1)
    c.hline('glass0', gx0, gx1, gy0)  # shadow under the lintel
    c.rect('glass2', gx0, gy0 + 1, 2, 2)  # reflection, top-left
    c.vline(sash, (gx0 + gx1) // 2, gy0, gy1)
    if sash != 'lime1':
        c.outline(sash, gx0 - 1, gy0 - 1, gx1 - gx0 + 3, gy1 - gy0 + 3)
        c.hline(sash, gx0, gx1, gy0 + (gy1 - gy0) // 3)  # transom bar
    if bars:
        for bx in range(gx0 + 1, gx1 + 1, 2):
            c.vline('line', bx, gy0, gy1)


def emerald_tile(column: int, row: int) -> Image.Image:
    return Image.open(EMERALD_EXTERIOR).convert('RGBA').crop((column * TILE, row * TILE, (column + 1) * TILE, (row + 1) * TILE))


def outline_edges(c: Canvas, w: int, h: int, colour: str, only: set):
    """Give pixels in `only` colours a dark edge wherever they touch transparency."""
    px = c.image.load()
    ref = {ImageColor.getrgb(C.get(k, k))[:3] for k in only}
    edges = []
    for y in range(h):
        for x in range(w):
            here = px[c.left + x, c.top + y]
            if here[3] == 0 or here[:3] not in ref:
                continue
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                nx, ny = x + dx, y + dy
                if not (0 <= nx < w and 0 <= ny < h) or px[c.left + nx, c.top + ny][3] == 0:
                    edges.append((x, y))
                    break
    for x, y in edges:
        c.dot(colour, x, y)


def branch(c: Canvas, x0: float, y0: float, x1: float, y1: float, colour: str, width: int = 1):
    steps = int(max(abs(x1 - x0), abs(y1 - y0))) + 1
    for i in range(steps + 1):
        t = i / steps
        x, y = round(x0 + (x1 - x0) * t), round(y0 + (y1 - y0) * t)
        for k in range(width):
            c.dot(colour, x + k, y)


def blossom(c: Canvas, blobs: list, ramp: tuple, sparse: float, seed: int, light_from: tuple = None):
    """Clusters of leaves or flowers, with some pixels left out near their edges
    so light shows through. Lit from the top-left: per cluster, or across the
    whole crown when `light_from` gives the crown's centre and radius."""
    for bx, by, r in blobs:
        for y in range(int(by - r), int(by + r) + 1):
            for x in range(int(bx - r), int(bx + r) + 1):
                d = math.hypot(x - bx, y - by) / r
                if d > 1:
                    continue
                noise = ((x * 73856093) ^ (y * 19349663) ^ seed) % 100 / 100
                if d > 0.55 and noise < sparse * d:
                    continue  # a gap between the flowers
                if light_from:
                    lx, ly, lr = light_from
                    light = ((lx - x) + (ly - y)) / lr  # > 0 on the lit (top-left) side
                    level = 2.2 + light * 1.6 + (noise - 0.5) * 1.2 - max(0, d - 0.8) * 2
                else:
                    light = ((bx - x) + (by - y)) / r
                    level = 2 + light * 1.4 + (noise - 0.5) * 0.8
                c.dot(ramp[max(0, min(len(ramp) - 1, round(level)))], x, y)


def pointed_arch(c: Canvas, cx: float, top: int, bottom: int, half: int, fill: str, spring_at: float = 0.45):
    """Fill a gothic pointed arch: straight sides below `spring_at`, a point above."""
    spring = top + round((bottom - top) * spring_at)
    for y in range(top, bottom + 1):
        w = half if y >= spring else round(half * ((y - top) / max(1, spring - top)) ** 0.6)
        c.hline(fill, round(cx - w), round(cx + w) - 1, y)
