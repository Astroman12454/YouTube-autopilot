import importlib.util
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location("gancho_fijo", ROOT / "tools" / "gancho_fijo.py")
gf = importlib.util.module_from_spec(spec); spec.loader.exec_module(gf)


def test_gancho_fijo_idempotente_y_desde_cero():
    ass = (ROOT / "produccion" / "hold-to-open" / "subtitulos.ass").read_text()
    once = gf.add_hook(ass, "Both lifts open", "by themselves", "0:00:47.50")
    twice = gf.add_hook(once, "Both lifts open", "by themselves", "0:00:47.50")
    assert once == twice
    assert once.count("Style: Gancho") == 1
    assert "Dialogue: 2,0:00:00.00,0:00:47.50,Gancho,,0,0,0,,BOTH LIFTS OPEN" in once
    assert ass.count("Dialogue:") + 1 == once.count("Dialogue:")


def test_gancho_fijo_rechaza_largo_y_pregunta():
    ass = (ROOT / "produccion" / "hold-to-open" / "subtitulos.ass").read_text()
    with pytest.raises(ValueError):
        gf.add_hook(ass, "A HEADLINE THAT IS FAR TOO LONG", None, "0:00:40.00")
    with pytest.raises(ValueError):
        gf.add_hook(ass, "WHO OPENED IT?", None, "0:00:40.00")
