"""Cut a sprite out of a big "pixel art" image and shrink it to real pixels.

Image generators draw pixel art as large blocks (e.g. a 1254px image made of
32×32 blocks). To use one in the game:

  1. The background is removed by flood-filling in from the edges over the
     colours found along the border (pavement, road...). The sprite's dark
     outline stops the fill, so only the sprite is left. Stray specks are
     dropped by keeping only the largest connected piece.
  2. The block grid is lined up with the drawing (trying every offset), and
     each block becomes one pixel: see-through if the block is mostly
     background, otherwise the block's typical colour.
  3. The result is trimmed to the sprite and saved as a small PNG.

    python3 art/cut_sprite.py image.webp out.png            # 32 blocks across
    python3 art/cut_sprite.py image.webp out.png --grid 48  # if drawn on a finer grid

Always look at the result at a big zoom afterwards: a pixel or two may want
fixing by hand.
"""
import argparse
from collections import deque

import numpy as np
from PIL import Image


def background_mask(a: np.ndarray, tolerance: int = 26) -> np.ndarray:
    """True where the pixel is background reachable from the image border."""
    h, w, _ = a.shape
    border = np.concatenate([a[:40].reshape(-1, 3), a[-40:].reshape(-1, 3),
                             a[:, :40].reshape(-1, 3), a[:, -40:].reshape(-1, 3)])[::6]
    palette = np.unique((border // 8) * 8 + 4, axis=0)
    distance = np.full((h, w), 10 ** 9)
    for colour in palette:
        distance = np.minimum(distance, np.abs(a - colour).sum(axis=2))
    looks_like_background = distance < tolerance

    background = np.zeros((h, w), bool)
    queue = deque([(x, 0) for x in range(w)] + [(x, h - 1) for x in range(w)]
                  + [(0, y) for y in range(h)] + [(w - 1, y) for y in range(h)])
    while queue:
        x, y = queue.popleft()
        if x < 0 or y < 0 or x >= w or y >= h or background[y, x] or not looks_like_background[y, x]:
            continue
        background[y, x] = True
        queue.extend(((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)))
    return background


def largest_piece(mask: np.ndarray) -> np.ndarray:
    """Keep only the biggest connected region of the mask."""
    h, w = mask.shape
    seen = np.zeros_like(mask)
    best: list = []
    for sy, sx in zip(*np.nonzero(mask)):
        if seen[sy, sx]:
            continue
        piece, queue = [], deque([(sx, sy)])
        seen[sy, sx] = True
        while queue:
            x, y = queue.popleft()
            piece.append((y, x))
            for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
                if 0 <= nx < w and 0 <= ny < h and mask[ny, nx] and not seen[ny, nx]:
                    seen[ny, nx] = True
                    queue.append((nx, ny))
        if len(piece) > len(best):
            best = piece
    keep = np.zeros_like(mask)
    ys, xs = zip(*best)
    keep[list(ys), list(xs)] = True
    return keep


def grid_offset(a: np.ndarray, cell: float) -> tuple:
    """The (x, y) offset that lines the block grid up with the drawing: where the
    colour changes most sharply between neighbouring pixels."""
    grey = a.mean(axis=2)
    cols = np.abs(np.diff(grey, axis=1)).sum(axis=0)
    rows = np.abs(np.diff(grey, axis=0)).sum(axis=1)

    def best(edges: np.ndarray) -> int:
        scores = []
        for offset in range(int(cell)):
            positions = np.arange(offset, len(edges), cell).astype(int)
            positions = positions[positions < len(edges)]
            scores.append(edges[positions].sum())
        return int(np.argmax(scores)) + 1  # the edge is between pixel i and i + 1

    return best(cols), best(rows)


def shrink(a: np.ndarray, sprite: np.ndarray, grid: int) -> Image.Image:
    h, w, _ = a.shape
    cell = w / grid
    ox, oy = grid_offset(a, cell)
    ox, oy = ox % cell, oy % cell
    columns = int((w - ox) // cell) + 1
    rows = int((h - oy) // cell) + 1
    out = np.zeros((rows + 1, columns + 1, 4), np.uint8)
    for j in range(-1, rows):
        for i in range(-1, columns):
            x0, x1 = int(ox + i * cell), int(ox + (i + 1) * cell)
            y0, y1 = int(oy + j * cell), int(oy + (j + 1) * cell)
            x0, y0 = max(0, x0), max(0, y0)
            if x1 <= x0 or y1 <= y0:
                continue
            m = max(1, (x1 - x0) // 5)  # sample the middle of the block, away from blurry edges
            inner = sprite[y0 + m:y1 - m, x0 + m:x1 - m]
            if inner.size == 0 or inner.mean() < 0.5:
                continue
            colours = a[y0 + m:y1 - m, x0 + m:x1 - m][inner]
            out[j + 1, i + 1, :3] = np.median(colours, axis=0)
            out[j + 1, i + 1, 3] = 255
    image = Image.fromarray(out)
    return image.crop(image.getbbox())


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('image')
    parser.add_argument('out')
    parser.add_argument('--grid', type=int, default=32, help='blocks across the whole image')
    args = parser.parse_args()
    a = np.asarray(Image.open(args.image).convert('RGB')).astype(int)
    sprite = largest_piece(~background_mask(a))
    result = shrink(a, sprite, args.grid)
    result.save(args.out)
    print(f'{args.out}: {result.width}×{result.height} px')


if __name__ == '__main__':
    main()
