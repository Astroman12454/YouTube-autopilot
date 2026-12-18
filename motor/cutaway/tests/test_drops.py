"""Caídas con física (18-12-2026, punto 4): campo `drop` del beat."""
from pathlib import Path

from cutaway.engine import validate

SRC = Path(__file__).resolve().parents[1] / "render/src"


def _errs(d, bg="toon_tinyflat", insert=None):
    b = {"drop": d, "bg": bg, **({"insert": insert} if insert else {})}
    e = []
    validate._drop_rules({"scenes": [{"id": "s1", "visual": {"beats": [b]}}]}, e)
    return e


def test_drop_rules():
    assert _errs("presents") == []
    assert _errs("piano")
    assert _errs("cans", bg="kitchen")
    assert _errs("cans", insert="tv")


def test_drops_match_render():
    toon = (SRC / "Toon3D.tsx").read_text()
    names = toon.split("export const DROPS = [")[1].split("]")[0]
    assert {n.strip().strip('"') for n in names.split(",")} == validate.DROPS
    assert "physicsDrop(objs, { seconds: 3" in toon and "nunca delante ni encima de él" in toon
