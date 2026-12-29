import json
from pathlib import Path

import numpy as np
from PIL import Image

from validate import AIMS, ART, PILOT as RAW


OUT = ART / 'heroes/toYen'
GUTTER = 2
LIMIT = 4096
WIDTHS = range(768, LIMIT + 1, 64)


def clean(image):
    pixels = np.array(image)
    pixels[pixels[:, :, 3] == 0] = 0
    return Image.fromarray(pixels)


def load(path):
    frames = json.loads((path / 'frames.json').read_text())
    names = {cell['sheet'] for cell in frames.values()}
    return frames, {name: Image.open(path / Path(name).name).convert('RGBA') for name in names}


def cut(sheet, rect, size):
    x, y = rect['x'], rect['y']
    return clean(sheet.crop((x, y, x + size['w'], y + size['h'])))


def place(sizes, width):
    skyline = np.zeros(width, dtype=int)
    spots = {}
    for index in sorted(range(len(sizes)), key=lambda i: (-sizes[i][1], -sizes[i][0], i)):
        w, h = sizes[index][0] + GUTTER, sizes[index][1] + GUTTER
        tops = np.lib.stride_tricks.sliding_window_view(skyline, w).max(axis=1)
        x = int(tops.argmin())
        spots[index] = x + GUTTER // 2, int(tops[x]) + GUTTER // 2
        skyline[x:x + w] = tops[x] + h
    return spots, (width, int(skyline.max()))


def tightest(sizes):
    layouts = (place(sizes, width) for width in WIDTHS)
    return min((layout for layout in layouts if layout[1][1] <= LIMIT), key=lambda layout: layout[1][0] * layout[1][1])


def pack_aim(aim, cells, sheets):
    name = f'heroes/toYen/aim-{aim}.webp'
    pictures, seen, uses = [], {}, []
    for key, cell in cells.items():
        for rect in cell.get('steps', [cell]):
            image = cut(sheets[cell['sheet']], rect, cell)
            left, top, right, bottom = image.getchannel('A').getbbox()
            trimmed = image.crop((left, top, right, bottom))
            signature = trimmed.size, trimmed.tobytes()
            if signature not in seen:
                seen[signature] = len(pictures)
                pictures.append(trimmed)
            uses.append((key, seen[signature], (left, top)))
    spots, size = tightest([picture.size for picture in pictures])
    atlas = Image.new('RGBA', size)
    for index, picture in enumerate(pictures):
        atlas.paste(picture, spots[index])
    atlas.save(OUT / Path(name).name, lossless=True, quality=100, method=6)

    packed = {}
    for key, index, (left, top) in uses:
        cell = cells[key]
        x, y = spots[index]
        w, h = pictures[index].size
        rect = dict(x=x, y=y, w=w, h=h, hip=dict(x=cell['hip']['x'] - left, y=cell['hip']['y'] - top))
        if key not in packed:
            packed[key] = dict(sheet=name, **rect, order=cell['order'])
            if 'tip' in cell:
                packed[key]['tip'] = dict(x=cell['tip']['x'] - left, y=cell['tip']['y'] - top)
            if 'plant' in cell:
                packed[key]['plant'] = cell['plant']
        if 'steps' in cell:
            packed[key].setdefault('steps', []).append(rect)
    return packed


def restored(sheet, rect, cell):
    canvas = Image.new('RGBA', (cell['w'], cell['h']))
    x, y, w, h = (rect[k] for k in 'xywh')
    canvas.paste(sheet.crop((x, y, x + w, y + h)), (cell['hip']['x'] - rect['hip']['x'], cell['hip']['y'] - rect['hip']['y']))
    return clean(canvas)


def verify():
    frames, sheets = load(RAW)
    packed, atlases = load(OUT)
    assert frames.keys() == packed.keys(), sorted(frames.keys() ^ packed.keys())
    checked = 0
    for key, cell in frames.items():
        entry = packed[key]
        assert entry['order'] == cell['order'] and entry.get('plant') == cell.get('plant'), key
        if 'tip' in cell:
            assert all(entry['tip'][a] - entry['hip'][a] == cell['tip'][a] - cell['hip'][a] for a in 'xy'), key
        variants = list(zip(entry.get('steps', [entry]), cell.get('steps', [cell]), strict=True))
        for rect, original in [(entry, cell), *variants]:
            expected = cut(sheets[cell['sheet']], original, cell)
            actual = restored(atlases[entry['sheet']], rect, cell)
            assert actual.tobytes() == expected.tobytes(), (key, original)
            checked += 1
    decoded = sum(image.width * image.height * 4 for image in atlases.values())
    print(f'{checked} rectangles match the originals pixel for pixel; {len(atlases)} sheets, '
          f'{decoded / 1e6:.1f} MB decoded, {sum((OUT / Path(n).name).stat().st_size for n in atlases) / 1e6:.2f} MB on disk')


def figure(frames, sheets, keys):
    cells = [frames[key] for key in keys]
    left = max(cell['hip']['x'] for cell in cells)
    top = max(cell['hip']['y'] for cell in cells)
    right = max(cell['w'] - cell['hip']['x'] for cell in cells)
    bottom = max(cell['h'] - cell['hip']['y'] for cell in cells)
    canvas = Image.new('RGBA', (left + right, top + bottom))
    for cell in cells:
        canvas.alpha_composite(cut(sheets[cell['sheet']], cell, cell), (left - cell['hip']['x'], top - cell['hip']['y']))
    return canvas.crop(canvas.getchannel('A').getbbox())


def portraits():
    heroes = {
        'toYen': (load(RAW), ['weapon/2/idle/0', 'lower/2/idle/0', 'upper/2/idle/0']),
        'truongCo': (load(ART / 'hero'), ['lower/2/idle/0', 'upper/2/idle/0', 'staff/2/idle/0/0']),
    }
    for hero, ((frames, sheets), keys) in heroes.items():
        path = ART / 'heroes' / hero
        path.mkdir(exist_ok=True)
        ordered = sorted(keys, key=lambda key: frames[key].get('order', 0))
        figure(frames, sheets, ordered).save(path / 'portrait.webp', lossless=True, quality=100, method=6)


if __name__ == '__main__':
    OUT.mkdir(parents=True, exist_ok=True)
    frames, sheets = load(RAW)
    packed = {}
    for aim in AIMS:
        cells = {key: cell for key, cell in frames.items() if int(key.split('/')[1]) == aim}
        packed |= pack_aim(aim, cells, sheets)
    (OUT / 'frames.json').write_text(json.dumps(dict(sorted(packed.items())), separators=(',', ':')) + '\n')
    portraits()
    verify()
