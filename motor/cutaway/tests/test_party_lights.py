"""Luces de fiesta (19-12-2026): `lights: party` en un beat 3D."""
from pathlib import Path

from cutaway.engine import validate

SRC = Path(__file__).resolve().parents[1] / "render" / "src"


def _ep(bg, **beat):
    return {"scenes": [{"id": 1, "visual": {"bg": bg, "beats": [{"at": 0, **beat}]}}]}


def test_rules():
    errs = []
    validate._lights_rules(_ep("toon_club", lights="party"), errs)
    assert errs == []
    validate._lights_rules(_ep("toon_club", lights="disco"), errs)
    validate._lights_rules(_ep("street", lights="party"), errs)
    validate._lights_rules(_ep("toon_club", lights="party", insert="beer"), errs)
    assert len(errs) == 3


def test_wired_into_render():
    ts = (SRC / "Toon3D.tsx").read_text(encoding="utf-8")
    assert 'party.update(b.s, (lights === "party" || stS?.step.lights === "party") && !insert' in ts and "${lights}" in ts
    assert "lights={(cur.b as { lights?: string }).lights}" in (SRC / "InfoScene.tsx").read_text(encoding="utf-8")
    p = (SRC / "Party.ts").read_text(encoding="utf-8")
    assert "AdditiveBlending" in p and "detrás del protagonista" in p   # los focos no tapan la cara
