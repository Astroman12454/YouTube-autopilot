"""30-12-2026 · los seis guiones (Pieces28.ts, Pieces29.ts, HandD30.ts): piezas dadas de alta y con sonido, objetos de mano en los dos sitios, y los fallos que se vieron al montarlos."""
import re
from pathlib import Path

from cutaway.engine import piece_sounds as P

SRC = Path(__file__).resolve().parents[1] / "render" / "src"
KIT = ("trebuchet", "fly_thing", "pilot_dog", "cloud_run", "pop_stand", "kitchen_cart", "push_cart", "bare_lot", "bell_plate", "walk_dog", "casserole", "puck_table", "two_shakers", "kitchen_door", "lap_blanket",
       "bingo_wall", "bingo_cage", "mob_scooter", "pudding_big", "lunch_fridge", "chain_sandwich", "laser_net", "lunch_bank", "vault_room", "cctv_wall", "button_pop", "lake_dock", "fold_seat", "bowl_lanes", "rods_up")
HAND = ("ex_hoodie", "big_fork", "sugar_cup", "burger_tray", "ladder_hand", "beige_dish", "bingo_card", "lunch_roco", "lunch_rocco", "lunch_linda", "lunch_boss", "lunch_bitten", "lunch_lock", "pickle", "photo_camera", "fold_chair_hand", "cane", "sunday_plate")


def test_las_piezas_estan_dadas_de_alta_y_suenan():
    kit, snd = (SRC / "KitSets.ts").read_text(encoding="utf-8"), Path(P.__file__).read_text(encoding="utf-8")
    for n in KIT:
        assert f"\n  {n}(A, k, x, z, ry, o)" in kit, n
        assert f'kind == "{n}"' in snd, n


def test_los_objetos_de_mano_estan_en_los_dos_sitios():
    hands, toon = ((SRC / f).read_text(encoding="utf-8") for f in ("HandThings.ts", "Toon3D.tsx"))
    for n in HAND:
        assert re.search(rf"\b{n}: t\(", hands) and f'"{n}"' in toon, n


def test_cada_sonido_existe_y_cae_dentro():
    names = set(P.HIT_SYNTH) | set(P.LOOP_SYNTH) | set(P.TAKES) | set(P.BEDS)
    for kind, o in {"trebuchet": {"fire": 0.2}, "fly_thing": {"what": "couch", "from": [0, 0, 0], "to": [1, 1, 1], "at": 0.1, "T": 0.5}, "kitchen_door": {"shut": 0.3, "chop": 0, "notes": 0.5, "laugh": 0.9}, "lunch_fridge": {"eaten": 0.4, "fix": 1.0},
                    "bowl_lanes": {"roll": 0.1, "hit": 0.8}, "puck_table": {"shot": 0.4}}.items():
        got = P.cues(kind, o, 2.0); assert got, kind
        for c in got:
            assert c[1] >= 0 and c[0] in names, (kind, c)


def test_la_manta_no_es_el_asiento():
    """Con la manta en las piernas, el ajuste de asientos tomaba la manta por el sillón y la hundía: no se veía en ningún plano."""
    assert "o.userData.lap" in (SRC / "SitFit.ts").read_text(encoding="utf-8") and "g.userData.lap = true" in (SRC / "KitSets.ts").read_text(encoding="utf-8")
