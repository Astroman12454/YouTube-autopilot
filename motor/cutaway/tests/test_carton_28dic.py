"""28-12-2026 · la mansión de cartón (Pieces25.ts): la acera, la casa que crece, la rata y el cartón por dentro."""
import json
from pathlib import Path

from cutaway.engine import piece_sounds

SRC = Path(__file__).resolve().parents[1] / "render" / "src"


def test_las_piezas_estan_dadas_de_alta():
    kit = (SRC / "KitSets.ts").read_text(encoding="utf-8")
    for n in ("card_home", "box_street", "rat", "flute_cut"):
        assert f"\n  {n}(A, k, x, z, ry, o)" in kit


def test_las_claves_del_guion_existen_en_la_casa():
    src = (SRC / "Pieces25.ts").read_text(encoding="utf-8")
    places = json.loads((SRC / "kit_places.json").read_text(encoding="utf-8"))
    places = places if isinstance(places, list) else places["places"]
    used = {k for p in places for q in p["props"] if q[0] == "card_home" for k in (q[4] if len(q) > 4 else {})}
    assert used, "ningún sitio usa la mansión"
    for k in used - {"bx", "house"}:
        assert f'K("{k}"' in src, k


def test_lo_que_crece_suena():
    s = Path(piece_sounds.__file__).read_text(encoding="utf-8")
    assert 'kind == "card_home"' in s and 'kind == "flute_cut"' in s


def test_la_rata_lee_las_marcas_y_se_lleva_la_almohada():
    """28-12: el camino de la rata iba con «m1+.8» y se comparaba como texto: posición NaN, y «a rat takes the pillow» salía sin rata."""
    src = (SRC / "Pieces25.ts").read_text(encoding="utf-8"); rat = src[src.index("export function rat("):src.index("LAS ONDAS") if "LAS ONDAS" in src else len(src)]
    assert "[when(at), ...q]" in rat and "o.grab" in rat
