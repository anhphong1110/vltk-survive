from math import cos, sin, pi

from PIL import ImageDraw

from gait import BOB, SWEEP
from paint import Layer, dao, hair, head, hem, plate, point, sleeve, torso, turn, wrap


def pose(action, i):
    if action == 'idle':
        return (0, -5, -8, -3)[i], 3, (4, 8, 5, 0)[i], -12, -115, (-63, -65, -64, -61)[i]
    if action == 'dash':
        return 18, 35, 58, 82, 25, -157
    if action == 'cast':
        return (
            (8, -4, 13, -38, -142, -107),
            (12, 22, 54, -86, -92, 4),
            (18, 18, 49, -53, -84, 30),
        )[i]
    bob = BOB[i%4]
    lean = 16 + SWEEP[i]/3
    wind = 37 + SWEEP[(i+1)%8]
    if action == 'runCast':
        arms = ((-15,-127,-78),(-38,-140,-108),(-64,-123,-57),(-86,-92,-4),
                (-78,-85,9),(-60,-80,27),(-31,-90,13),(-12,-109,-32))
        return bob, lean+(0,-6,-1,8,12,9,4,2)[i], wind, *arms[i]
    return bob, lean, wind, (29, 23, 5, -14, -22, -15, 4, 23)[i], -102+SWEEP[i], -46+SWEEP[i]


def sword(grip, angle, aim, reach=None):
    layer = Layer('weapon')
    left = 3 <= aim <= 5
    tilt = 194-angle if left else angle
    width = reach if reach is not None else .36+.64*abs(cos(aim*pi/4))
    pivot = (892 if width < .5 else 932)+222j
    layer.paste(dao, pivot, grip, tilt, .58, width)
    delta = complex((1507-pivot.real)*width, -59)*.58
    layer.data['tip'] = point(layer.hip+(grip+delta*turn(tilt))/4)
    x, y = (layer.hip*2 + grip/2).real, (layer.hip*2 + grip/2).imag
    ImageDraw.Draw(layer.canvas).ellipse((x-10,y-10,x+10,y+10), fill=(0,0,0,0))
    return layer.finish()


def arm(layer, shoulder, a, b, facing, right, near):
    depth = sin(facing)
    def project(angle, length):
        return complex(-sin(angle*pi/180)*cos(facing), cos(angle*pi/180)-.35*sin(angle*pi/180)*depth)*length
    elbow = shoulder+project(a, 128)
    wrist = elbow+project(b, 133)
    light = 1.07 if near else .76
    mirror = cos(facing) < -.1
    if abs(elbow-shoulder) > 5:
        layer.bone(sleeve, 958+450j, 937+567j, shoulder, elbow, .88, light, mirror)
    if abs(wrist-elbow) > 5:
        layer.bone(wrap, 936+568j, 942+720j, elbow, wrist, .88, light, mirror)
    if right:
        layer.paste(plate, 959+423j, shoulder, a*.35*cos(facing), .9, light=light, mirror=mirror)
    return wrist


def upper(aim, action, i, step=0):
    if aim in (1,3,4,5,7):
        from oblique import guard
        return guard(aim, action, i, step)
    if aim == 2:
        from front import facing_viewer
        return facing_viewer(action, i, step)
    if aim == 6:
        from back import facing_away
        return facing_away(action, i, step)
    layer = Layer('upper')
    bob, lean, wind, a, b, angle = pose(action, i)
    facing = aim*pi/4
    pitch = lean*cos(facing)
    root = (bob-52)*1j
    mount = root+(-17*cos(facing)-114j)*turn(pitch)
    offset = complex(-sin(facing), .26*cos(facing))*58
    counter = 12 if action == 'dash' else (14 if action == 'idle' else 45-a*.35)
    if action == 'run':
        counter = (0, 6, 29, 49, 57, 49, 27, 8)[i]
    arm(layer, mount-offset, counter, counter-73, facing, False, False)
    neck = root+(-23-145j)*turn(pitch)
    nod = pitch*.42
    tie = neck+(-15-101j)*turn(nod)*1.1
    if action in ('run', 'runCast'):
        flow = cos(step*pi/4)
        wind = 9 + 28*flow + SWEEP[(i+1)%8]
    layer.paste(hair, 163+133j, tie, wind, 1.05)
    layer.paste(head, 178+234j, neck, nod, 1.11)
    layer.paste(hem, 1367+577j, root+(-26+13j)*turn(pitch), pitch-8, .78)
    layer.paste(torso, 1402+554j, root, pitch, .81)
    grip = arm(layer, mount+offset, a, b, facing, True, True)
    return layer.finish(), sword(grip, angle, aim)
