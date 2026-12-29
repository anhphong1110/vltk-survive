from math import cos, sin, pi, sqrt, copysign

from paint import Layer, boot, long_tail, pelvis, point, shin, short_tail, trousers


BOB = (7, 17, -1, -14)
SWEEP = (0, 8, 5, -3, -8, -4, 0, 4)
GROUND = 424
STEP = 185*16/14
DEPTH = .3


def stride(phase, backward):
    along = (STEP/2, -STEP/2, -215, -253, -183, -21, 141, 218)
    lift = (0, 0, 68, 162, 219, 182, 112, 56)
    pitch = (0, 0, 38, 70, 81, 50, 6, -13)
    index = (1-phase)%8 if backward else phase
    return along[index], lift[index], pitch[index]


def ankle(action, i, side, aim):
    facing = aim*pi/4
    lane = 19*side
    lateral = complex(-sin(facing)*43*side, cos(facing)*lane)
    base = lateral + (GROUND-65)*1j
    forward = complex(cos(facing), .4*sin(facing))
    if isinstance(action, int):
        angle = action*pi/4
        phase = (i+(4 if side == -1 else 0))%8
        reverse = 3 <= action <= 5
        along, lift, pitch = stride(phase, reverse)
        heading = (aim+action)*pi/4
        motion = complex(cos(heading), sin(heading))*(-1 if reverse else 1)
        reach = along*motion
        if abs(motion.imag) > .5:
            profile = (0,0,69,155,198,145,29,-5) if sin(heading)>0 else (0,0,-5,29,145,198,155,69)
            reach = complex(reach.real, reach.imag*DEPTH if phase < 2 else -profile[phase])
            lift = 0
        if aim == 0 and action in (2, 6):
            crossing = (0, 0, -18, -30, 0, 34, 42, 24)[phase]
            return base+reach+side*69+crossing-lift*.60j, pitch*.48, phase < 2
        return base+reach-lift*1j, pitch*abs(cos(angle)), phase < 2
    if action == 'dash':
        return base+side*forward*221-(78 if side == 1 else 121)*1j, (8 if side == 1 else 52), False
    if action == 'cast':
        if side == -1:
            return base-forward*141, 0, False
        return base+forward*(94 if i == 0 else 157)-(28j if i == 0 else 0), (-11 if i == 0 else 0), False
    return base-side*forward*50, 0, False


def joint(hip, foot, aim, action):
    axis = foot-hip
    length = 180 if action == 'idle' else 191
    bend = sqrt(max(14**2, length**2-(abs(axis)/2)**2))
    if action == 'idle':
        bend = min(30, bend)
    return (hip+foot)/2-1j*axis/abs(axis)*bend*cos(aim*pi/4)


def leg(layer, action, i, aim, side, bob, near):
    right = complex(-sin(aim*pi/4), cos(aim*pi/4)*.23)
    hip = right*side*32 + (bob+3)*1j
    foot, pitch, planted = ankle(action, i, side, aim)
    knee = joint(hip, foot, aim, action)
    left = 3 <= aim <= 5
    value = 1.11 if near else .71
    depth = 1
    if aim == 0 and action in (1,2,3,5,6,7):
        z = stride((i+(4 if side == -1 else 0))%8, 3 <= action <= 5)[0]
        depth += z*sin(action*pi/4)*(-1 if 3 <= action <= 5 else 1)/1600
        value = (.97 if near else .85)*depth
    layer.bone(trousers, 1130+463j, 1119+625j, hip, knee, .84*depth, value, left)
    layer.bone(shin, 1119+632j, 1108+809j, knee, foot, .84*depth, value, left)
    width = .6+.4*abs(cos(aim*pi/4))
    layer.paste(boot, 1108+809j, foot+65j*(1-depth), -pitch if left else pitch, .92*depth, width, value, left)
    if planted:
        layer.data['plant'] = point((foot+65j)/4)


def drape(layer, action, i, aim, bob, long):
    facing = cos(aim*pi/4)
    angle = (3, 6, 4, 1)[i%4]
    flutter = (1,0,-1,0)[i%4]
    if isinstance(action, int):
        speed = cos((aim+action)*pi/4)
        angle = copysign(61+SWEEP[i], speed)-23*copysign(1, facing)
        flutter = 4 + SWEEP[(i+2)%8]/2
        if speed*facing < -.5:
            angle = -copysign(54+SWEEP[i], facing)
        if abs(speed) < .1:
            angle = 12*copysign(1, facing)
    elif action == 'dash':
        angle = 62
    elif action == 'cast':
        angle = (8, 50, 39)[i]
    if not isinstance(action, int):
        angle *= facing
    target = complex(-34*facing, bob-24)
    if long:
        layer.paste(long_tail, 176+412j, target, angle, .94, 1.22, mirror=facing < 0)
    else:
        layer.paste(short_tail, 168+412j, target, angle+flutter*facing, .98, 1.24, .85, facing < 0)


def lower(aim, action, i):
    if aim in (1,3,4,5,7):
        from oblique import legs
        return legs(aim, action, i)
    if aim == 2:
        from axial import FrontLeg, legs
        return legs(aim, action, i, FrontLeg)
    if aim == 6:
        from axial import legs
        from back import RearLeg
        return legs(aim, action, i, RearLeg)
    layer = Layer('lower')
    bob = BOB[i%4] if isinstance(action, int) else 0
    side = -1 if 3 <= aim <= 5 else 1
    if aim == 0 and action in (2,6):
        side = (1 if action == 2 else -1)*(1 if i in (0,5,6,7) else -1)
    back = aim in (5, 6, 7)
    retreat = isinstance(action, int) and action in (3,4,5)
    if not back:
        drape(layer, action, i, aim, bob, False)
        if not retreat:
            drape(layer, action, i, aim, bob, True)
    leg(layer, action, i, aim, -side, bob, False)
    layer.paste(pelvis, 1130+472j, 7j, 0, .99, 1.02, .86)
    leg(layer, action, i, aim, side, bob, True)
    if back:
        drape(layer, action, i, aim, bob, False)
    if back or retreat:
        drape(layer, action, i, aim, bob, True)
    x, y = int(layer.hip.real*2), int(layer.hip.imag*2)
    layer.canvas.paste((0,0,0,0), (x-17, 0, x+17, y-20))
    return layer.finish()
