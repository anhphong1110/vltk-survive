import sys
from pathlib import Path

from canvas import save_sheet
from thunder import cast_aura, chain_bolt, electric_burst, heaven_pillar, slanted_bolt, thunder_clap
from wards import standing_ward, ward_array
from winds import clear_guard, star_orb, wind_ring

OUT = Path(__file__).resolve().parents[2] / "public/assets/art/con-lon"

SHEETS = {
    "cast": (cast_aura, 5),
    "bolt": (chain_bolt, 2),
    "burst": (electric_burst, 4),
    "pillar": (heaven_pillar, 8),
    "slant": (slanted_bolt, 6),
    "clap": (thunder_clap, 5),
    "array": (ward_array, 4),
    "ward": (standing_ward, 5),
    "orb": (star_orb, 4),
    "gust": (wind_ring, 4),
    "guard": (clear_guard, 6),
}

for name in sys.argv[1:] or SHEETS:
    draw, columns = SHEETS[name]
    size = save_sheet(draw(), OUT / f"{name}.webp", columns)
    print(name, size, (OUT / f"{name}.webp").stat().st_size // 1024, "KB")
