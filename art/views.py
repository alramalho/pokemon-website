"""Views from the game's windows, for looking out of (src/showcase/, plainly: no scroll).

art/views/ holds each view at full size: largo.png is Largo D. Dinis as a drone might see it from
the WORK building's top floor, generated with OpenAI's gpt-image-2.5-flare. This crops it to the
shape of the window's panes and writes, for the game:

  public/assets/views/<name>.jpg       the view
  public/assets/views/<name>-mini.png  the window's panes as drawn in the room, which the view grows
                                       out of (cut from art/pieces/<window>.png)

    python3 art/views.py
"""
from pathlib import Path

from PIL import Image

GAME = Path(__file__).resolve().parents[1]
SRC = GAME / 'art' / 'views'
OUT = GAME / 'public' / 'assets' / 'views'

# Which window each view is seen through, and where its panes are in that piece (x, y, w, h).
VIEWS = {
    'largo': {'window': 'big-window', 'panes': (3, 4, 42, 22)},
}


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    for name, view in VIEWS.items():
        x, y, w, h = view['panes']
        window = Image.open(GAME / 'art' / 'pieces' / f"{view['window']}.png").convert('RGBA')
        window.crop((x, y, x + w, y + h)).save(OUT / f'{name}-mini.png')
        image = Image.open(SRC / f'{name}.png').convert('RGB')
        height = round(image.width * h / w)
        top = (image.height - height) // 2
        image.crop((0, top, image.width, top + height)).save(OUT / f'{name}.jpg', quality=84, optimize=True, progressive=True)
        print(f'wrote {OUT.relative_to(GAME)}/{name}.jpg and {name}-mini.png')


if __name__ == '__main__':
    main()
