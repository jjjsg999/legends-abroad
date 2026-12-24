#!/usr/bin/env python3
"""Cut a painted parts sheet into the pieces the game uses.

    python3 tools/cut_sheet.py striker path/to/painted-sheet.png

The painted sheet must keep the layout of art/reference/<fighter>-sheet.png: same places, same flat background colour (green for the archer, pink for the rest).
It can be any size with the same 4:3 shape. Writes public/art/<fighter>/*.png and parts.json.
Needs Pillow and numpy.
"""
import json, sys
from collections import deque
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parent.parent


def cut(cell, background):
    """Make the background around the part see-through. That is all of it that touches the cell's edge,
    plus any hole that is almost exactly the background colour."""
    px = np.asarray(cell.convert('RGB')).astype(int)
    h, w, _ = px.shape
    r, g, b = px[..., 0], px[..., 1], px[..., 2]
    green = background == 'green'
    back = (g > 110) & (g - r > 45) & (g - b > 35) if green else (r > 150) & (b > 110) & (r - g > 70) & (b - g > 45)
    out = np.zeros((h, w), bool)
    todo = deque([(y, x) for y in range(h) for x in (0, w - 1)] + [(y, x) for x in range(w) for y in (0, h - 1)])
    while todo:
        y, x = todo.popleft()
        if out[y, x] or not back[y, x]:
            continue
        out[y, x] = True
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            if 0 <= y + dy < h and 0 <= x + dx < w and not out[y + dy, x + dx]:
                todo.append((y + dy, x + dx))
    out |= np.abs(px - np.median(px[:6, :6].reshape(-1, 3), axis=0)).sum(-1) < 60  # holes, such as the space inside a bag's handle
    alpha = Image.fromarray(((~out) * 255).astype('uint8')).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(.7))
    rgb = px.copy()  # take the background's tinge off the edge
    edge = (np.asarray(alpha) < 250) & ((g - np.maximum(r, b) if green else np.minimum(r, b) - g) > 25)
    rgb[edge] = (34, 26, 51)
    img = Image.fromarray(rgb.astype('uint8')).convert('RGBA')
    img.putalpha(alpha)
    return img


def main(fighter, sheet):
    spec = json.loads((ROOT / 'art/reference' / f'{fighter}-sheet.json').read_text())
    im = Image.open(sheet)
    k = im.width / spec['size'][0]
    if abs(im.height / spec['size'][1] - k) > .02 * k:
        sys.exit(f'The sheet is {im.width}x{im.height}. It needs the same 4:3 shape as the reference.')
    out = ROOT / 'public/art' / fighter
    out.mkdir(parents=True, exist_ok=True)
    parts = {}
    for name, c in spec['cells'].items():
        x, y, w, h = c['box']
        img = cut(im.crop([round(v * k) for v in (x, y, x + w, y + h)]), spec.get('background', 'pink'))
        box = img.getbbox()
        if not box:
            print('empty, skipped:', name)
            continue
        img.crop(box).save(out / f'{name}.png')
        parts[name] = {'file': f'{name}.png', **{e: [round((c[e][0] - x) * k - box[0], 1), round((c[e][1] - y) * k - box[1], 1)] for e in ('from', 'to')}}
    (out / 'parts.json').write_text(json.dumps(parts, indent=1) + '\n')
    print(f'{fighter}: {len(parts)} parts written to {out.relative_to(ROOT)}')


if __name__ == '__main__':
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    main(sys.argv[1], sys.argv[2])
