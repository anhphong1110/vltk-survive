from PIL import Image

from axial import front, garment, sweep
from guard import sword
from paint import DESIGN, Layer, Piece, hair, point, turn


BUST = front((126,6,378,519))
BRONZE = front((525,42,675,296)), front((548,266,650,453)), front((552,425,651,518))
FREE = front((877,40,1016,299)), front((900,268,994,457)), front((893,429,1000,516))
THRUST = front((1185,67,1444,461))
TIP = Piece((70,0,185,256), image=Image.open(DESIGN/'thrust.png').convert('RGBA').resize(
            (256,256),Image.Resampling.LANCZOS))
RIGHT = (601+110j,597+281j,597+438j,603+473j)
LEFT = (942+105j,948+281j,951+438j,944+473j)


def attack(action, i, sway):
    if action == 'idle':
        return -146-49j, -97-105j, -111+sway, .88, False
    if action == 'dash':
        return -166-75j, -146-39j, -152, .87, False
    if action in ('cast','runCast'):
        n = (1,3,5)[i] if action == 'cast' else i
        angles = (-110,-130,-150,91,63,26,-17,-83)
        widths = (.88,.80,.6,.35,.55,.82,.85,.81)
        hands = (-131-128j,-173-156j,-129-121j,-57-98j,-36-97j,50-59j,-9-53j,-67-82j)
        return -146+complex(n*8,-60), hands[n], angles[n], widths[n], n in (3,4)
    high = (0,-6,-22,-44,-54,-40,-23,-7)[i]
    return -148+complex(sway,-56+high*.5), complex(-115+sway,-66+high), -113+sway, .81, False


def end_on(grip):
    blade = Layer('weapon')
    stud = grip+13j
    blade.paste(TIP, 128+26j, stud, 4, .65)
    blade.data['tip'] = point(blade.hip+(stud+(23+222j)*turn(4)*.65)/4)
    return blade.finish()


def facing_viewer(action, i, step):
    layer = Layer('upper')
    bob, sway, wind = sweep(action,i,step,2)
    lean = 1 if action == 'idle' else (.9 if action == 'dash' else .96)
    root = complex(sway*.9,bob-52)
    angle = sway*.55
    crown = root-269j*turn(angle)*lean
    trail = 12+wind*44+sway-37*max(0,-wind)
    layer.paste(hair, 163+133j, crown, trail, .94, 1.25)
    shoulder = root+(-79-126j)*turn(angle)
    left = root+(70-112j)*turn(angle)
    wave = (0,21,36,46,27,5,-20,-13)[i] if action == 'run' else 0
    free_elbow = root+complex(142, -3-wave*.4)
    free_hand = root+complex(108, 103-wave*1.5)
    if action in ('cast','runCast','dash'):
        free_elbow = root+complex(165,-54)
        free_hand = root+complex(212,-14)
    garment(layer, FREE, LEFT, left, free_elbow, free_hand, .9)
    layer.paste(BUST, 249+403j, root, angle, .75*lean, 1/lean)
    elbow, grip, tilt, depth, thrust = attack(action,i,sway)
    grip += complex(sway,bob)
    if thrust:
        layer.bone(THRUST,1292+160j,1341+366j,shoulder,grip,.44,1.03)
    else:
        garment(layer, BRONZE, RIGHT, shoulder, elbow+complex(sway,bob), grip)
    return layer.finish(), end_on(grip) if depth < .4 else sword(grip,tilt,2,depth)
