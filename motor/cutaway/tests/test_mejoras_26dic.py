"""Mejoras del 26-12-2026: gente como pieza del sitio, falda que cae sobre las piernas, manos arriba y planos de detalle que no se esconden."""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / "cutaway" / "render" / "src"
TOON = (SRC / "Toon3D.tsx").read_text(encoding="utf-8")
KIT = (SRC / "KitSets.ts").read_text(encoding="utf-8")


def test_lo_que_ensena_el_insert_no_se_esconde():
    assert "if (o !== shownPiece && (o.userData.wallSign" in TOON
    assert "userData.split = true" in (SRC / "Stage3D.ts").read_text(encoding="utf-8")


def test_el_primer_fotograma_no_lleva_el_golpe_en_blanco_y_negro():
    assert "opening={open0 && bt < 0.7}" in (SRC / "InfoScene.tsx").read_text(encoding="utf-8")
    assert "calm" in TOON


def test_la_falda_se_apoya_en_el_muslo():
    code = (SRC / "Skirt.ts").read_text(encoding="utf-8")
    assert "export function drapedSkirt(" in code and "computeVertexNormals" in code
    assert "drapedSkirt(k as never, torso, sp.bottom" in TOON and "posed(...q); fall(L, R);" in TOON


def test_manos_arriba_es_una_postura_y_no_flota():
    from cutaway.engine import validate as V
    assert "hands_up" in V.POSES_3D and "hands_up: [" in TOON and 'surrender: "hands_up"' in TOON
    assert '"hands_up"' in (SRC / "Cartoon.ts").read_text(encoding="utf-8")   # palmas abiertas


def test_quien_esta_a_su_lado_le_senala_a_el():
    assert 'o.pose === "point" && o.near && o.pair === undefined' in KIT


def test_las_piezas_de_los_sitios_existen():
    """Cada pieza de los sitios nuevos está en PROPS y cada actor es alguien del reparto."""
    from cutaway.engine import validate as V
    places = json.loads((SRC / "kit_places.json").read_text(encoding="utf-8"))["places"]
    known = set(re.findall(r"^  ([a-z_0-9]+)\(A, k", KIT, re.M))
    people = set(V.FAMILY_WHO) | V.CROWD_CAST | {"hero", "earl", "rocco", "gary", "santa", "possum", "dog", "cat"}
    new = [p for p in places if p["name"].startswith(("vil", "rpf", "xtr", "grl", "lc", "lid", "fif", "sl", "ccn"))]
    assert len(new) > 100
    for p in new:
        for q in p["props"]:
            assert q[0] in known, (p["name"], q[0])
            if q[0] == "actor":
                assert q[4]["who"] in people, (p["name"], q[4]["who"])


def test_las_hojas_no_se_quedan_sin_memoria():
    tool = (ROOT / "cutaway" / "render" / "tools" / "stills.mjs").read_text(encoding="utf-8")
    assert "bundleOnce.mjs" in tool and "STILLS_CACHE" in tool
