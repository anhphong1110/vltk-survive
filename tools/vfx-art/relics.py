import numpy as np

from studio import DEPTH, TURN, curve, polygon, smooth, spot
from canvas import ellipse_ring, star
from thunder import glowing, jagged


def echo(frame,t):
    x = 14+68*smooth(0,0.83,t)
    paths = []
    for s in (-1,1):
        path = curve((8,32+s*19),(x-6,29+s*5),(x+4,32+s*15),(x+18,32))
        paths.append((path,2.8,1))
    paths.append(([(9,32),(x+24,32)],2.5,1))
    glowing(frame,paths,"gold",6)
    frame.light(star(frame,x+9,32,26,2,0.32),"ivory")
    frame.fade(1-smooth(0.38,1,t))


def frost(frame,t):
    paths = []
    rng = np.random.default_rng(262)
    for i in range(6):
        a = i*TURN/6
        d = np.array([np.cos(a),np.sin(a)*DEPTH])
        ice = jagged(rng,(56,40),(56,40)+46*d,3,4)
        paths.append((ice,2.15,1))
        for s in (-1,1):
            b = a+0.73*s
            paths.append(([ice[8],ice[8]+15*np.array([np.cos(b),DEPTH*np.sin(b)])],1.6,0.83))
    rim = ellipse_ring(frame,56,40,46,46*DEPTH,1.6)
    frame.light(0.53*rim, "azure")
    glowing(frame,paths,"azure",5)
    frame.fade(1-smooth(0.36,1,t))


def feather(frame,t):
    paths = []
    spine = curve((12,87),(37,41),(65,72),(88,8))
    paths.append((spine,2.3,1))
    for j in range(5):
        u,v = spine[4+j*5]
        paths.append((curve((u,v),(u+7,v-22),(u-5,v-18),(u+10+j,v-31)),2.2,0.89))
        paths.append((curve((u,v),(u+11,v+2),(u+24,v-5),(u+28-j,v-11)),2.1,0.86))
    glowing(frame,paths,"ivory",5,0.68+0.28*np.sin(TURN*t))
    point = spine[round(34*t)]
    frame.light(star(frame,*point,19,1.1),"gold",np.sin(np.pi*t))


def shell(frame,t):
    paths = []
    for i in range(6):
        a = TURN*i/6 - np.pi/2
        b = a+TURN/6
        p = np.array([np.cos(a), np.sin(a)])
        q = np.array([np.cos(b), np.sin(b)])
        cell = [(56,56)+u for u in (p*24,p*45,q*45,q*24,p*24)]
        frame.over((0.49,0.29,0.04),polygon(frame,cell)*(0.46+0.16*np.cos(t*TURN+a)))
        paths.extend([(cell,2,0.96), ([(56,56)+p*36,(56,56)+q*36],1,0.81)])
    glowing(frame,paths,"gold",4)
    frame.light(spot(frame,56,56,14)*0.68 + star(frame,56,56,28,1.7,t*TURN/4),"ivory")
