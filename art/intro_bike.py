"""The pictures for our take on Emerald's opening bike ride (src/BikeIntroScene.ts), unpacked from
the decompilation's own graphics (graphics/intro/scene_2 in pret/pokeemerald, kept in
art/emerald/intro/) the way the GBA draws them:

  - three backgrounds, each a 256×256 tilemap over 8×8 tiles: BG3 the far hills and sky, BG2 the
    near trees (both from trees.png and the two halves of trees_map.bin), BG1 the grass in front
    (grass.png, grass_map.bin). The trees' palette swaps colours 9 and 10 every 4 frames, so
    BG3 and BG2 are drawn twice, once each way
  - the small trees that drift by as sprites (trees_small.png, read in the sprite's 1D tile order)
  - the bicycle (4 frames of 64×32) and Flygon (its two 64×64 halves, left then right)
  - the Pokémon running alongside: Manectric (4 frames of 64×64), Torchic (6 of 32×32: running,
    then tripping) and Volbeat (2 of 32×32), each in its own palette

Alex on the bike is art/alex_bike.py's public/assets/alex-bike.png.

Writes public/assets/intro/*.png.

    python3 art/intro_bike.py
"""
from pathlib import Path

from PIL import Image

GAME = Path(__file__).resolve().parents[1]
SRC = GAME / 'art' / 'emerald' / 'intro'
OUT = GAME / 'public' / 'assets' / 'intro'


def palette_of(png: Image.Image, swap=False):
    p = png.getpalette()[:48]
    colours = [tuple(p[i:i + 3]) for i in range(0, 48, 3)]
    if swap:
        colours[9], colours[10] = colours[10], colours[9]
    return colours


def tiles_of(png: Image.Image):
    per_row = png.width // 8
    return [png.crop((t % per_row * 8, t // per_row * 8, t % per_row * 8 + 8, t // per_row * 8 + 8))
            for t in range(per_row * (png.height // 8))]


def draw_map(png: Image.Image, map_bytes: bytes, colours) -> Image.Image:
    """A 32×32 screen of tilemap entries: 10 bits of tile, then h-flip, v-flip, 4 bits of palette
    (each background here has only the one palette, so that's ignored). Colour 0 is see-through."""
    tiles = tiles_of(png)
    out = Image.new('RGBA', (256, 256))
    for n in range(32 * 32):
        entry = map_bytes[n * 2] | map_bytes[n * 2 + 1] << 8
        tile = tiles[entry & 0x3ff]
        if entry & 0x400:
            tile = tile.transpose(Image.FLIP_LEFT_RIGHT)
        if entry & 0x800:
            tile = tile.transpose(Image.FLIP_TOP_BOTTOM)
        for y in range(8):
            for x in range(8):
                i = tile.getpixel((x, y))
                if i:
                    out.putpixel((n % 32 * 8 + x, n // 32 * 8 + y), colours[i] + (255,))
    return out


def rgba(png: Image.Image) -> Image.Image:
    png = png.copy()
    png.info['transparency'] = 0
    return png.convert('RGBA')


def sprite(png: Image.Image, first_tile: int, w: int, h: int) -> Image.Image:
    """A sprite of w×h pixels whose tiles run on from first_tile one after another (1D mapping)."""
    tiles = tiles_of(rgba(png))
    out = Image.new('RGBA', (w, h))
    for n in range(w // 8 * (h // 8)):
        out.paste(tiles[first_tile + n], (n % (w // 8) * 8, n // (w // 8) * 8))
    return out


if __name__ == '__main__':
    OUT.mkdir(parents=True, exist_ok=True)
    trees = Image.open(SRC / 'trees.png')
    trees_map = (SRC / 'trees_map.bin').read_bytes()
    for swap in (False, True):
        colours = palette_of(trees, swap)
        draw_map(trees, trees_map[:2048], colours).save(OUT / f'bg3-hills-{int(swap)}.png')
        draw_map(trees, trees_map[2048:], colours).save(OUT / f'bg2-trees-{int(swap)}.png')
    grass = Image.open(SRC / 'grass.png')
    draw_map(grass, (SRC / 'grass_map.bin').read_bytes(), palette_of(grass)).save(OUT / 'bg1-grass.png')
    print('backdrop', '#%02x%02x%02x' % palette_of(trees)[0])

    small = Image.open(SRC / 'trees_small.png')
    sheet = Image.new('RGBA', (64, 32))
    sheet.alpha_composite(sprite(small, 0, 32, 32), (0, 0))
    sheet.alpha_composite(sprite(small, 16, 16, 32), (32, 0))
    sheet.alpha_composite(sprite(small, 24, 16, 32), (48, 0))
    sheet.save(OUT / 'trees-small.png')

    pal = [int(v) for row in (SRC / 'player.pal').read_text().split('\n')[3:19] for v in row.split()]
    bike = Image.open(SRC / 'bicycle.png')
    bike.putpalette(pal)
    rgba(bike).save(OUT / 'bicycle.png')

    flygon = Image.open(SRC / 'flygon.png')
    halves = Image.new('RGBA', (128, 64))
    halves.paste(sprite(flygon, 0, 64, 64), (0, 0))
    halves.paste(sprite(flygon, 64, 64, 64), (64, 0))
    halves.save(OUT / 'flygon.png')

    for name in ('manectric', 'torchic', 'volbeat'):  # frames already one under the other
        rgba(Image.open(SRC / f'{name}.png')).save(OUT / f'{name}.png')
