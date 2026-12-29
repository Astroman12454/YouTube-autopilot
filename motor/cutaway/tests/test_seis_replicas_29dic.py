"""29-12-2026 · las seis réplicas (Pieces30.ts, Pieces31.ts, Pieces32.ts, HandD31.ts, Mummy.ts): piezas dadas de alta y con su sonido, la palma puesta en un sitio, el vendado y el gorro de faraón en los dos lados."""
import re
from pathlib import Path

from cutaway.engine import piece_sounds as P
from cutaway.engine import validate as V

SRC = Path(__file__).resolve().parents[1] / "render" / "src"
KIT = ('hot_plate', 'boil_glass', 'air_table', 'city_under', 'sky_window', 'boss_desk', 'desk_phone', 'desk_drawer', 'boat_trailer', 'stock_board', 'boss_portrait', 'pillow_pile', 'truck_home', 'one_drawer', 'fancy_pool', 'truck_bed', 'new_locks', 'blister', 'cal87', 'star_sky', 'car_up', 'wheel_roll', 'big_weights', 'casket_top', 'casket_side', 'funeral_app', 'gold_litter', 'big_pyramid', 'tomb_wall', 'stone_door', 'chapel_doors', 'wrist_watch', 'dark_eyes', 'black_out', 'bed_top', 'phone_guest', 'bone_bit', 'dog_phone', 'dm_phone', 'jewel_box')


def test_las_piezas_estan_dadas_de_alta_y_tienen_su_linea_de_sonido():
    kit, snd = (SRC / "KitSets.ts").read_text(encoding="utf-8"), Path(P.__file__).read_text(encoding="utf-8")
    for n in KIT:
        assert f"\n  {n}(A, k, x, z, ry, o)" in kit, n
        assert f'kind == "{n}"' in snd, n


def test_cada_sonido_existe_y_cae_dentro():
    names = set(P.HIT) | set(P.LOOP)
    for kind, o in {"hot_plate": {"glow": [[0.2, 0], [0.5, 1]], "flame": 1}, "boil_glass": {"boil": 0.4}, "air_table": {}, "boss_desk": {"ring": 0}, "desk_drawer": {}, "boat_trailer": {"roll": [[0, 5], [0.4, 0]]}, "stock_board": {"at": 0.4},
                    "pillow_pile": {"at": 0.1, "n": 40}, "truck_home": {"slab": [[0, 0], [0.2, 1]], "walls": [[0.5, 0], [0.8, 1]]}, "fancy_pool": {}, "new_locks": {"at": 0.2}, "blister": {"open": [[0.3, 0], [0.6, 1]], "tooth": 0.5}, "funeral_app": {"press": 0.3},
                    "big_pyramid": {"kick": 0.3, "open": [[0, 1], [0.8, 0]]}, "stone_door": {"shut": [[0, 0], [1, 1]]}, "chapel_doors": {"open": [[0, 0], [0.5, 0], [1, 1]]}, "dm_phone": {"msgs": [{"s": "HI", "t": 0.2}, {"s": "HEY", "me": 1, "t": 0.8}]}}.items():
        got = P.cues(kind, o, 2.4); assert got, kind
        for c in got:
            assert c[1] >= 0 and c[0] in names, (kind, c)


def test_la_palma_se_puede_poner_en_un_sitio():
    """La pata pegada al plato caliente, las dos en el borde del ataúd: `"paw": [x, y, z, lado]` en el actor o en un paso."""
    toon, belly = ((SRC / f).read_text(encoding="utf-8") for f in ("Toon3D.tsx", "Belly.ts"))
    assert "export function pawPass" in belly and "q?.paw ?? o.paw" in toon


def test_gorro_de_faraon_y_vendado():
    assert "pharaoh" in V.HATS and '"pharaoh"' in (SRC / "Cartoon.ts").read_text(encoding="utf-8") and "out.pharaoh = g" in (SRC / "Hats.ts").read_text(encoding="utf-8")
    assert "if (o.mummy) mummyWrap(e.root, seamMat)" in (SRC / "Toon3D.tsx").read_text(encoding="utf-8")


def test_objetos_de_mano():
    hands, toon = ((SRC / f).read_text(encoding="utf-8") for f in ("HandThings.ts", "Toon3D.tsx"))
    for n in ("marsh_stick", "ice_water"):
        assert re.search(rf"\b{n}: t\(", hands) and f'"{n}"' in toon, n
