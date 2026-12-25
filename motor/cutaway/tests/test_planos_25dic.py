"""CORTES QUE SE NOTAN (25-12-2026): el corte de relleno acercaba un 15–30 % y parecía el mismo plano dando un tirón. Ahora corta a otro tamaño: medio cuerpo, la cara del que
reacciona o los dos de cerca; y el segundo plano seguido en un sitio se acerca. Framing.closeOn, closeOnTwo, singleZoom y reactor."""
import re
from pathlib import Path

import pytest

from .test_grupos_25dic import _node, needs_node

SRC = Path(__file__).resolve().parents[1] / "render/src"
FR, TOON, INFO = ((SRC / n).read_text(encoding="utf-8") for n in ("Framing.ts", "Toon3D.tsx", "InfoScene.tsx"))


def _num(name: str) -> float:
    return float(re.search(rf"\b{name} = ([\d.]+)", FR).group(1))


def test_cada_corte_cambia_de_tamano():
    # la regla del 30 %: por debajo, el ojo ve un tirón y no otro plano
    assert _num("CLOSE_ONE") >= 1.6 and _num("SINGLE_MIN") >= 1.6 and _num("AGAIN_ONE") >= 1.3 and _num("AGAIN_TWO") >= 1.3
    assert _num("CLOSE_ONE") / _num("AGAIN_ONE") >= 1.24
    assert 640 <= _num("CLOSE_TOP") <= 700   # la coronilla, justo debajo del titular
    assert "again={sameRun % 2 === 1" in INFO and "nudge !== false" in INFO


def test_solo_se_acerca_cuando_el_plano_es_de_ellos():
    """Con un grupo, algo del sitio nombrado, una pieza con la que hace algo o un efecto, el corte es el de siempre: no se saca del cuadro lo que se cuenta."""
    block = TOON[TOON.index("const plainShot = "):TOON.index("if (!done && punch) punchIn(")]
    for w in ("!wide", "!crowd", "!naming", "!handy", "!fxKind", "!smash", "!drop", "!ride", "!touched", "q.take", "FULL_FIGURE.has("):
        assert w in block, w
    assert "touching" in block and "gap !== undefined" in block   # los que se tocan salen los dos


@needs_node
def test_el_plano_de_cerca_centra_la_cabeza_debajo_del_titular():
    d = _node("""
const { closeOn, singleZoom, reactor, headAt } = F;
const k = new R.Kit(), a = R.buildEarl3D(k), b = R.buildFamily3D(new R.Kit(), "mom"), pose = (e, x, z) => { e.pose({ pose: "stand", mood: "neutral", bt: 2, fx: 0.5, from: "stand" }, 3, 0, x, z); e.root.visible = true; e.root.updateMatrixWorld(true); };
const cam = () => { const c = new THREE.PerspectiveCamera(33, 9 / 16, 0.1, 60); c.position.set(0, 1.3, 7.2); c.lookAt(0, 1.05, 0); c.updateMatrixWorld(); return c; };
pose(a, 0.35, 0); let c = cam(); const before = headAt(c, a.root); const ok = closeOn(c, a.root, 1.68), after = headAt(c, a.root);
pose(a, -0.62, 0); pose(b, 0.62, 0); c = cam(); const z = singleZoom(c, b.root, a.root); closeOn(c, b.root, z); const me = headAt(c, b.root), other = headAt(c, a.root);
pose(a, -0.2, 0); pose(b, 0.2, 0); c = cam(); const tight = singleZoom(c, b.root, a.root);
console.log(JSON.stringify({ ok, u: after.u, top: after.top, big: after.r / before.r, z, meU: me.u, out: Math.abs(other.u) - other.r, tight, who: [reactor("neutral", "shock", false, 0), reactor("cry", "happy", false, 0), reactor("happy", "happy", true, 0)] }));
""")
    assert d["ok"] and abs(d["u"]) < 0.02 and abs(d["top"] - _num("CLOSE_TOP")) < 6 and d["big"] == pytest.approx(1.68, abs=0.03)
    assert d["z"] >= _num("SINGLE_MIN") and abs(d["meU"]) < 0.02 and d["out"] > 0.98   # del otro no asoma ni media cara
    assert d["tight"] == 0   # abrazados: el plano sigue siendo de los dos
    assert d["who"] == [1, 0, 0]   # al que reacciona; si están igual, al que no habla
