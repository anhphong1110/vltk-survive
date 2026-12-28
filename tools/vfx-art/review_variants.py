from math import cos, sin, tau

from PIL import Image

from gallery import gallery, sector
from review import DEPTH, RING, SKILLS, actor, draw, play
from review_fire import cuts
from studio import ART

VARIANTS = [
    ("Viêm Bộc Trảm", "BASE   /   55", 340),
    ("Bộc Liệt Trảm", "A   /   70", 340),
    ("Tuyệt Mệnh Trảm", "B   /   50", 340),
    ("Phần Thân Quyết", "3 × R18   /   R120", 220),
    ("Liệt Hỏa", "Cast   /   R36", 75),
    ("Hỏa Lộ", "Scorch   /   R80", 240),
    ("Cán Long Văn", "2 × R33", 116),
    ("Đoạn Hồn Đao", "R27", 93),
    ("Giáp Vảy Đồng", "R110", 115),
    ("Mũ Lông Hạc", "R19", 310),
    ("Hàn Băng Lý", "R45   /   R60", 215),
    ("Ngọc Bội Song Ngư", "R34", 250),
    ("Thiên Lôi", "4   /   R58", 89),
    ("Băng Sơn Liệt Địa", "A   /   R220", 132),
    ("Địa Mạch Tam Chấn", "B   /   R260", 225),
]


def pillar(pic, ms):
    if ms >= 240:
        return
    sheet = Image.open(ART/"con-lon/pillar.webp")
    x = int(ms/30)*160
    bolt = sheet.crop((x,0,x+160,480)).resize((72,216),Image.Resampling.LANCZOS)
    pic.paste(bolt,(132,1),bolt)


def variants(pic, i, ms):
    if i < 3:
        cuts(pic,ms,("base","a","b")[i])
        return
    if i == 3:
        play(pic,RING,ms,168,151,120,opacity=0.75)
        for j in range(3):
            a = tau*(ms/2400+j/3)
            play(pic,"fire/burning",ms+j*800/3,168+120*cos(a),151+120*sin(a)*DEPTH,18)
    if i == 5:
        play(pic,"fire/scorch",ms,168,156,80,opacity=0.72)
        play(pic,"fire/burning",ms,168,155,15,opacity=0.85)
    if i == 8:
        play(pic,"thunder/nova",ms,168,156,110)
    if i == 10:
        for j in range(6):
            play(pic,"thunder/frost",ms+(5-j)*200,60+22*j,156,45,opacity=0.55)
        play(pic,"thunder/frost",ms-160,200,156,60)
    if i == 12:
        play(pic,"thunder/nova",ms*320/240,168,199,58)
    if i in [13,14]:
        form = SKILLS["lietDiaChan"]["a" if i==13 else "b"]
        for at in form["atMs"]:
            if ms >= at:
                sector(pic,"thunder/lietDiaChan",ms-at,35,132,form["radius"],form["halfAngle"],form["lanes"])
    actor(pic,168,199 if i==12 else 156)
    if i == 4:
        play(pic,"fire/cast",ms,168,108,36)
    if i == 6:
        play(pic,"thunder/echo",ms,168,108,33,-35)
        play(pic,"thunder/echo",ms-60,168,108,33,35)
    if i == 7:
        play(pic,"fire/bleed",ms,168,108,27)
    if i == 8 and ms < 320:
        play(pic,"thunder/shell",ms,168,108,42)
    if i == 9:
        play(pic,"thunder/feather",ms,190,60,19)
    if i == 11 and ms < 400:
        draw(pic,"thunder/twinFish",round(ms*0.015),168,108,34)
    if i == 12:
        pillar(pic,ms)


if __name__ == "__main__":
    gallery("variants",VARIANTS,variants,"BIẾN THỂ   /   TRANG BỊ")
