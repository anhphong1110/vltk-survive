import numpy as np

from studio import DEPTH, TURN, blurred, burn, curve, flare, rising, smooth, spot, strokes, turbulence
from canvas import star
from thunder import glowing, jagged


def cast(frame,t):
    x,y = frame.x-80,frame.y-80
    r,a = np.hypot(x,y),np.arctan2(y,x)
    pull = 1-smooth(0,0.79,t)
    noise = turbulence(x/47,y/49,t*0.55)
    wave = np.cos(5*a-0.165*r+8*t+noise)
    shape = 1 - abs(r-16-36*pull)/25
    burn(frame, shape*(0.58+0.54*wave) + 0.21*(noise-0.5), glow=6)
    paths = []
    for i in range(5):
        arm = []
        for k in np.linspace(0,1,20):
            radius = 9 + pull*32 + 24*k
            angle = i*TURN/5-1.6*t + radius*0.033
            arm.append((80+radius*np.cos(angle),80+radius*np.sin(angle)))
        paths.append((arm,2.5,0.93))
    glowing(frame,paths,"ember",4)
    power = smooth(0.21,0.68,t)
    frame.light(spot(frame,80,80,21)*1.5 + star(frame,80,80,67,2.1,0.35), "ivory", power)
    frame.fade_by(smooth(77,67,r))
    frame.fade(1-smooth(0.69,1,t))


def burning(frame,t):
    x,y = frame.x-38,frame.y-84
    u = -y/76
    noise = turbulence(x/47,y/69,t)
    curl = x + 19*(noise-0.5) + 7*np.sin(12*u + t*TURN)
    wall = 1.15 - abs(curl)/(25-15*u) - 0.87*u + 1.19*(noise-0.5)
    flame = wall * smooth(1.02,0.8,u)*smooth(-0.13,0.1,u)
    burn(frame,flame*smooth(35,23,abs(x)),glow=4)
    flare(frame,38,79,18,0.83)
    rising(frame,t,28,13,38,72,25,52)


def scorch(frame,t):
    x,y = frame.x-88,(frame.y-64)/DEPTH
    r,a = np.hypot(x,y),np.arctan2(y,x)
    rng = np.random.default_rng(448)
    grain = turbulence(x/79,y/66,0)
    roll = np.cos(3*a-TURN*t)
    dist = r + 11*(grain-0.5) + 4*np.sin(11*a)
    ash = smooth(82,52,dist) * (0.08+0.5*smooth(14,44,dist)) * (0.57+grain*0.58)
    frame.over((0.15,0.065,0.024), ash)
    faults = []
    for i in range(15):
        angle = TURN*i/15
        direction = np.array([np.cos(angle), np.sin(angle)*DEPTH])
        p = (88,64) + direction*rng.uniform(20,48)
        q = (88,64) + direction*rng.uniform(59,77)
        faults.append((jagged(rng,p,q,8,4),1.8,0.97))
    cracks = strokes(frame,faults)
    frame.over((0.07,0.035,0.024), blurred(cracks,1.7)*1.75)
    lava = np.exp(-((dist-66)/6)**2)*(grain+0.44*roll)
    burn(frame,0.73*lava + cracks*(0.51+0.31*roll),0.82,4)
    frame.fade_by(smooth(85,77,r))


def bleed(frame,t):
    paths = []
    for i in (-1,0,1):
        spine = curve((15+7*i,15-6*i),(33+8*i,27),(42,58-6*i),(73+6*i,72-6*i))
        paths.append((spine[round(11*t):round(17+19*smooth(0,0.29,t))], 3.7-2*t,0.95))
    level = strokes(frame,paths)
    burn(frame,blurred(level,2.65)*0.77 + level*0.43, glow=3)
    frame.light(star(frame,44,44,38,1.6,0.38),"ember",1-t)
    frame.fade(1-smooth(0.39,1,t))
