import numpy as np

from studio import TURN, burn, colored, curve, flare, polygon, rising, smooth, spot, turbulence
from thunder import glowing


def feather(frame, shaft, tip, width, bend, heat, paths):
    delta = np.array(tip) - shaft
    normal = np.array([-delta[1], delta[0]]) / np.hypot(*delta)
    q, r = shaft + 0.29*delta, shaft + 0.66*delta
    edge = curve(shaft, q + normal*(bend+width), r + normal*(bend+width), tip)
    fold = curve(tip, r + normal*(bend-width*0.5), q + normal*(bend-width*1.35), shaft)
    mask = polygon(frame, np.concatenate((edge, fold)))
    frame.over(colored("fire", heat), mask)
    paths.extend([(edge, 2.1, 0.95), (fold, 1.25, 0.7)])


def seal(frame, t):
    x,y = 72,72
    phase = TURN*(t % 1)
    frame.light(0.41*spot(frame,x,y,49),"fire")
    paths = []
    for i in range(4):
        a = phase/4 + i*TURN/4
        paths.append(([(x+58*np.cos(v),y+58*np.sin(v)) for v in np.linspace(a,a+1.3,30)], 2.6,1))
        q = a+1.43
        paths.append(([(x+r*np.cos(q),y+r*np.sin(q)) for r in (53,64)], 3.3,1))
    for s in (-1,1):
        paths.append(([(72,15),(72+49*s,72),(72,129)], 1.55, 0.9))
        for i in range(3):
            paths.append((curve((72,87-i*7), (72+s*26,77), (72+s*14,61-i*5), (72+s*(42-7*i),62-i*9)), 3.2,1))
    paths.append((curve((72,109),(98,86),(49,29),(82,39)),4.6,1))
    paths.append(([(64,41),(77,35),(88,45)],2.8,1))
    glowing(frame, paths, "ember", 6)
    flare(frame,x,y+9,17,0.82+0.16*np.cos(phase))


def guard(frame,t):
    phase = TURN*t
    x,y = 88,89
    paths = []
    energy = turbulence(frame.x/90,frame.y/91,t)
    frame.light(0.42*spot(frame,x,y,51),"fire")
    for s in (-1,1):
        for i in range(4):
            tip = x+s*(76-i*6), 36+i*22+3*np.sin(phase+i)
            feather(frame,(x+s*17,132),tip,9,-s*(6+5*i),energy*0.64+0.15,paths)
        paths.append(([(x,141),(x+s*44,102),(x+s*37,52),(x,28)],2.3,0.93))
        paths.append((curve((x,114),(x+s*43,74),(x+s*21,50),(x,74)),3.4,1))
    glowing(frame, paths, "ember", 5)
    flare(frame,88,94,18,0.88+0.12*np.cos(phase))
    rising(frame,t,484,22,x,112,63,68)


def blood(frame,t):
    phase = TURN*t
    x, y = frame.x-64, frame.y-83
    noise = turbulence(x/55,y/62,t)
    pulse = np.sin(phase)
    line = np.abs(x + 10*np.sin(y/16+phase))
    taper = np.clip((y+80)/70,0,1)
    heat = np.exp(-(line/(8+21*taper))**2)*(0.55+taper*0.55) + (noise-0.57)*0.83
    burn(frame, heat*smooth(25,0,y)*smooth(-78,-51,y)*smooth(55,25,line))
    paths = []
    for s in (-1,1):
        paths.append((curve((64,108),(64+46*s,81),(64+22*s,70),(64+6*pulse,34)), 2.8, 1))
        paths.append((curve((64,118),(64+74*s,87),(64+29*s,61),(64+42*s,31)), 1.6, 0.92))
    glowing(frame,paths,"ember",5)
    frame.light(spot(frame,64,83,12+pulse*3)*1.5,"ivory")
    rising(frame,t,90,24,64,76,43,52)
