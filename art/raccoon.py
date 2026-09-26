"""The grandma's raccoon, drawn pixel by pixel from Alex's watercolour.

Chibi like the people: the head is most of it. Writes public/assets/raccoon.png, a sheet
of 32×32 frames with the raccoon standing on the bottom of each: one row per direction
(down, side, up; side faces left and the game mirrors it for right) and one column per pose
(standing, then the two steps). characters.ts slices it like the people's sheets.

    python3 art/raccoon.py
"""
from pathlib import Path

from PIL import Image

OUT = Path(__file__).resolve().parents[1] / 'public' / 'assets' / 'raccoon.png'

# Sampled from the painting (white-balanced against its paper), nudged a little brighter to
# read at sprite size: warm greys, a strong gold crown, an olive-brown body, golden cream muzzle.
C = {
    'o': (42, 37, 32),     # outline
    'K': (46, 42, 34),     # mask, tail tip
    'N': (30, 27, 24),     # nose
    'W': (255, 255, 255),  # eye glint
    'G': (190, 185, 174),  # grey, light
    'g': (139, 134, 124),  # grey
    'd': (92, 86, 75),     # grey, dark
    'Y': (216, 168, 70),   # gold, light
    'y': (168, 128, 46),   # gold-brown fur
    'b': (106, 84, 54),    # dark olive-brown
    'C': (230, 213, 164),  # muzzle, golden cream
    'c': (201, 178, 122),  # muzzle, shade
    'r': (61, 53, 43),     # tail ring
}

DOWN = [
    '.ooo......ooo.',
    'ogdgoooooogdgo',
    'ogddyYbbYyddgo',
    '.ogyyybbyyygo.',
    'oGGKKybbyKKGGo',
    'oGKWKKbbKKWKGo',
    'oGKKKCNNCKKKGo',
    '.oGGCCccCCGGo.',
    '..oGGccccGGo..',
    '...oooooooo...',
    '...oyyYYyyo...',
    '...oyYYYYyo...',
    '...oyyYYyyo...',
    '...oddooddo...',
    '....oo..oo....',
]
DOWN_TAIL = (10, 9, [      # drawn behind: only where nothing else is
    '.oo.',
    'oKKo',
    'oYYo',
    'orro',
    'oYYo',
    '.oo.',
])

UP = [
    '.ooo......ooo.',
    'ogdgoooooogdgo',
    'ogddyYYYYyddgo',
    '.ogyyYYYYyygo.',
    'oggyyyYYyyyggo',
    'oggyyyyyyyyggo',
    'oGgyyyyyyyygGo',
    '.oGgyyyyyygGo.',
    '..oGggggggGo..',
    '...oooooooo...',
    '...oyyyyyyo...',
    '...obyyyybo...',
    '...obyyyybo...',
    '...oddooddo...',
    '....oo..oo....',
]
UP_TAIL = (6, 11, [        # drawn on top: it hangs down its back and curls out to the right
    '..oo...',
    '.oYYo..',
    '.orro..',
    '.oYYoo.',
    '..orKKo',
    '...ooo.',
])

LEFT = [
    '.......oo.........',
    '......ogdo........',
    '....oooggo........',
    '...oyyyyyGo.......',
    '..oGyYYyyGGo......',
    '.oGKKKKyyGGo......',
    'oCCKWKKKGGGo...oo.',
    'NCCCKKKGGGGooooKKo',
    'oocccGGGGGobbborKo',
    '..ooooGGGoyyyyryo.',
    '......oyYYYyyryo..',
    '......odYYYdyoo...',
    '......oddoodo.....',
    '.......oo..o......',
]
LEFT_STEP = LEFT[:12] + [  # the legs swap
    '.....oddo.odo.....',
    '......oo...oo.....',
]


def paint(img, rows, x0, y0, behind=False):
    for y, row in enumerate(rows):
        for x, ch in enumerate(row):
            if ch == '.':
                continue
            if behind and img.getpixel((x0 + x, y0 + y))[3]:
                continue
            img.putpixel((x0 + x, y0 + y), C[ch] + (255,))


def frame(body, tail=None, tail_behind=True, lift=0, flip=False):
    """Stand the raccoon on the bottom of a 32×32 frame, centred. `lift` raises it (the bob)."""
    img = Image.new('RGBA', (32, 32), (0, 0, 0, 0))
    w, h = max(len(r) for r in body), len(body)
    if tail:  # a tail hanging below the feet counts towards the height
        h = max(h, tail[1] + len(tail[2]))
    x0, y0 = (32 - w) // 2, 31 - h - lift
    if tail and not tail_behind:
        paint(img, body, x0, y0)
        tx, ty, rows = tail
        paint(img, rows, x0 + tx, y0 + ty)
    else:
        paint(img, body, x0, y0)
        if tail:
            tx, ty, rows = tail
            paint(img, rows, x0 + tx, y0 + ty, behind=True)
    return img.transpose(Image.FLIP_LEFT_RIGHT) if flip else img


def frames():
    return {
        'down': [frame(DOWN, DOWN_TAIL), frame(DOWN, DOWN_TAIL, lift=1)],
        'up': [frame(UP, UP_TAIL, tail_behind=False), frame(UP, UP_TAIL, tail_behind=False, lift=1)],
        'left': [frame(LEFT), frame(LEFT_STEP)],
        'right': [frame(LEFT, flip=True), frame(LEFT_STEP, flip=True)],
    }


if __name__ == '__main__':
    f = frames()
    rows = [f['down'], f['left'], f['up']]
    sheet = Image.new('RGBA', (3 * 32, 3 * 32), (0, 0, 0, 0))
    for row, (standing, step) in enumerate(rows):
        for column, image in enumerate([standing, step, step]):
            sheet.alpha_composite(image, (column * 32, row * 32))
    sheet.save(OUT)
    print(f'wrote {OUT}')
