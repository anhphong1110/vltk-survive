import argparse
import json
from math import ceil

from PIL import Image

from gait import lower
from guard import upper
from paint import LAYOUT, matte
from validate import AIMS, MOTIONS, PILOT, verify


def sheet(aim, part, frames, catalog):
    w, h, _ = LAYOUT[part]
    cols = min(8, len(frames))
    path = PILOT / f'{part}-{aim}.webp'
    image = Image.new('RGBA', (w*cols, h*ceil(len(frames)/cols)))
    order = ('weapon','lower','upper') if aim in (3,4,5,6) else ('lower','upper','weapon')
    for n, (key, (sprite, anchors)) in enumerate(frames):
        x, y = n%cols*w, n//cols*h
        image.alpha_composite(sprite, (x, y))
        cell = catalog.setdefault(f'{part}/{key}', dict(sheet=f'heroes/toYen/{path.name}',
                                  x=x, y=y, w=w, h=h, order=order.index(part), **anchors))
        if part == 'upper' and key.split('/')[1] in ('run', 'runCast'):
            cell.setdefault('steps', []).append(dict(x=x,y=y))
    assert max(image.size) <= 4096
    image.save(path, lossless=True, quality=95, method=6)


def emit(aim, catalog):
    layers = {part: [] for part in LAYOUT}
    for action, count in MOTIONS.items():
        for i in range(count):
            key = f'{aim}/{action}/{i}'
            body, weapon = upper(aim, action, i)
            layers['upper'].append((key, body))
            layers['weapon'].append((key, weapon))
            if action in ('run', 'runCast'):
                for step in range(1,8):
                    layers['upper'].append((key, upper(aim, action, i, step)[0]))
            else:
                layers['lower'].append((key, lower(aim, action, i)))
    for step in range(8):
        for i in range(8):
            layers['lower'].append((f'{aim}/{step}/{i}', lower(aim, step, i)))
    for part, frames in layers.items():
        sheet(aim, part, frames, catalog)


def build(aims, refresh=None):
    PILOT.mkdir(parents=True, exist_ok=True)
    matte()
    path = PILOT / 'frames.json'
    catalog = json.loads(path.read_text()) if refresh is not None else {}
    for aim in aims:
        if refresh is None or aim == refresh:
            catalog = {k:v for k,v in catalog.items() if int(k.split('/')[1]) != aim}
            emit(aim, catalog)
    path.write_text(json.dumps(dict(sorted(catalog.items())), separators=(',', ':'))+'\n')
    return verify(aims)


if __name__ == '__main__':
    cli = argparse.ArgumentParser()
    cli.add_argument('--aims', nargs='+', type=int, choices=range(8), default=AIMS)
    cli.add_argument('--refresh', type=int, choices=range(8))
    args = cli.parse_args()
    build(args.aims, args.refresh)
