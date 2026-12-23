"""Nochevieja en Times Square (idea de Luis, 22-12-2026): armadura casera original, vuelo con sopladores de hojas y bola que baja."""
import json
from pathlib import Path

from cutaway.engine import sfx2
from cutaway.engine import validate as v

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / "cutaway/render/src"


def _ep(graphic: dict, bg: str = "toon_timesquare", **beat) -> dict:
    return {"scenes": [{"id": "s1", "narration": "You fly.", "visual": {"kind": "info", "bg": bg, "beats": [{"graphic": [graphic], "bg": bg, **beat}]}}]}


def _errs(ep: dict) -> list[str]:
    errs: list[str] = []
    v._outfit_rules(ep, errs)
    v._look_rules(ep, errs)
    return errs


def test_fly_lists_match_render():
    fl = (SRC / "Flight.ts").read_text()
    assert 'export const FLY = ["up", "hover", "launch", "land", "sputter", "crash"]' in fl
    assert v.FLY == ("up", "hover", "launch", "land", "sputter", "crash")
    assert "armor" in v.HATS and '"santa", "armor", "crown"] as const' in (SRC / "Cartoon.ts").read_text()


def test_armor_is_original_not_a_known_superhero():
    t = (SRC / "Toon3D.tsx").read_text()
    i = t.index("function armorKit("); body = t[i:t.index("function buildEarl3D", i)]
    assert "HOME" in body and "nozzle" in body
    for bad in ("0xd6262e", "0xc8282e", "0xffd23a", "0xf2c84a", "Circle", "glow"):   # ni rojo y dorado ni círculo que brilla en el pecho
        assert bad not in body, bad


def test_fly_needs_armor_and_3d():
    ok = {"type": "mascot", "who": "earl", "outfit": {"kind": "armor"}, "fly": "hover"}
    assert not _errs(_ep(ok))
    assert _errs(_ep({**ok, "outfit": None}))
    assert _errs(_ep({**ok, "fly": "warp"}))
    assert _errs(_ep({"type": "mascot", "who": "earl", "outfit": {"kind": "armor", "c1": "#ff0000"}}))


def test_ball_drop_only_on_the_roof():
    g = {"type": "mascot", "who": "earl"}
    assert not _errs(_ep(g, "toon_nyeroof", ball="drop"))
    assert _errs(_ep(g, "toon_timesquare", ball="drop"))
    kit = {p["name"] for p in json.loads((SRC / "kit_places.json").read_text())["places"]}
    assert "nyeroof" in kit and '"toon_nyeroof"' in (ROOT / "cutaway/spec.json").read_text()
    assert "nyeBall" in (SRC / "KitSets.ts").read_text() and 'ball === "drop"' in (SRC / "Toon3D.tsx").read_text()


def test_leaf_blower_sound():
    x = sfx2.leaf_blower(0.8, 1)
    assert len(x) > 1000 and abs(x).max() <= 1.0001


def test_moon_and_fries():
    """Prueba de Rocco «la NASA y la Luna» (23-12-2026): sitio toon_moon con módulo lunar, cráteres planos y la Tierra; patatas fritas en la mano."""
    kit = {p["name"] for p in json.loads((SRC / "kit_places.json").read_text())["places"]}
    assert "moon" in kit and '"toon_moon"' in (ROOT / "cutaway/spec.json").read_text()
    ks = (SRC / "KitSets.ts").read_text()
    assert "lunar_lander(A" in ks and "crater(A" in ks and "earth_sky(A" in ks
    assert '"duct_tape", "fries"' in (SRC / "Toon3D.tsx").read_text()


def test_firefighters_and_turkey():
    """Bomberos que apagan el pavo y se quedan a cenar (E5, 23-12-2026) y pavo asado de mano."""
    import json
    from pathlib import Path
    src = Path(__file__).resolve().parents[1] / "render" / "src"
    st = json.loads((src / "stages.json").read_text())["stages"]["firefighters"]
    assert [s["n"] for s in st["steps"]] == ["arrive", "spray", "dinner"]
    assert "firefighter" in (src / "Stage3D.ts").read_text()
    assert '"fries", "turkey"' in (src / "Toon3D.tsx").read_text()
