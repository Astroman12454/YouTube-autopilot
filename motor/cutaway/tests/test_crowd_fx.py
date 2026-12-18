"""Público y conciertos con más vida (18-12-2026): manos de espuma, vasos y palomitas (gear) y efectos de escenario (stage_fx)."""
import json
from pathlib import Path

SRC = Path(__file__).resolve().parents[1] / "render/src"


def test_sets_use_gear_and_stage_fx():
    places = {p["name"]: p for p in json.loads((SRC / "kit_places.json").read_text())["places"]}
    for n in ("arena", "stadium", "wrestling", "tailgate", "speedway"):
        assert any(len(p) > 4 and p[4].get("gear") for p in places[n]["props"] if p[0] in ("fans", "pro_stands")), n
    for n in ("concert", "festival"):
        assert any(p[0] == "stage_fx" for p in places[n]["props"]), n


def test_props_exist():
    kit = (SRC / "KitSets.ts").read_text()
    assert "stage_fx(A, k, x, z, ry, o)" in kit and "!!o.gear" in kit and "const kind = (i: number) => !gear" in kit
