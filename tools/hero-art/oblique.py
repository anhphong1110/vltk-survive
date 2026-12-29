from dataclasses import dataclass
from math import cos, pi, sin, sqrt

from axial import garment, kit, sweep
from back import LONG, PONY, SHORT
from gait import BOB, ankle, drape, stride
from guard import pose, sword
from paint import Layer, hair, pelvis, point, turn


@dataclass
class Arm:
    parts: tuple
    points: tuple

    def draw(self, layer, shoulder, elbow, grip, light):
        garment(layer, self.parts, self.points, shoulder, elbow, grip, light)


@dataclass
class View:
    jacket: object
    belt: complex
    tie: complex
    scale: float
    right: complex
    left: complex
    bronze: Arm
    free: Arm
    thigh: object
    shin: object
    boot: object
    hip: complex
    knee: complex
    ankle: complex
    sole: int
    width: float = .84


front = kit('quarter-front.png')
west = kit('west.png')
rear = kit('quarter-back.png')
lock = west((1050,52,1499,406)).clean_hair()
long = west((834,585,1156,946),[(849,596),(901,686),(984,730),(1152,937),
                                (1023,941),(894,816),(835,682)])
short = west((835,567,1223,845),[(846,601),(914,565),(1222,805),(1219,841),
                                  (1013,789),(960,732),(894,688)])
bronze = Arm((front((500,77,654,334)), front((531,294,653,484)), front((580,446,680,531))),
             (579+164j,573+310j,610+460j,630+487j))
free = Arm((front((891,86,1017,337)), front((894,304,1010,476)), front((858,448,955,530))),
           (953+165j,956+317j,927+458j,907+490j))
west_armor = Arm((west((799,66,959,326)),west((808,287,919,467)),west((802,442,890,527))),
                 (880+155j,870+303j,852+448j,844+486j))
west_free = Arm((west((499,91,633,322)),west((512,285,608,461)),west((495,425,582,517))),
                (565+171j,560+305j,544+439j,539+470j))
rear_armor = Arm((rear((855,35,1012,293)),rear((892,262,981,452)),rear((884,423,984,512))),
                 (936+127j,938+277j,936+433j,933+466j))
rear_free = Arm((rear((511,42,662,298)),rear((550,265,652,451)),rear((555,423,652,512))),
                (584+127j,596+278j,606+433j,602+467j))
views = {
    1: View(front((72,5,337,536),[(72,5),(333,5),(333,210),(279,246),(293,342),(332,536),(72,536)]),
            191+424j,205+45j,.706,-48-155j,62-147j,bronze,free,
            front((108,546,269,794)),front((112,705,265,929)),front((155,883,270,1009)),
            190+603j,182+752j,191+911j,997,.91),
    3: View(front((1211,6,1465,539)),1330+422j,1347+44j,.706,-67-152j,64-151j,bronze,free,
            front((1263,544,1427,798)),front((1271,699,1426,926)),front((1243,879,1392,1009)),
            1340+608j,1348+746j,1350+912j,994,.89),
    4: View(west((126,5,353,538)),216+398j,257+43j,.742,-30-137j,42-121j,west_armor,west_free,
            west((151,539,310,811)),west((151,699,313,942)),west((116,892,277,1008)),
            228+601j,233+763j,231+929j,995,.92),
    5: View(rear((128,3,389,529)),261+375j,248+45j,.79,74-140j,-62-100j,rear_armor,rear_free,
            rear((144,529,338,798)),rear((144,697,338,940)),rear((147,883,287,1009)),
            236+595j,245+750j,240+916j,999,.77),
    7: View(rear((1160,3,1400,528)),1283+375j,1304+46j,.786,62-110j,-65-127j,rear_armor,rear_free,
            rear((1221,529,1413,798)),rear((1220,699,1410,940)),rear((1258,882,1408,1009)),
            1313+596j,1322+748j,1314+916j,997,.79),
}


def sword_arm(aim, action, i, shoulder):
    sign = -1 if 3 <= aim <= 5 else 1
    depth = sin(aim*pi/4)
    _, _, _, a, b, angle = pose(action,i)
    def project(pitch, length):
        axis = 1j*turn(pitch)
        return complex(axis.real*cos(aim*pi/4), axis.imag+.40*depth*axis.real)*length
    elbow = shoulder+project(a,122)
    grip = elbow+project(b,134)
    if aim == 3:
        elbow -= 44
        grip -= 37
    if aim == 4 and action not in ('cast','runCast'):
        elbow -= 33
        grip -= 27
    if aim == 5:
        elbow -= 61+1j
        grip -= 106-2j
    extension = .97 if aim == 4 else .81
    if action in ('cast','runCast'):
        phase = (1,3,5)[i] if action == 'cast' else i
        swing = (0,.05,.38,1,.93,.72,.35,.13)[phase]
        angle += 38*swing*depth
        extension -= .12*swing*abs(depth)
        grip += sign*19*swing
        if aim in (1,5):
            elbow += 40j*swing
            grip += (30j+sign*13)*swing
    return elbow, grip, angle, extension


def guard(aim, action, i, step):
    view = views[aim]
    bob, sway, wind = sweep(action,i,step,aim)
    facing = cos(aim*pi/4)
    near = facing > 0
    lean = pose(action,i)[1]*facing
    root = complex(.5*sway, bob-50)
    right = root+view.right*turn(lean)
    left = root+view.left*turn(lean)
    elbow, grip, angle, extension = sword_arm(aim,action,i,right)
    counter = 8 if action == 'idle' else 37
    if action == 'run':
        counter = (2,9,31,52,58,40,19,5)[i]
    free_elbow = left+turn(counter*facing)*121j
    free_hand = free_elbow+turn((counter-62)*facing)*113j
    if action in ('cast','runCast','dash'):
        free_elbow = left+complex(-130*facing,94)
        free_hand = free_elbow+complex(-137*facing,50)
    crown = root+(view.tie-view.belt)*view.scale*turn(lean)
    layer = Layer('upper')
    flow = 39*wind+sway*.8
    if action == 'cast':
        flow = (6,34,41)[i]*facing
    if aim == 1:
        layer.paste(hair,163+133j,crown,flow+14,.99)
    elif aim in (3,4):
        layer.paste(lock,1104+105j,crown,24+flow,.67)
    for close in (False, True):
        if close:
            layer.paste(view.jacket,view.belt,root,lean,view.scale)
        light = 1.02 if close else .79
        if near == close:
            view.bronze.draw(layer,right,elbow,grip,light)
        else:
            view.free.draw(layer,left,free_elbow,free_hand,light)
    if aim in (5,7):
        layer.paste(PONY,1329+84j,crown,flow+27*facing,.71,1.12)
    return layer.finish(), sword(grip,angle,aim,extension)


def foot_pose(aim, action, i, side):
    angle = aim*pi/4
    foot, pitch, planted = ankle(action,i,side,aim)
    z = cos(angle)*side*72
    if isinstance(action,int):
        heading = (aim+action)*pi/4
        phase = (i+(4 if side < 0 else 0))%8
        reverse = 3 <= action <= 5
        along = stride(phase,reverse)[0]
        z += along*sin(heading)*(-1 if reverse else 1)
        if aim == 4 and action in (2,6):
            foot -= side*63+(0,0,-18,-30,0,34,42,24)[phase]
            pitch = stride(phase,reverse)[2]*.48
        if aim != 4:
            pitch *= .79
    elif action == 'idle' and aim != 4:
        foot += side*(50*cos(angle)-54*sin(angle))+(18j if aim in (1,5) else -4j)
    elif action == 'cast' and aim in (1,5):
        foot += side*77*cos(angle)
    return z, side, foot+65j, pitch, planted


def trouser(layer, view, aim, bob, state):
    z, side, toe, pitch, planted = state
    facing = cos(aim*pi/4)
    hip = complex(-42*sin(aim*pi/4)*side,bob+4)
    size = 1+z/1760
    light = .94+z/1270
    rotation = pitch*facing
    joint = toe-1j*(view.sole-view.ankle.imag)*.87*size
    axis = joint-hip
    bend = sqrt(max(15**2,185**2-(abs(axis)/2)**2))
    knee = hip+.5*axis-1j*axis/abs(axis)*bend*facing
    layer.bone(view.thigh,view.hip,view.knee,hip,knee,view.width*size,light)
    layer.bone(view.shin,view.knee,view.ankle,knee,joint,view.width*size,light)
    layer.paste(view.boot,view.ankle,joint,rotation,.87*size,light=light)
    if planted:
        layer.data['plant'] = point(toe/4)


def tails(layer, aim, action, i, bob):
    if aim == 1:
        drape(layer,action,i,aim,bob,False)
        drape(layer,action,i,aim,bob,True)
        return
    _, sway, wind = sweep(action,i,0,aim) if isinstance(action,str) else sweep('run',i,action,aim)
    if aim == 7:
        angle = 15+43*wind+sway
        if action == 'cast':
            angle = (12,31,47)[i]
        layer.paste(LONG,923+716j,complex(-32,bob-28),angle+10,1.56,1.24,1.09)
        layer.paste(SHORT,945+716j,complex(9,bob-26),angle+sway*.8-8,1.47,1.28,1.03)
        return
    angle = 24+46*wind+sway
    if action == 'cast':
        angle = (22,-3,-13)[i]
    if action == 'dash':
        angle = -27
    layer.paste(long,859+614j,complex(22,bob-25),angle,.86)
    layer.paste(short,870+607j,complex(30,bob-21),angle+sway*.7,.79)


def legs(aim, action, i):
    layer = Layer('lower')
    bob = BOB[i%4] if isinstance(action,int) else 0
    if aim < 5:
        tails(layer,aim,action,i,bob)
    far, near = sorted(foot_pose(aim,action,i,s) for s in (-1,1))
    trouser(layer,views[aim],aim,bob,far)
    layer.paste(pelvis,1130+472j,7j,scale=1.02,light=.83)
    trouser(layer,views[aim],aim,bob,near)
    if aim in (5,7):
        tails(layer,aim,action,i,bob)
    x, y = int(layer.hip.real*2), int(layer.hip.imag*2)
    layer.canvas.paste((0,0,0,0),(x-17,0,x+17,y-20))
    return layer.finish()
