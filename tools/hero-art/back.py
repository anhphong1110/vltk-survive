from math import cos, pi

from axial import garment, kit, sweep
from gait import SWEEP
from guard import sword
from paint import Layer, Piece, matte, turn


back = kit('back.png')
BUST = back((123,2,355,513))
PONY = back((1258,42,1426,505)).clean_hair()
LEFT = back((519,52,658,295)), back((553,269,638,445)), back((551,420,644,503))
SLEEVE = back((882,152,1024,290),[(886,153),(1023,154),(1014,233),(987,271),
                                  (967,285),(939,283),(914,264),(889,230)])
FOLD = back((906,190,1004,291),[(912,242),(922,210),(971,204),(995,227),
                               (994,258),(973,283),(934,282),(912,264)])
RIGHT = SLEEVE, back((905,270,997,450)), back((900,421,1002,507))
CAP = back((880,56,1024,194),[(883,58),(1022,58),(1019,193),(983,172),
                            (946,168),(916,148),(888,164)])
LONG = Piece((884,708,938,923),[(913,709),(935,709),(915,848),(914,920),
                             (896,868),(886,837)],matte())
SHORT = Piece((934,708,978,915),[(935,709),(956,709),(976,837),(966,859),
                               (944,911),(946,847)],matte())
FREE = (578+123j,597+282j,604+427j,598+456j)
BRONZE = (948+162j,954+285j,949+426j,945+459j)


class RearLeg:
    thigh = back((138,527,306,792), [(150,531),(300,531),(301,730),(277,766),
                                          (247,783),(195,779),(150,733)])
    shin = back((138,662,310,937), [(145,736),(185,690),(225,675),(268,686),
                                        (300,730),(296,916),(142,917)])
    foot = back((178,851,274,1008), [(184,896),(224,859),(261,899),(271,1007),(179,1007)])
    bend = back((484,543,662,765), [(490,605),(543,558),(607,557),(652,595),
                                          (655,675),(619,707),(569,719),(513,696)])
    angle = back((980,814,1110,937), [(990,866),(1032,836),(1104,878),(1105,926),(990,927)])
    sole = back((1211,728,1427,1005), [(1244,806),(1300,749),(1381,795),(1400,994),(1225,994)])
    seat = back((161,559,291,672), [(162,564),(290,564),(283,618),(247,644),
                                         (222,649),(186,639),(166,613)])
    foot_anchor = 224+901j
    toe = 994
    side_anchor = 1018+871j
    heel = 917
    side_scale = 1.19

    @staticmethod
    def panels(layer,action,i,bob):
        moving = isinstance(action,int)
        wind = cos((6+action)*pi/4) if moving else 0
        flare = 15-10*abs(wind) if moving else 5
        if action == 'cast':
            flare = (9,26,19)[i]
        if action == 'dash':
            flare = 29
        for side, piece, pivot in [(1,LONG,923+716j),(-1,SHORT,945+716j)]:
            flutter = SWEEP[(i+side)%8] if moving else (0,1,2,1)[i%4]
            angle = 49*wind+side*flare+flutter
            scale = 1.48 if moving else 1.62
            layer.paste(piece,pivot,complex(-23*side,bob-31),angle,scale,1.13,1.07)


def arc(action, i, sway):
    if action == 'idle':
        return 149-39j, 44-82j, -128+sway, .87
    if action == 'dash':
        return 133-65j, 91-39j, -124, .72
    if action in ('cast','runCast'):
        n = (1,3,5)[i] if action == 'cast' else i
        elbow = (144-57j,149-78j,132-115j,104-118j,111-113j,124-86j,126-61j,136-46j)
        hand = (68-131j,104-148j,62-143j,88-165j,56-147j,17-126j,32-114j,58-105j)
        return elbow[n], hand[n], (-105,-85,-82,-75,-85,-143,-123,-111)[n], (.77,.72,.54,.36,.55,.77,.81,.8)[n]
    lift = (0,3,18,26,39,27,9,0)[i]
    return complex(151+sway,-39-lift), complex(43+sway*.5,-78-lift), -131-sway*.25, .73


def facing_away(action, i, step):
    layer = Layer('upper')
    bob, sway, wind = sweep(action,i,step,6)
    root = complex(-sway*.85,bob-52)
    rotation = -.52*sway
    lean = 1 if action == 'idle' else (.9 if action == 'dash' else .96)
    scale = .836*lean
    left = root+(-73-117j)*turn(rotation)
    right = root+(79-122j)*turn(rotation)
    elbow, hand, angle, reach = arc(action,i,sway)
    elbow += complex(-sway,bob)
    hand += complex(-sway,bob)
    pulse = (18,27,24,7,-14,-20,-6,9)[i] if action == 'run' else 0
    free_elbow = root+complex(-135,-7-pulse)
    free_grip = root+complex(-110,80-pulse*2)
    if action in ('cast','runCast','dash'):
        free_elbow = root+complex(-157,-37)
        free_grip = root+complex(-190,36)
    garment(layer, LEFT, FREE, left, free_elbow, free_grip, .88)
    garment(layer, RIGHT, BRONZE, right, elbow, hand, .96, folded=True)
    layer.paste(FOLD,953+253j,elbow-10j,rotation-21,.72)
    layer.paste(BUST, 235+359j, root, rotation, scale, 1/lean)
    layer.paste(CAP, 953+141j, right, rotation, .82)
    crown = root+(-2-315j)*scale*turn(rotation)
    trail = 52*wind+sway*1.4
    if action in ('cast','runCast'):
        phase = (1,3,5)[i] if action == 'cast' else i
        lag = (0,.42,.86,1,.74,.33,0,0)[phase]
        trail += (38-trail)*lag
    length = .69 if action == 'idle' else .74-.04*abs(wind)
    layer.paste(PONY,1329+84j,crown,trail,length,1.09)
    return layer.finish(), sword(hand,angle,6,reach)
