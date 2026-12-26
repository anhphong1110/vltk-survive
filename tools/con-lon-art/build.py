import sys
from pathlib import Path

from canvas import save_sheet
from thunder import cast_aura, chain_bolt, electric_burst, heaven_pillar, scorch, slanted_bolt, thunder_clap
from wards import glyph_seal, judgement, lying_talisman, standing_ward, ward_array
from winds import clear_guard, dust_vortex, gale, star_orb, storm_funnel, wind_ring

OUT = Path(__file__).resolve().parents[2] / "public/assets/art/con-lon"

SHEETS = {
    "cast": (cast_aura, 5),
    "bolt": (chain_bolt, 2),
    "burst": (electric_burst, 4),
    "pillar": (heaven_pillar, 8),
    "slant": (slanted_bolt, 6),
    "clap": (thunder_clap, 5),
    "scorch": (scorch, 4),
    "array": (ward_array, 4),
    "arrayJade": (lambda: ward_array("jade"), 4),
    "ward": (standing_ward, 5),
    "judgement": (judgement, 5),
    "chaos": (lambda: glyph_seal("亂", "gold"), 4),
    "bind": (lambda: glyph_seal("絆", "jade"), 4),
    "talisman": (lying_talisman, 6),
    "vortex": (dust_vortex, 5),
    "funnel": (storm_funnel, 4),
    "orb": (star_orb, 4),
    "gale": (gale, 5),
    "gust": (wind_ring, 4),
    "guard": (clear_guard, 6),
}

for name in sys.argv[1:] or SHEETS:
    draw, columns = SHEETS[name]
    size = save_sheet(draw(), OUT / f"{name}.webp", columns)
    print(name, size, (OUT / f"{name}.webp").stat().st_size // 1024, "KB")
