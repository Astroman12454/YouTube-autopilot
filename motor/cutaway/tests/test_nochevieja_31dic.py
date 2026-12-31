"""31-12-2026 · los once de Nochevieja (Pieces36.ts): piezas dadas de alta, objetos de mano en los dos sitios, el sombrero con bigote en motor y validador, y los fallos vistos al montarlos."""
import re
from pathlib import Path

from cutaway.engine import piece_sounds as P
from cutaway.engine import validate as V

SRC = Path(__file__).resolve().parents[1] / "render" / "src"
read = lambda f: (SRC / f).read_text(encoding="utf-8")


def test_las_piezas_estan_dadas_de_alta():
    kit, src = read("KitSets.ts"), read("Pieces36.ts")
    used = re.findall(r"\n  ([a-z_0-9]+)\(A, k, x, z, ry, o\) \{ PM36\.([A-Za-z]+)\(", kit)
    assert len(used) >= 60
    for n, f in used:
        assert f"export function {f}(" in src, n


def test_los_objetos_de_mano_estan_en_los_dos_sitios():
    hands, toon = read("HandThings.ts"), read("Toon3D.tsx")
    for n in ("grape", "celery", "lettuce_head"):
        assert re.search(rf"\b{n}: t\(", hands) and f'"{n}"' in toon, n


def test_el_disfraz_lleva_sombrero_y_bigote():
    assert "disguise" in V.HATS and read("Cartoon.ts").count('"disguise"') == 2 and "out.disguise" in read("Hats.ts")


def test_cada_sonido_existe_y_cae_dentro():
    names = set(P.HIT_SYNTH) | set(P.LOOP_SYNTH) | set(P.TAKES) | set(P.BEDS)
    for kind, o in {"ship_box": {"open": [[0, 1], [0.5, 0]]}, "under_bed": {"boom": [0.1]}, "food_fight": {}, "fire_window": {}, "pizza_perp": {}, "shower_box": {}, "big_stamp": {"at": 0.2}, "bucket_pour": {"at": 0.1}, "list_paper": {"items": [[0.2, "1"]]}}.items():
        got = P.cues(kind, o, 2.0); assert got, kind
        for c in got:
            assert c[1] >= 0 and c[0] in names, (kind, c)


def test_las_solapas_de_la_caja_cierran_hacia_dentro():
    """Cerrada (0) quedaban hacia fuera y la caja se veía abierta."""
    assert "h.rotation.x = PI * (1 - a) + 0.75 * a" in read("Pieces36.ts")


def test_pedir_s7_es_pedir_s07():
    """`retouch --solo s7` no dibujaba nada cuando la escena se llama s07."""
    from cutaway.engine import takes
    q = {"shot": "s07.3", "a": 0, "b": 30}
    assert takes.wanted("s7", q) and takes.wanted("s07", q) and takes.wanted("s7.3", q) and not takes.wanted("s17", q) and not takes.wanted("s7.2", q)
