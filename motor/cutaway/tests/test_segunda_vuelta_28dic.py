"""LOS DOCE DEL 28-12, SEGUNDA VUELTA (27-12-2026, 18:56, Luis: «ve fotograma y mejora los vídeos y vuelve a hacerlos»). Lo que se vio mal mirándolos a tira y que no tiene que volver:
invitados escondidos pegados al techo, la barra de bar detrás de la pared, mostradores que enseñan las piernas y cortes pedidos que el ensayo contaba como saltos."""
import json
import re
from pathlib import Path

import pytest

from cutaway.engine import ensayo

SRC = Path(__file__).resolve().parents[1] / "render" / "src"
KIT = {p["name"]: p for p in json.loads((SRC / "kit_places.json").read_text(encoding="utf-8"))["places"]}
HAND = {n: p for n, p in KIT.items() if any(q[0] == "plano" for q in p["props"])}
SETS = (SRC / "KitSets.ts").read_text(encoding="utf-8")


def _of(kind):
    return [(n, p, q) for n, p in HAND.items() for q in p["props"] if q[0] == kind]


def test_lo_que_cuelga_existe():
    kinds = set(re.findall(r"^  (\w+): \(c, w, h", (SRC / "WallHand.ts").read_text(encoding="utf-8"), re.M)); hung = _of("wall_art"); assert len(hung) > 100
    for n, _, q in hung:
        for it in q[4]["items"]:
            assert it[0] in kinds, f"{n}: no hay dibujo «{it[0]}»"
            assert 0.3 <= it[3] <= 6 and 0.3 <= it[4] <= 2.5, f"{n}: «{it[0]}» mide {it[3]} × {it[4]}"


def test_las_fotos_de_la_pared_existen():
    t = (SRC / "WallHand.ts").read_text(encoding="utf-8"); pics = set(re.findall(r"(\w+): \(c, w, h\) =>", t[t.index("const PICS"):t.index("export const WALL")]))
    for n, _, q in _of("wall_art"):
        for it in q[4]["items"]:
            if it[0] == "frame":
                assert it[6]["of"] in pics, f"{n}: no hay foto «{it[6]['of']}»"


@pytest.mark.parametrize("piece", ["peekers", "drop_fork"])
def test_la_altura_no_se_cuenta_dos_veces(piece):
    """`own` ya sube el grupo a `y`; la pieza que además suma `o.y` por dentro salía al doble de altura: los invitados con gorro, en el techo."""
    line = next(x for x in SETS.split("\n") if x.startswith(f"  {piece}(A")); assert "y: 0" in line


def test_la_barra_del_bar_cabe_delante_de_la_pared():
    """La trasera con las botellas va 0,98 m por detrás: con z −2,4 quedaba detrás de la pared (−3,2) y solo se veían los tiradores."""
    late = [n for n, p, q in _of("bar_back") if p.get("indoor") and q[2] < -2.15 and n[:2] in {"mb", "fb"}]; assert not late, late


def test_un_corte_pedido_no_es_un_salto():
    row = lambda f, x, k: {"f": f, "id": "a", "i": True, "bt": f / 30, "p": [x, 1.4, 5], "q": [0, 0, 0, 1], "e": [1.5, 2.7, 0, 0], "v": 40, "m": None, **({"k": k} if k else {})}
    base = [row(f, 0.002 * f, None) for f in range(20)]; jump = [row(f, 2 + 0.002 * f, None) for f in range(20, 40)]; cut = [row(f, 2 + 0.002 * f, 1) for f in range(20, 40)]
    assert ensayo.camera(base + jump)["jumps"] and not ensayo.camera(base + cut)["jumps"]


def test_mostradores_macizos():
    """Delante de quien está de pie, un mostrador con su frente: con una tabla se le veían las piernas por debajo."""
    assert len(_of("bar_front")) >= 12
