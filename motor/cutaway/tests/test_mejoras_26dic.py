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
    assert "drapedSkirt(k as never, torso, sp.bottom" in TOON and "fall?.(L, R);" in TOON   # las cuentas de la tela, en test_personajes_31dic.py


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


def test_una_sola_luna_en_toda_la_noche():
    """La fase de la luna sale del vídeo (primer sitio), no de cada sitio: la misma noche no salta de llena a menguante."""
    sky = (SRC / "Sky.ts").read_text(encoding="utf-8")
    assert "night ? moonPhase() : 0" in sky and "r(5) < 0.3 ? 1 : 0" not in sky
    assert ".bg);" in next(l for l in (SRC / "Episode.tsx").read_text(encoding="utf-8").splitlines() if "setStoryMoon(p.scenes" in l)


def test_no_hay_puf_si_no_se_ha_cambiado():
    """Tras un plano sin él (la madre y el jefe), vuelve con la misma ropa: no es un cambio de traje."""
    code = (SRC / "InfoScene.tsx").read_text(encoding="utf-8")
    assert "poof: prevKit !== undefined &&" in code and "for (let i = k - 1; i >= 0; i--)" in code


def test_objetos_y_piezas_nuevos_del_26():
    things = (SRC / "HandThings.ts").read_text(encoding="utf-8")
    for name in ("suitcase", "tennis_ball", "calendar_bite"):
        assert f"{name}: t(" in things and f'"{name}"' in TOON
    assert "wash_candy(A, k" in KIT and "export function washCandy" in (SRC / "Pieces11.ts").read_text(encoding="utf-8")


def test_la_perrera_suena_a_perrera_y_un_ascenso_es_bueno():
    from cutaway.engine import ambience, score
    assert ambience.kind_of("toon_dgshel")[0] == "kennel" and ambience.kind_of("toon_dgwin")[0] == "fair"
    assert score.GOOD.search("PROMOTED") and "hired|promot" in (SRC / "InfoScene.tsx").read_text(encoding="utf-8")
