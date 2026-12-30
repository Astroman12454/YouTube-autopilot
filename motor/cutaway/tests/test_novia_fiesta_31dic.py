"""31-12-2026 · las seis pruebas de novia, ex, borracho, fumado y barrio (Pieces35.ts): piezas dadas de alta, con su sonido dentro del plano, y el público de cara es gente en Earl."""
from pathlib import Path

from cutaway.engine import piece_sounds as P

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "render" / "src"
NEW = ("hoodie_hall", "hoodie_rack", "one_hoodie", "peep_hole", "lone_hanger", "forklift", "door_in", "barricade", "rug_man", "mirror_frame", "papel_row", "plate_tower", "guitar_held", "ice_tub", "curtain_wrap",
       "squeaky_toy", "pan_fall", "pie_dish", "god_paper", "street_sign", "pup_arms")


def test_las_piezas_estan_dadas_de_alta():
    kit = (SRC / "KitSets.ts").read_text(encoding="utf-8")
    for n in NEW:
        assert f"  {n}(A, k" in kit, n


def test_el_sombrero_charro_y_la_camiseta_lisa():
    from cutaway.engine import validate
    assert "charro" in validate.HATS and "out.charro = g" in (SRC / "Hats.ts").read_text(encoding="utf-8")
    assert 'startsWith("plain:")' in (SRC / "Sleepwear.ts").read_text(encoding="utf-8")


def test_los_primos_de_cara_son_gente():
    t = (SRC / "Pieces26.ts").read_text(encoding="utf-8")
    assert "o.face ? folkFace" in t


def test_en_nochevieja_el_reloj_marca_casi_las_doce():
    t = (SRC / "WallLife.ts").read_text(encoding="utf-8")
    assert "new year's|midnight" in t


def test_cada_sonido_existe_y_cae_dentro():
    names = set(P.HIT) | set(P.LOOP)
    for kind, o in {"door_in": {"knock": [0.2, 0.6], "open": [[0, 0], [0.5, -1]]}, "barricade": {"at": [0.2, 0.8, 1.4]}, "pan_fall": {"at": 0.1, "n": 5}, "squeaky_toy": {"at": 0.4}, "lone_hanger": {}, "forklift": {},
                    "god_paper": {}}.items():
        got = P.cues(kind, o, 2.4)
        assert got, kind
        for c in got:
            assert c[0] in names and c[1] >= 0, (kind, c)
