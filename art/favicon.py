"""The site's icon: a Poké Ball in pixels, 16×16 like a GBA item icon, also blown up (with hard
edges) to the bigger sizes browsers ask for.

Writes public/favicon.ico (16, 32 and 48) and public/favicon.png (64), for the game, and the same
.ico for the Game Boy page if it's next door (gameboy-website/frontend/src/assets/pokeball.ico).

    python3 art/favicon.py
"""
from pathlib import Path

from PIL import Image

GAME = Path(__file__).resolve().parents[1]
GAMEBOY = GAME.parent / 'gameboy-website' / 'frontend' / 'src' / 'assets'

BALL = [
    '.....kkkkkk.....',
    '...kkrrrrrrkk...',
    '..krRRrrrrrrdk..',
    '.krRRrrrrrrrrdk.',
    '.krRrrrrrrrrrdk.',
    'krrrrrkkkkrrrrdk',
    'krrrrkwwwwkrrrdk',
    'kkkkkkwwwwkkkkkk',
    'kkkkkkwwwgkkkkkk',
    'kwwwwkwwggkwwwgk',
    'kwwwwwkkkkwwwwgk',
    '.kwwwwwwwwwwwgk.',
    '.kwwwwwwwwwwwgk.',
    '..kgwwwwwwwggk..',
    '...kkggggggkk...',
    '.....kkkkkk.....',
]
INK = {'k': '#202030', 'r': '#e83838', 'R': '#ff9088', 'd': '#a82028', 'w': '#f8f8f8', 'g': '#c4c4d0'}


def ball() -> Image.Image:
    image = Image.new('RGBA', (16, 16))
    for y, row in enumerate(BALL):
        assert len(row) == 16, f'row {y} is {len(row)} wide'
        for x, ch in enumerate(row):
            if ch != '.':
                image.putpixel((x, y), tuple(int(INK[ch][i:i + 2], 16) for i in (1, 3, 5)) + (255,))
    return image


if __name__ == '__main__':
    icon = ball()
    big = lambda size: icon.resize((size, size), Image.NEAREST)
    big(64).save(GAME / 'public' / 'favicon.png')
    for folder in (GAME / 'public', GAMEBOY):
        if folder.exists():
            name = 'favicon.ico' if folder.name == 'public' else 'pokeball.ico'
            big(48).save(folder / name, sizes=[(16, 16), (32, 32), (48, 48)])
            print(f'wrote {folder / name}')
