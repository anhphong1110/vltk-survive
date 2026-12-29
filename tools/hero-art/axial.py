from cmath import phase as direction
from math import cos, degrees, pi, sin

from PIL import Image

from gait import BOB, SWEEP, ankle, stride
from paint import DESIGN, Layer, Piece, long_tail, point, short_tail


def kit(name):
    painting = Image.open(DESIGN / name).convert('RGBA')
    painting.putalpha(painting.getchannel('A').point(lambda a: min(255,max(0,(a-24)*1.18))))

    def crop(box, path=None):
        return Piece(box, path, painting)

    return crop


front = kit('front.png')


class FrontLeg:
    thigh = front((142,533,310,785), [(155,539),(305,539),(303,729),(290,757),
                                           (256,778),(200,777),(152,749)])
    shin = front((145,658,306,940), [(148,750),(175,701),(219,675),(261,686),
                                          (296,719),(296,921),(145,924)])
    foot = front((177,851,275,1011), [(187,901),(220,856),(261,898),(274,1008),(179,1008)])
    bend = front((480,551,675,756), [(482,627),(528,570),(583,556),(624,576),
                                          (668,614),(663,699),(612,747),(530,747),(493,711)])
    angle = front((982,821,1119,923), [(992,850),(1041,826),(1116,881),(1116,920),(994,913)])
    sole = front((1210,740,1407,980), [(1230,799),(1301,760),(1380,794),(1390,975),(1224,975)])
    seat = front((166,566,290,689), [(166,572),(290,572),(284,614),(255,642),
                                       (228,650),(196,640),(169,615)])
    foot_anchor = 225+903j
    toe = 998
    side_anchor = 1024+861j
    heel = 896
    side_scale = 1.18


def travel(aim, step, i, side):
    phase = (i+(4 if side < 0 else 0))%8
    reverse = 3 <= step <= 5
    distance, _, _ = stride(phase, reverse)
    heading = (step+aim)*pi/4
    z = distance*sin(heading)*(-1 if reverse else 1)
    side_step = abs(cos(heading))
    lane = side*58*side_step*(1 if step in (1,2,3) else -1)
    return (1-phase)%8 if reverse else phase, z+lane, side_step


def stance(aim, action, i, side):
    foot, _, planted = ankle(action, i, side, aim)
    toe = foot+65j
    if not isinstance(action,int):
        offset = 1 if aim == 2 else -1
        spread = {'idle':32,'dash':46,'cast':68}[action]
        return toe-spread*side*offset, 0, toe.imag-424, .0, False
    phase, z, cross = travel(aim,action,i,side)
    if not planted:
        toe = complex(toe.real+side*(1 if aim==6 else -1)*(1-cross)*(15,9,18,32,28,12,0,4)[phase],
                      max(207,toe.imag))
    return toe, phase, z, cross, planted


def draw_leg(layer, art, state, hip, side, aim):
    toe, phase, z, cross, planted = state
    scale = 1 + z/1420
    light = 1.01 + z/1120
    spread = 1 if hip.real > 0 else -1
    size = .87*scale
    outgoing = cross > .55 and (planted or abs(toe.real) > 100)
    raised = (phase in (6,7) if aim == 2 else phase in (2,3,4)) and cross < .45
    if outgoing:
        size = art.side_scale*scale
        ankle_pos = toe-(art.heel-art.side_anchor.imag)*size*1j
    elif raised:
        size = (.46 if aim == 2 else .54)*scale
        ankle_pos = toe-(181 if aim == 2 else 189)*size*1j
    else:
        ankle_pos = toe-(art.toe-art.foot_anchor.imag)*size*1j
    knee_lift = (0,0,11,20,39,63,70,29)[phase]
    knee_y = max(60, ankle_pos.imag*.54 - knee_lift*(1-.55*cross))
    knee_x = hip.real*.5+toe.real*.5+spread*(22+abs(z)*.05)
    if cross > .55:
        knee_x += (toe.real-hip.real)*.13
    knee = complex(knee_x,knee_y)
    layer.bone(art.thigh, 226+579j, 226+733j, hip, knee, .81*scale, light, side < 0)
    layer.bone(art.shin, 226+733j, 225+900j, knee, ankle_pos, .8*scale, light, side < 0)
    if outgoing:
        layer.paste(art.angle, art.side_anchor, ankle_pos, scale=size,
                    light=light, mirror=hip.real<0 if planted else toe.real<0)
    elif raised:
        layer.paste(art.sole, 1307+790j, ankle_pos, spread*6, size, light=light, mirror=side<0)
    else:
        layer.paste(art.foot, art.foot_anchor, ankle_pos, 0 if planted else spread*6,
                    size, light=light, mirror=side<0)
    if phase in (4,5,6,7) and cross < .95:
        layer.paste(art.bend, 575+656j, knee, spread*5, .65*scale, 1.18, light, side<0)
    if planted:
        layer.data['plant'] = point(toe/4)


def panels(layer, aim, action, i, bob):
    moving = isinstance(action,int)
    wind = cos((aim+action)*pi/4) if moving else 0
    sweep = SWEEP[(i+2)%8] if moving else (0,2,0,-2)[i%4]
    fan = 22-15*abs(wind) if moving else 12
    if action == 'cast':
        fan = (11,30,25)[i]
    if action == 'dash':
        fan = 38
    for side, piece, x in [(1, long_tail,176),(-1,short_tail,168)]:
        wave = sweep if side == 1 else SWEEP[i]*.7
        angle = 43*wind+wave+side*(fan-23)
        layer.paste(piece, x+412j, complex(-24*side,bob-22), angle,
                    .83 if moving else .91, 1.65, 1.12, side<0)


def legs(aim, action, i, art):
    layer = Layer('lower')
    bob = BOB[i%4] if isinstance(action,int) else 0
    if aim == 2:
        panels(layer,aim,action,i,bob)
    layer.paste(art.seat, 226+600j, 10j, scale=1.04, width=1.27, light=.83)
    states = [(stance(aim,action,i,s), s) for s in (-1,1)]
    for state, side in sorted(states, key=lambda entry:entry[0][2]):
        hip = complex(side*(40 if aim == 6 else -40),bob+5)
        draw_leg(layer,art,state,hip,side,aim)
    if aim == 6:
        art.panels(layer,action,i,bob)
    x, y = int(layer.hip.real*2), int(layer.hip.imag*2)
    layer.canvas.paste((0,0,0,0), (x-17,0,x+17,y-20))
    return layer.finish()


def sweep(action, i, step, aim):
    if action in ('run','runCast'):
        return BOB[i%4], SWEEP[(i+1)%8], cos((aim+step)*pi/4)
    if action == 'cast':
        return (4,18,12)[i], (6,-10,-5)[i], (.4,-.7,-.25)[i]
    if action == 'dash':
        return 22, -12, .58
    return (0,-5,-8,-3)[i], (0,2,0,-2)[i], 0


def garment(layer, piece, pivot, shoulder, elbow, grip, light=1, folded=False):
    sleeve, cuff, hand = piece
    arm, fold, wrist, fist = pivot
    if not folded:
        layer.bone(sleeve, arm, fold, shoulder, elbow, .78, light)
    axis = (grip-elbow)/abs(grip-elbow)
    layer.bone(cuff, fold, wrist, elbow, grip-axis*19, .8, light)
    layer.paste(hand, fist, grip, degrees(direction(axis/1j)), .81, light=light)
    if folded:
        layer.bone(sleeve, arm, fold, shoulder, elbow, .78, light)
