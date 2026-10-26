"""Alex's watercolours, for the arts studio.

art/paintings/ holds each painting cropped out of its photo (the sketchbook page). Each one is
shown two ways, framed alike so one can turn into the other:

  - small, in the room: on the easel or in a frame on the wall (drawn by art/draw/studio.py,
    using `framed` below), and
  - big, when you look at it: the 3D scroll (src/showcase/), which loads
    public/assets/paintings/<name>.jpg and <name>-mini.png, written by this script.

    python3 art/paintings.py
"""
import sys
from pathlib import Path

from PIL import Image, ImageOps

GAME = Path(__file__).resolve().parents[1]
SRC = GAME / 'art' / 'paintings'
OUT = GAME / 'public' / 'assets' / 'paintings'
HD_HEIGHT = 1600

# The size of each painting's little version in the room, in pixels. The big one is cropped to
# the same shape. `keep`: which end of the page to keep when cropping ('bottom' drops the empty
# paper over the raccoon; 'middle' trims both ends).
MINI = {
    'raccoon': {'size': (20, 28), 'keep': 'bottom'},
    'lantern': {'size': (16, 24), 'keep': 'middle'},
}


def framed(name: str) -> Image.Image:
    """The painting cropped to the shape of its little version, with the paper brought back to
    white (the photos are a little warm and grey)."""
    image = ImageOps.autocontrast(Image.open(SRC / f'{name}.jpg').convert('RGB'), cutoff=(0.5, 8))
    (mw, mh), keep = MINI[name]['size'], MINI[name]['keep']
    w, h = image.size
    if w / h > mw / mh:  # too wide: trim the sides
        cw = round(h * mw / mh)
        return image.crop(((w - cw) // 2, 0, (w - cw) // 2 + cw, h))
    ch = round(w * mh / mw)
    top = h - ch if keep == 'bottom' else (h - ch) // 2
    return image.crop((0, top, w, top + ch))


def main():
    sys.path.insert(0, str(GAME / 'art' / 'draw'))
    import studio  # the little versions, as they are drawn in the room

    OUT.mkdir(parents=True, exist_ok=True)
    for name in MINI:
        image = framed(name)
        height = min(HD_HEIGHT, image.height)
        width = round(image.width * height / image.height)
        image.resize((width, height), Image.LANCZOS).save(OUT / f'{name}.jpg', quality=80, optimize=True, progressive=True)
        studio.MINIS[name]().save(OUT / f'{name}-mini.png')
        print(f'wrote {OUT.relative_to(GAME)}/{name}.jpg ({width}×{height}) and {name}-mini.png')


if __name__ == '__main__':
    main()
