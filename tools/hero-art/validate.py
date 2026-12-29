import json
from math import cos, sin, pi, dist
from pathlib import Path

import numpy as np
from PIL import Image


ROOT = Path(__file__).resolve().parents[2]
ART = ROOT / 'public/assets/art'
PILOT = ROOT / 'tools/hero-art/raw'
MOTIONS = {'idle': 4, 'run': 8, 'cast': 3, 'runCast': 8, 'dash': 1}
AIMS = tuple(range(8))


def keys(aims, steps):
    for aim in aims:
        for motion, count in MOTIONS.items():
            for i in range(count):
                for part in ('upper', 'weapon'):
                    yield f'{part}/{aim}/{motion}/{i}'
                if motion not in ('run', 'runCast'):
                    yield f'lower/{aim}/{motion}/{i}'
        for step in steps:
            for i in range(8):
                yield f'lower/{aim}/{step}/{i}'


class Atlas:
    def __init__(self, path):
        self.cells = json.loads((path / 'frames.json').read_text())
        self.sheets = {name: Image.open(path / Path(name).name).convert('RGBA')
                       for name in {v['sheet'] for v in self.cells.values()}}

    def image(self, key, step=0):
        v = self.cells[key]
        rect = v['steps'][step] if 'steps' in v else v
        x, y = rect['x'], rect['y']
        return self.sheets[v['sheet']].crop((x, y, x + v['w'], y + v['h']))

    def hip(self, key):
        p = self.cells[key]['hip']
        return p['x'], p['y']

    def region(self, key, x1, y1, x2, y2, step=0):
        x, y = self.hip(key)
        return np.asarray(self.image(key, step).crop((x+x1, y+y1, x+x2, y+y2)))[:, :, 3]


def verify_reach(atlas, aim, step):
    def length(action, i):
        key = f'lower/{aim}/{action}/{i}'
        return atlas.image(key).getbbox()[3]-atlas.hip(key)[1]
    idle = length('idle',0)
    heights = [length(step,i) for i in range(8)]
    assert min(heights) >= idle*.82 and max(heights) <= idle*1.15, (aim,step,'reach',heights)
    assert max(abs(h-heights[i-1]) for i,h in enumerate(heights)) <= 20, (aim,step,'pop',heights)


def verify_stride(atlas, aim, step):
    angle = (aim + step) * pi / 4
    if abs(sin(angle)) > .5:
        verify_reach(atlas, aim, step)
    advance = 185 * 4 / 14
    for start in (0, 4):
        planted = []
        soles = []
        for i in (start, start+1):
            key = f'lower/{aim}/{step}/{i}'
            p = atlas.cells[key]['plant']
            x, y = p['x'], p['y']
            assert atlas.region(key, x-4, y-4, x+5, y+2).max() >= 170, (key, 'missing boot')
            planted.append((x + i * cos(angle) * advance, y + i * sin(angle) * advance*.3))
            if aim in (0,4):
                sole = atlas.region(key, x-26, y-5, x+27, y+2)
                rows, cols = np.nonzero(sole > 125)
                soles.append((planted[-1][0]+cols.mean(), planted[-1][1]+rows.mean()))
        assert dist(*planted) < 1.5, (aim, step, 'plant slip', planted)
        if soles:
            assert dist(*soles) < 1.5, (aim, step, 'sole slip', soles)


def verify_trajectories():
    from gait import ankle

    for aim in range(8):
        for step in range(8):
            theta = (aim+step)*pi/4
            delta = complex(cos(theta), .3*sin(theta))*185*16/14
            for side in (-1,1):
                poses = [ankle(step, i, side, aim) for i in range(8)]
                contacts = [p for p, pitch, planted in poses if planted and pitch == 0]
                assert len(contacts) == 2 and abs(contacts[0]-contacts[1]-delta) < .01, (aim, step, side)


def verify_depth(atlas, aim):
    def blade_span(action, i):
        x,y,w,h = atlas.image(f'weapon/{aim}/{action}/{i}').getbbox()
        return dist((x,y),(w,h))
    assert blade_span('cast',1) < .65*blade_span('idle',0), 'thrust lacks foreshortening'
    near, far = (0,1) if aim == 2 else (1,0)
    def shoe_width(i):
        key = f'lower/{aim}/0/{i}'
        p = atlas.cells[key]['plant']
        x, y = p['x'], p['y']
        return np.count_nonzero(atlas.region(key,x-12,y-8,x+12,y-2)>150,axis=1).max()
    assert shoe_width(near) > shoe_width(far), (aim, 'boot does not grow with depth')
    for step in (2,6):
        for i in (3,7):
            _, xs = np.nonzero(atlas.region(f'lower/{aim}/{step}/{i}', -110,35,111,115)>125)
            assert np.ptp(xs) > 85, (aim, step, i, 'missing lateral stride')
    if aim == 6:
        for action, frame in [('cast',1),('runCast',3)]:
            key = f'weapon/6/{action}/{frame}'
            tip = atlas.cells[key]['tip']
            x, y = tip['x']-atlas.hip(key)[0], tip['y']-atlas.hip(key)[1]
            for step in range(8):
                hair = atlas.region(f'upper/6/{action}/{frame}', x-3,y-4,x+4,y+5,step)
                assert not hair.any(), (key, step, 'obscured point')
        visibility = []
        for action, count in MOTIONS.items():
            for i in range(count):
                running = action in ('run','runCast')
                blade = atlas.region(f'weapon/6/{action}/{i}',-176,-148,176,100)/255
                for step in range(8 if running else 1):
                    legs = step if running else action
                    lower = atlas.region(f'lower/6/{legs}/{i}',-176,-148,176,100)/255
                    upper = atlas.region(f'upper/6/{action}/{i}',-176,-148,176,100,step)/255
                    visibility.append((blade*(1-lower)*(1-upper)).sum()/blade.sum())
        print(f'Rear dao visible area, mean: {np.mean(visibility):.1%}')
        assert .04 < np.mean(visibility) < .5, 'rear blade occlusion'


def verify(aims=AIMS, steps=range(8)):
    assert (PILOT / 'frames.json').exists(), 'Missing Tô Yến atlas'
    verify_trajectories()
    atlas = Atlas(PILOT)
    missing = set(keys(aims, steps)) ^ atlas.cells.keys()
    assert not missing, sorted(missing)
    for sheet, image in atlas.sheets.items():
        assert sheet.endswith('.webp') and max(image.size) <= 4096, sheet
    for part in ('upper', 'lower', 'weapon'):
        assert len({atlas.hip(k) for k in atlas.cells if k.startswith(part+'/')}) == 1, part
    for key, cell in atlas.cells.items():
        role, aim, action, _ = key.split('/')
        order = ['weapon','lower','upper'] if aim in ('3','4','5','6') else ['lower','upper','weapon']
        assert cell['order'] == order.index(role), key
        assert cell['sheet'] == f'heroes/toYen/{role}-{aim}.webp', key
        if role == 'upper' and action in ('run','runCast'):
            assert len(cell['steps']) == 8 and all(cell[k] == cell['steps'][0][k] for k in ('x','y'))
            for step in steps:
                sprite = atlas.image(key, step)
                x1, y1, x2, y2 = sprite.getbbox()
                assert min(x1, y1, sprite.width-x2, sprite.height-y2) > 0, (key, step)
        x, y = atlas.hip(key)
        assert x * 2 == cell['w'], (key, 'origin')
        image = atlas.image(key)
        l, t, r, b = image.getbbox()
        assert min(l, t, image.width-r, image.height-b) > 0, (key, 'edge clip')
        if key.startswith('weapon/'):
            px, py = cell['tip']['x'], cell['tip']['y']
            assert 0 <= px < cell['w'] and 0 <= py < cell['h'], key
            assert image.getchannel('A').crop((px-3, py-3, px+4, py+4)).getextrema()[1] > 100, key
        if key.startswith('lower/'):
            _, aim, action, i = key.split('/')
            lower = atlas.region(key, -6, -12, 7, 10)
            assert not np.any(lower[0] > 64), (key, 'cloth above tuck')
            motions = ('run', 'runCast') if action.isdigit() else (action,)
            for motion in motions:
                step = int(action) if action.isdigit() else 0
                upper = atlas.region(f'upper/{aim}/{motion}/{i}', -6, -12, 7, 10, step)
                assert np.maximum(upper, lower).min() > 220, (key, motion, 'open seam')
                assert np.all(upper[0] > 220) and np.all(lower[-1] > 220), (key, 'waist')
    for aim in aims:
        if aim%2:
            feet = atlas.region(f'lower/{aim}/cast/1',-110,80,110,130)
            _, x = np.nonzero(feet > 140)
            assert np.ptp(x) >= 64, (aim, 'narrow lunge',np.ptp(x))
        for i in range(4):
            head = atlas.image(f'upper/{aim}/idle/{i}').getbbox()[1]
            sole = atlas.image(f'lower/{aim}/idle/{i}').getbbox()[3]
            assert abs(sole-44-112) <= 2 and abs(130-head-86) <= 4, (aim, i, 'idle baseline', head, sole)
        if aim in (2,6):
            verify_depth(atlas, aim)
        for step in steps:
            verify_stride(atlas, aim, step)
    print(f'{len(atlas.cells)} cells validated: registration, seams, tips and stance; 64 gait trajectories')
    return atlas


if __name__ == '__main__':
    verify()
