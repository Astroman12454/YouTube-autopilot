"""LA ZANJA CONTRA LA EX (28-12-2026): el sitio que crece suena mientras crece, y las palabras pegadas a la cámara van detrás de su cámara."""
import json
from pathlib import Path

from cutaway.engine import piece_sounds as ps

SRC = Path(__file__).resolve().parents[1] / "render" / "src"
PLACES = json.loads((SRC / "kit_places.json").read_text(encoding="utf-8"))["places"]


def test_lo_que_crece_suena_y_lo_quieto_calla():
    names = {c[0] for c in ps.cues("moat_home", {"dig": [[0, 0.1], [1.5, 1]], "wall": [[2, 0], [3, 1]], "ang": [[4, 0], [4.5, 1]], "hot": {"wall": 5}}, 6)}
    assert {"scrape", "thud", "creak", "slam", "sparkle"} <= names
    assert ps.cues("moat_home", {"conc": 1, "lv": 1, "wall": 1}, 4) == []
    assert all(c[1] >= 0 for c in ps.cues("moat_home", {"lv": [[-0.3, 1], [1, 0]]}, 3))


def test_la_palabra_va_despues_de_la_camara_y_el_jardin_pinta_su_suelo():
    seen = 0
    for p in PLACES:
        kinds = [q[0] for q in p["props"]]
        if "cam_word" in kinds:
            seen += 1
            assert "plano" in kinds and kinds.index("plano") < kinds.index("cam_word"), p["name"]
        if "moat_home" in kinds:
            assert p.get("fore") is False, f"{p['name']}: sin fore false, las losas flotan en el agua"
    assert seen >= 4
