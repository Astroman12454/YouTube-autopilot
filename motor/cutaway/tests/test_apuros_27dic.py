"""Los nueve vídeos de apuros del 27-12-2026 (NORMAS §32): piezas registradas, mesa sin mantel que no se cuelga, alturas que no se suman dos veces y vista previa que no se come la memoria."""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / "cutaway" / "render" / "src"
MINE = ("br", "gb", "tw", "wj", "hb", "pk", "fc", "kw", "yt")


def _places():
    return [p for p in json.loads((SRC / "kit_places.json").read_text(encoding="utf-8"))["places"] if p["name"][:2] in MINE and any(q[0] == "plano" for q in p["props"])]


def test_todas_las_piezas_de_los_sitios_existen():
    kit = (SRC / "KitSets.ts").read_text(encoding="utf-8")
    known = set(re.findall(r"^  ([a-z_0-9]+)\(A, k, x, z, ry, o\)", kit, re.M))
    lost = {(p["name"], q[0]) for p in _places() for q in p["props"] if q[0] not in known}
    assert len(_places()) >= 150 and not lost, lost


def test_cada_sitio_lleva_una_sola_camara():
    assert not [p["name"] for p in _places() if sum(q[0] == "plano" for q in p["props"]) != 1]


def test_mesa_sin_mantel_no_se_cuelga():
    s = (SRC / "Pieces15.ts").read_text(encoding="utf-8")
    body = s[s.index("export function dineTable"):s.index("// ----", s.index("export function dineTable"))]
    assert "const wood = (o.drop ?? 0.4) < 0.02" in body and "if (!wood) drawn(g," in body   # con drop 0, los cuadros daban vueltas sin fin


def test_la_altura_no_se_suma_dos_veces():
    # `own()` ya coloca el grupo en `y`: dentro de una pieza de estas no se vuelve a leer
    for f in ("Pieces15.ts", "Pieces16.ts", "Pieces17.ts"):
        s = (SRC / f).read_text(encoding="utf-8")
        assert not re.findall(r"\bo\.y\b", s), (f, re.findall(r".{40}\bo\.y\b.{20}", s)[:3])


def test_gestos_gorros_y_objetos_nuevos_en_los_dos_lados():
    from cutaway.engine import validate
    toon = (SRC / "Toon3D.tsx").read_text(encoding="utf-8")
    for p in ("raise_hand", "touch", "loaded"):
        assert p in validate.POSES_3D and f'"{p}"' in toon
    hats = (SRC / "Cartoon.ts").read_text(encoding="utf-8")
    for h in ("plu", "leaf", "shako"):
        assert h in validate.HATS and f'"{h}"' in hats
    things = (SRC / "HandThings.ts").read_text(encoding="utf-8")
    for q in ("trumpet", "cup_broccoli", "lunch_broccoli", "bbq_fork", "safety_card"):
        assert f"{q}:" in things and f'"{q}"' in toon


def test_vista_previa_suelta_la_memoria_del_sonido():
    s = (ROOT / "scripts" / "dev" / "animatica.py").read_text(encoding="utf-8")
    assert "def draw(a)" in s and '"--no-video"' in s and "return draw(a)" in s
