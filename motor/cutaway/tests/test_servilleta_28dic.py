"""28-12-2026 · la idea de la servilleta (Pieces26.ts): piezas dadas de alta, servilleta en la mano y sonidos."""
from pathlib import Path

from cutaway.engine import piece_sounds as P

SRC = Path(__file__).resolve().parents[1] / "render" / "src"
KIT = ("napkin", "bank_front", "bank_room", "big_check", "napkin_tower", "desk_farm", "napkin_truck", "idea_stage", "crowd_sea", "beer_fridge", "mugs", "napkin_stand", "carpet_red", "roof_sign")


def test_las_piezas_estan_dadas_de_alta():
    kit = (SRC / "KitSets.ts").read_text(encoding="utf-8")
    for n in KIT:
        assert f"\n  {n}(A, k, x, z, ry, o)" in kit, n


def test_la_servilleta_se_lleva_en_la_mano():
    """En los planos de grito y de «congratulations» flotaba sobre la cabeza: ahora es un objeto de mano."""
    hands, toon = (SRC / "HandThings.ts").read_text(encoding="utf-8"), (SRC / "Toon3D.tsx").read_text(encoding="utf-8")
    for n in ("napkin_idea", "napkin_snot"):
        assert f"{n}: t(" in hands and f'"{n}"' in toon


def test_lo_que_pasa_suena():
    s = Path(P.__file__).read_text(encoding="utf-8")
    for n in ("napkin", "big_check", "napkin_tower", "napkin_truck", "idea_stage", "crowd_sea", "beer_fridge"):
        assert f'kind == "{n}"' in s, n
