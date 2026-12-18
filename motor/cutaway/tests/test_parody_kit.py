"""Equipación de parodia (backlog S4, 18-12-2026)."""
from pathlib import Path

from cutaway.engine import validate


def _ep(o, who="earl"):
    return {"scenes": [{"id": "s1", "visual": {"beats": [{"graphic": {"type": "mascot", "who": who, "outfit": o}}]}}]}


def _errs(ep):
    e = []
    validate._outfit_rules(ep, e)
    return e


def test_outfit_rules():
    assert _errs(_ep({"kind": "jersey", "c1": "#2e8b3a", "c2": "#ffffff", "num": "33"})) == []
    assert _errs(_ep({"kind": "jersey", "c1": "green", "num": "33"}))
    assert _errs(_ep({"kind": "jersey", "num": "333"}))
    assert _errs(_ep({"kind": "jersey", "logo": "celtics"}))   # nada de escudos ni nombres
    assert _errs(_ep({"kind": "jersey"}, who="mom"))


def test_render_wiring():
    src = Path(__file__).resolve().parents[1] / "render/src"
    toon = (src / "Toon3D.tsx").read_text()
    assert toon.count("kit(p.outfit);") == 2 and "function teamKit(" in toon
    assert "outfit: g.outfit as Outfit" in (src / "InfoScene.tsx").read_text()
