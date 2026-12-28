import sys

from studio import ART, SPRITES
from canvas import Frame, save_sheet
from impact import blast, burst, reaper, slash
from flight import arrow, dagger, dash, meteor
from phoenix import blood, guard, seal
from shared import bleed, burning, cast, scorch
from relics import echo, feather, frost, shell
from spirits import fish, phoenix
from lotus import lotus, ring
from sword import sword
from storm import armor, net, nova, quake, staff

DRAW = {
    "thunder/loiKiemTran": sword,
    "thunder/lietDiaChan": quake,
    "thunder/loiTruongTran": staff,
    "thunder/thienLoiVong": net,
    "thunder/banThachLoiGiap": armor,
    "thunder/nova": nova,
    "fire/viemBocTram": slash,
    "fire/cuuDuongLienHoa": lotus,
    "fire/ring": ring,
    "fire/burst": burst,
    "fire/blast": blast,
    "fire/hoaTienLienChau": arrow,
    "fire/phiDaoHoiToan": dagger,
    "fire/hoaVuManThien": meteor,
    "fire/xichViemXung": dash,
    "fire/phuongHoangNietBan": phoenix,
    "fire/hoaLienTram": reaper,
    "fire/chuTuocAn": seal,
    "fire/duongViemHoTam": guard,
    "fire/nhienHuyetCong": blood,
    "fire/cast": cast,
    "fire/burning": burning,
    "fire/scorch": scorch,
    "fire/bleed": bleed,
    "thunder/echo": echo,
    "thunder/frost": frost,
    "thunder/feather": feather,
    "thunder/shell": shell,
    "thunder/twinFish": fish,
}


def sequence(name):
    spec = SPRITES[name]
    count = spec["frames"]
    for index in range(count):
        frame = Frame(spec["width"], spec["height"])
        DRAW[name](frame, index / (count if spec["loop"] else count - 1))
        yield frame


if __name__ == "__main__":
    for name in sys.argv[1:] or DRAW:
        path = ART / (name + ".webp")
        size = save_sheet(sequence(name), path, SPRITES[name]["columns"])
        print(name, size, path.stat().st_size // 1024, "KB", flush=True)
