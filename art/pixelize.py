"""Turn a big image (a generated one, say) into a piece of the game's pixel art.

    python3 art/pixelize.py SRC OUT --size 48x48 [--colours 14] [--blur 0.35] [--contrast 1.2]
        [--colour 1.1] [--brightness 1.1] [--ink 40] [--shadow 3]

The image is trimmed to what's not see-through and fitted to SIZE, keeping its shape (standing on
the bottom edge, centred). Then:

  1. a gaussian blur, a third of a target pixel or so, so fine detail doesn't alias;
  2. each target pixel becomes the average of the patch of image it covers (a box filter);
  3. see-through is clipped to all or nothing: a pixel is there if it was more than half covered;
  4. the colours are cut down to a few, as hand-made pixel art would use (no dithering);
  5. optionally, an ink line where two parts meet (a jump in brightness), the darker side darkened;
  6. pixels along the edge are darkened into an outline in their own colour, like the game's
     other pieces; and optionally a soft shadow underneath.
"""
import argparse

from PIL import Image, ImageEnhance, ImageFilter


def pixelize(src: Image.Image, size, colours=14, blur=0.35, contrast=1.0, colour=1.0, brightness=1.0,
             ink=0.0, shadow=None) -> Image.Image:
    w, h = size
    image = src.convert('RGBA')
    image = image.crop(image.getbbox())
    if contrast != 1 or colour != 1 or brightness != 1:
        alpha_channel = image.getchannel('A')
        rgb_only = image.convert('RGB')
        rgb_only = ImageEnhance.Brightness(rgb_only).enhance(brightness)
        rgb_only = ImageEnhance.Contrast(rgb_only).enhance(contrast)
        rgb_only = ImageEnhance.Color(rgb_only).enhance(colour)
        image = rgb_only.convert('RGBA')
        image.putalpha(alpha_channel)
    scale = min(w / image.width, h / image.height)
    fit = (max(1, round(image.width * scale)), max(1, round(image.height * scale)))

    # Premultiply so transparent pixels' colours don't bleed into the edges when averaging.
    r, g, b, a = image.split()
    rgb = Image.merge('RGB', (r, g, b))
    black = Image.new('RGB', image.size)
    rgb = Image.composite(rgb, black, a)
    radius = blur / scale
    rgb = rgb.filter(ImageFilter.GaussianBlur(radius)).resize(fit, Image.BOX)
    alpha = a.filter(ImageFilter.GaussianBlur(radius)).resize(fit, Image.BOX)

    out = Image.new('RGBA', (w, h))
    left, top = (w - fit[0]) // 2, h - fit[1]
    px, al = rgb.load(), alpha.load()
    solid = Image.new('RGB', fit)
    for y in range(fit[1]):
        for x in range(fit[0]):
            k = al[x, y] / 255
            if k > 0.5:
                solid.putpixel((x, y), tuple(min(255, round(c / k)) for c in px[x, y]))
    palette = solid.quantize(colours, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert('RGB')
    for y in range(fit[1]):
        for x in range(fit[0]):
            if al[x, y] > 127:
                out.putpixel((left + x, top + y), palette.getpixel((x, y)) + (255,))

    pixels = out.load()
    # Ink: where two parts meet (a big jump in brightness), the darker side becomes a line, the
    # way pixel art is inked.
    if ink:
        lum = lambda c: 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2]
        lines = []
        for y in range(h):
            for x in range(w):
                c = pixels[x, y]
                if not c[3]:
                    continue
                for dx, dy in ((1, 0), (0, 1), (-1, 0), (0, -1)):
                    nx, ny = x + dx, y + dy
                    if 0 <= nx < w and 0 <= ny < h and pixels[nx, ny][3] and lum(pixels[nx, ny]) - lum(c) > ink:
                        lines.append((x, y))
                        break
        for x, y in lines:
            c = pixels[x, y]
            pixels[x, y] = (round(c[0] * 0.55), round(c[1] * 0.5), round(c[2] * 0.55), 255)

    # Outline: a pixel touching the background gets darker, in its own colour.
    edge = []
    for y in range(h):
        for x in range(w):
            if pixels[x, y][3] and any(
                not (0 <= x + dx < w and 0 <= y + dy < h) or pixels[x + dx, y + dy][3] == 0
                for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))
            ):
                edge.append((x, y))
    for x, y in edge:
        c = pixels[x, y]
        pixels[x, y] = (round(c[0] * 0.38), round(c[1] * 0.36), round(c[2] * 0.42), 255)

    # A shadow on the floor, under its bottom edge: half see-through dark, so the floor shows.
    if shadow:
        sh = Image.new('RGBA', (w, h))
        cx, rx, ry = w / 2, w * 0.46, shadow
        for y in range(h - ry * 2, h):
            for x in range(w):
                if ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - (h - ry)) / ry) ** 2 <= 1:
                    sh.putpixel((x, y), (40, 24, 12, 90))
        sh.alpha_composite(out)
        out = sh
    return out


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('src')
    parser.add_argument('out')
    parser.add_argument('--size', default='48x48')
    parser.add_argument('--colours', type=int, default=14)
    parser.add_argument('--blur', type=float, default=0.35)
    parser.add_argument('--contrast', type=float, default=1.0, help='before shrinking')
    parser.add_argument('--colour', type=float, default=1.0, help='saturation, before shrinking')
    parser.add_argument('--brightness', type=float, default=1.0, help='before shrinking')
    parser.add_argument('--ink', type=float, default=0.0, help='draw a line where brightness jumps by more than this (0: off)')
    parser.add_argument('--shadow', type=int, default=0, help='height of a shadow under it, in pixels (0: none)')
    args = parser.parse_args()
    size = tuple(int(n) for n in args.size.split('x'))
    pixelize(Image.open(args.src), size, args.colours, args.blur, args.contrast, args.colour, args.brightness,
             args.ink, args.shadow).save(args.out)
    print(f'wrote {args.out}')
