"""Coste del render por partes (B6, 21-12-2026): la herramienta mide sin tocar el código del render y avisa si pierde un ancla."""
from pathlib import Path

import pytest

from cutaway.engine import pass_cost
from cutaway.engine.run import RENDER


def test_the_timers_still_fit_the_render_code():
    code = (RENDER / "src" / "Toon3D.tsx").read_text(encoding="utf-8")
    out = pass_cost.instrument(code)
    for name in ("color", "color_y_sombras", "resplandor", "normales", "pase_final"):
        assert f'__m("{name}")' in out
    assert "PERF" not in code and "__m(" not in code, "los cronómetros nunca se quedan en el código del render"


def test_a_missing_anchor_is_named():
    with pytest.raises(ValueError, match="ancla"):
        pass_cost.instrument("const nada = 1;\n")


def test_summary_separates_shadows_and_capture():
    ev = [{"now": 0, "color": 170, "color_y_sombras": 215, "resplandor": 12, "normales": 40, "pase_final": 200, "triangulos": 500000},
          {"rep": 1, "now": 210}, {"rep": 1, "now": 410},
          {"now": 1080, "color": 170, "color_y_sombras": 215, "resplandor": 12, "normales": 40, "pase_final": 200, "triangulos": 500000},
          {"rep": 1, "now": 1290}]
    s = pass_cost.summary(ev)
    assert (s["color"], s["sombras"], s["captura"], s["dibujados"], s["repetidos"]) == (170, 45, 200, 2, 3)
    assert s["total_dibujado"] == 170 + 45 + 12 + 40 + 200 + 200


def test_parse_reads_browser_log_lines():
    log = 'x\n[console.log] PERF {"now": 5, "color": 1.5}\nRendered 1/2\nPERF {"rep": 1, "now": 9} resto\n'
    assert pass_cost.parse(log) == [{"now": 5, "color": 1.5}, {"rep": 1, "now": 9}]
