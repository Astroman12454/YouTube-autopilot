"""30-12-2026 · las seis pruebas (Pieces33.ts): piezas dadas de alta, con su línea de sonido, y cada sonido existe."""
from pathlib import Path

from cutaway.engine import piece_sounds as P

SRC = Path(__file__).resolve().parents[1] / "render" / "src"
KIT = ("thermo_big", "wall_prints", "sweater_pile", "long_beard", "poll_phone", "vote_hall", "pass_screen", "pass_flip", "cat_loaf", "room_fire", "bag_one", "bag_cabinet", "bag_chain", "bag_world", "good_bag", "suspect_wall", "safe_big", "glow_door")


def test_las_piezas_estan_dadas_de_alta_y_tienen_su_linea_de_sonido():
    kit, snd = (SRC / "KitSets.ts").read_text(encoding="utf-8"), Path(P.__file__).read_text(encoding="utf-8")
    for n in KIT:
        assert f"\n  {n}(A, k, x, z, ry, o)" in kit, n
        assert f'kind == "{n}"' in snd, n


def test_cada_sonido_existe_y_cae_dentro():
    names = set(P.HIT) | set(P.LOOP)
    for kind, o in {"thermo_big": {"at": 0.4}, "wall_prints": {"at": 0.1}, "sweater_pile": {"n": [[0, 1], [1.1, 9]]}, "long_beard": {"len": [[0, 0.05], [1, 0.7]]}, "poll_phone": {"at": 0.5}, "vote_hall": {"n": [[0, 0], [0.2, 1]]},
                    "pass_screen": {"at": 0.4}, "pass_flip": {"at": 0.4, "at2": 1.0}, "cat_loaf": {"up": [[0, 0], [0.3, 1]]}, "room_fire": {}, "bag_one": {"face": 1}, "bag_cabinet": {"open": [[0, 0], [0.3, 1]]}, "bag_chain": {"n": [[0, 1], [0.3, 3]]},
                    "bag_world": {}, "good_bag": {}, "safe_big": {"shut": [[0, 1], [0.4, 0]]}, "glow_door": {}}.items():
        got = P.cues(kind, o, 2.4)
        assert got, kind
        for c in got:
            assert c[0] in names and c[1] >= 0, (kind, c)
