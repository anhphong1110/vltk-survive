import numpy as np

from studio import TURN, burn, colored, curve, flare, motes, polygon, smooth, spot, turbulence
from canvas import star
from thunder import glowing


def wake(frame, t, x, y, radius, length):
    u, v = (x-frame.x)/length, (frame.y-y)/radius
    plume = turbulence(u-t, v/2, 0)
    curl = 0.32*np.sin(TURN*(u*1.6-t)) + 0.51*(plume-0.5)
    width = np.clip(0.72-u*0.58, 0.07, 0.88)
    heat = (1.03-u) * np.exp(-((v-curl)/width)**2) + 0.82*(plume-0.54)
    heat *= smooth(-0.16, 0.08, u) * smooth(1, 0.59, u) * smooth(1.44, 0.64, abs(v))
    burn(frame, heat, glow=4)
    paths = []
    for i in range(20):
        age = (t+i*0.618) % 1
        px = x-age*length
        py = y+np.sin(i*2.87)*radius*(0.48+0.7*age)
        paths.append(([(px, py), (px + length*0.07, py)], 1.3, np.sin(age*np.pi)))
    motes(frame, paths)


def arrow(frame, t):
    wake(frame, t, 125, 32, 20, 121)
    paths = [([(21,32), (142,32)], 2.4, 1)]
    for s in (-1, 1):
        tip = [(148,32), (99,32+s*18), (112,32+s*6), (88,32)]
        frame.over(colored("fire", 0.96-abs(frame.y-32)/21), polygon(frame, tip))
        paths.append((tip, 2.1, 1))
        paths.append(([(121,32), (75,32+11*s), (88,32+3*s), (37,32+8*s)], 1.7, 0.86))
    glowing(frame, paths, "ember", 5)
    flare(frame, 121, 32, 16, 0.85)
    frame.light(star(frame, 128, 32, 20, 1.4, t*TURN), "ivory")


def dagger(frame, t):
    t %= 1
    x, y = frame.x-72, frame.y-64
    a, r = np.arctan2(y,x), np.hypot(x,y)
    stream = np.cos(3*(a - t*TURN/3) - r/13)
    burn(frame, np.exp(-((r-46-3*stream)/6)**2)*(0.58+0.48*stream), glow=4)
    paths = []
    for s in (-1, 1):
        edge = curve((130,64), (100,64+29*s), (44,64+18*s), (19,64+36*s))
        bevel = curve((19,64+36*s), (50,64+3*s), (76,64+6*s), (130,64))
        frame.over(colored("fire", 1.04-abs(y)/32 + 0.1*stream), polygon(frame, np.concatenate((edge,bevel))))
        paths.extend([(edge, 2.5, 1), (bevel, 1.5, 0.88)])
    for i in range(3):
        angle = (i+t)*TURN/3
        paths.append(([(72+49*np.cos(u),64+49*np.sin(u)) for u in np.linspace(angle,angle+1.24,24)], 2.4, 1))
    glowing(frame, paths, "ember", 5)
    frame.light(spot(frame, 72, 64, 12) + star(frame,72,64,32,1.6,t*TURN/4),"ivory")


def dash(frame, t):
    wake(frame, t, 184, 48, 34, 179)
    paths = []
    for side in (-1,1):
        for i in range(3):
            height = (14 + i*10)*side
            path = curve((9+i*26,48+height), (90,48+height*0.8), (187,48+height*1.5), (219-i*7,48))
            paths.append((path, 2.65-i*0.56, 0.95))
    body = [(197,40),(189,41),(182,35),(151,30),(165,41),(126,48),(159,53),(130,69),
            (169,59),(189,64),(180,77),(201,63),(186,51),(208,49),(191,46)]
    mask = polygon(frame, body)
    frame.over(colored("fire", 0.57+(frame.x-145)/141), mask)
    paths.append((body, 2, 1))
    glowing(frame, paths, "ember", 6)
    frame.light(spot(frame,195,33,8)*1.52, "ember")
    frame.light(spot(frame,193,33,5)*1.3, "ivory")
    flare(frame, 191, 48, 19, 0.82)


def meteor(frame, t):
    y = 139
    x = 48
    u = (y-frame.y)/134
    noise = turbulence((frame.x-x)/54, u*1.3-t, t*2)
    v = (frame.x-x)/23 + (noise-0.5)*0.46 + u*0.58
    heat = (1.1-u)*np.exp(-(v**2)*1.25) + (noise-0.52)*0.74
    burn(frame, heat*smooth(-0.13, 0.05, u)*smooth(1, 0.63, u)*smooth(1.4,0.78,abs(v)))
    for size in (29, 16):
        frame.light(spot(frame,x,y,size,1.16)*1.2,"fire")
    paths = []
    for i in (-1,1):
        path = curve((x,y+18),(x+36*i,y),(x+8*i,y-55),(x+21*i-10,43))
        paths.append((path,2,0.92))
    glowing(frame, paths, "ember", 5)
    frame.light(star(frame,x,y,34,2.3,0.24),"ivory")
    frame.fade_by(smooth(175,155,frame.y)*smooth(47,35,abs(frame.x-x)))
