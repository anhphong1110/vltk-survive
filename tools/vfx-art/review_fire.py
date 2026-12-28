from math import cos, degrees, sin

import numpy as np
from PIL import Image

from gallery import gallery
from review import BLAST, BURST, CUT, DEPTH, LOTUS, RING, SKILLS, actor, cells, orbit, play

FIRE = [
    ("Hỏa Tiễn Liên Châu", "A   /   3 × R16", 285),
    ("Phi Đao Hồi Toàn", "B   /   R26", 390),
    ("Viêm Bộc Trảm", "R55   /   +180 ms", 160),
    ("Hỏa Vũ Mãn Thiên", "R120", 121),
    ("Xích Viêm Xung", "A   /   260 × 68", 120),
    ("Phượng Hoàng Niết Bàn", "A   /   R130", 104),
    ("Hỏa Liêm Trảm", "R125   /   140°", 115),
    ("Chu Tước Ấn", "R48   /   mark", 275),
    ("Cửu Dương Liên Hoa", "4 × R22", 185),
    ("Dương Viêm Hộ Tâm", "6 s   /   R95", 200),
    ("Nhiên Huyết Công", "6 s", 220),
    ("Hỏa bộc", "R90   /   300 ms", 136),
]


def cuts(pic, ms, form):
    spec = SKILLS["viemBocTram"][form]
    radius = spec["radius"]
    if ms < 240:
        play(pic, RING, ms, 168, 158, radius, opacity=1-ms/240)
    actor(pic, 168, 158)
    for i, angle in enumerate(spec["angles"]):
        play(pic, CUT, ms-i*180, 168, 116, radius, angle, height=0.7 if form=="b" else 1)


def rain(pic, ms):
    play(pic, RING, ms, 168, 157, 120, opacity=0.78)
    actor(pic, 168, 157)
    for i in range(5):
        t = ms-i*250
        angle, radius = 2.39996323*i, (0,84,45.6,98.4)[i%4]
        x, y = 168+radius*cos(angle), 157+radius*sin(angle)*DEPTH
        if -200 <= t < 0:
            play(pic, "fire/hoaVuManThien", 200+t, x+t/8, y+0.65*t, 18)
        play(pic, BURST, t, x, y, 22)


def reap(pic, ms):
    actor(pic, 154, 151)
    if ms >= 250:
        return
    im = cells("fire/hoaLienTram")[int(ms*0.032)].copy()
    y,x = np.mgrid[:im.height,:im.width]
    remaining = SKILLS["hoaLienTram"]["base"]["halfAngle"] - abs(np.arctan2((y-121)/DEPTH, x-16))
    mask = np.clip(remaining/0.18,0,1)
    im.putalpha(Image.fromarray((np.asarray(im.getchannel("A"))*mask).astype(np.uint8)))
    im = im.resize((152,191), Image.Resampling.LANCZOS)
    pic.paste(im, (77, 41), im)


def fire(pic, i, ms):
    if i == 0:
        actor(pic, 252, 166)
        for j in range(3):
            a, age = (j-1)*0.15, ms-j*30
            play(pic, "fire/hoaTienLienChau", age, 23+age*0.68*cos(a), 124+age*0.68*sin(a)*DEPTH, 16, degrees(a*DEPTH))
    elif i == 1:
        actor(pic, 248, 165)
        x = min(225, 15+0.56*ms, 225 - 0.56*(ms-675))
        angle = min(1, max(0,(ms-375)/300))*360
        play(pic, "fire/phiDaoHoiToan", ms, x, 124, 26, angle if ms<675 else 180)
    elif i == 2:
        cuts(pic,ms,"base")
    elif i == 3:
        rain(pic,ms)
    elif i == 4:
        for j in range(4):
            play(pic, RING, ms, 38+65*(j+0.5), 162, 34, opacity=0.68)
        actor(pic, 231, 162)
        if ms < 200:
            play(pic, "fire/xichViemXung", ms, 38+ms*1.3, 122, 34)
    elif i == 5:
        play(pic, BLAST, ms, 168, 166, 130)
        play(pic, RING, ms, 168, 166, 110, opacity=0.58)
        actor(pic, 168, 166)
        play(pic, "fire/phuongHoangNietBan", ms, 168, 166, 102)
    elif i == 6:
        reap(pic,ms)
    elif i == 7:
        actor(pic, 168, 168)
        play(pic, "fire/chuTuocAn", ms, 168, 120, 32)
    elif i == 8:
        orbit(pic, LOTUS, ms)
    elif i == 9:
        play(pic, BLAST, ms-360, 168, 168, 95)
        actor(pic, 168, 168)
        play(pic, "fire/duongViemHoTam", ms, 168, 120, 52, opacity=0.8)
    elif i == 10:
        actor(pic, 168, 168)
        play(pic, "fire/nhienHuyetCong", ms, 168, 120, 31, opacity=0.82)
    else:
        play(pic, BLAST, ms%400, 168, 147, 90)
        actor(pic, 168, 147)


if __name__ == "__main__":
    gallery("fire", FIRE, fire, "LIỆT HỎA")
