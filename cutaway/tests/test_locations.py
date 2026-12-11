"""Catálogo de escenarios del 3D (norma de Luis, 2-12-2026): ~50 por formato, el fondo cambia en los cambios de plano,
≥8 escenarios por vídeo y dos vídeos seguidos nunca repiten la variante de un escenario."""
import json
import re
from pathlib import Path
from unittest.mock import patch

from cutaway.engine import locations as L
from cutaway.engine import timeline

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / "cutaway" / "render" / "src"


def test_every_base_has_a_renderer_and_vice_versa():
    inv3d = (SRC / "Inv3D.tsx").read_text(encoding="utf-8")
    block = inv3d[inv3d.index("export const BASES"):inv3d.index("export const INV_BASES")]
    ts = set(re.findall(r"(\w+): build\w+", block))
    assert "...SPEC_BUILDERS" in block
    data = {sp["id"] for f in (SRC / "scenarios").glob("*.json") for sp in json.loads(f.read_text(encoding="utf-8"))}
    assert not ts & data, ts & data
    assert ts | data == set(L.BASES), (set(L.BASES) - (ts | data), (ts | data) - set(L.BASES))
    spec = json.loads((ROOT / "cutaway" / "spec.json").read_text(encoding="utf-8"))
    assert set(spec["inv_sets"]) == set(L.BASES)


def test_fifty_per_family_and_related_exist():
    c = L.counts()
    for fam in L.FAMILIES:
        assert c.get(fam, 0) >= 50, (fam, c)
        assert len([b for b in L.bases_for(fam) if len(L.BASES[b]["fams"]) < 4]) >= 9, fam   # bases propias, no solo variantes
    for b, d in L.BASES.items():
        for r in d["related"]:
            assert r in L.BASES, (b, r)
    ids = list(L.catalog())
    assert len(ids) == len(set(ids))


def test_consecutive_episodes_never_reuse_a_variant():
    fixtures = ROOT / "cutaway" / "tests" / "fixtures" / "reference"
    names = sorted(p.stem for p in fixtures.glob("20*.json"))
    with patch.object(L, "EPISODES", fixtures):
        for a, b in zip(names, names[1:]):
            va, vb = L.assign(a, list(L.BASES)), L.assign(b, list(L.BASES))
            for base in L.BASES:
                assert va[base]["id"] != vb[base]["id"], (a, b, base)


def _plan(path):
    from cutaway.engine.preview import load_and_validate, words, narration_text
    ep = load_and_validate(path); ep.setdefault("_id", path.stem)
    ws = words(narration_text(ep))
    return timeline.build(ep, timeline.proportional(ws, len(ws) / 3.0), 30)


def test_every_3d_episode_changes_background_enough():
    n = 0
    for p in sorted((ROOT / "cutaway" / "tests" / "fixtures" / "reference").glob("20*.json")):
        d = json.loads(p.read_text(encoding="utf-8"))
        if d.get("style") != "investigation":
            continue
        tl = _plan(p)
        assert L.check_props({"scenes": tl["scenes"]}) == [], p.name
        fam = L.world([s["visual"]["set"] for s in tl["scenes"] if s["visual"].get("kind") == "inv"])
        for s in tl["scenes"]:
            for sh in (s["visual"].get("shots") or []):
                b = sh["loc"]["base"]
                assert fam in L.BASES[b]["fams"] or b == s["visual"]["set"], (p.name, b, fam)   # nada de cabinas de avión en una mina
        n += 1
    assert n >= 2


def test_check_blocks_a_single_background_video():
    v = L.variant("desk", 0)
    scenes = [{"id": f"s{i}", "visual": {"kind": "inv", "shots": [{"at": 0, "k": 0, "loc": v}, {"at": 1, "k": 1, "loc": v}]}} for i in range(5)]
    errs = L.check_props({"scenes": scenes})
    assert any("escenarios distintos" in e for e in errs)


def test_renderer_switches_location_with_a_fade():
    inv3d = (SRC / "Inv3D.tsx").read_text(encoding="utf-8")
    assert "const FADE = 0.3" in inv3d and "sameLoc(shots[i - 1], shots[i])" in inv3d
    run = (ROOT / "cutaway" / "engine" / "run.py").read_text(encoding="utf-8")
    assert "check_locs(props)" in run


def test_scenarios_are_distinct_places_with_valid_pieces():
    """Norma de Luis (2-12-2026): 50 SITIOS distintos por formato, no colores cambiados."""
    props = (SRC / "InvProps.ts").read_text(encoding="utf-8")
    names = set(re.findall(r"^  (\w+): \(k, g, o\)", props, re.M))
    for f in (SRC / "scenarios").glob("*.json"):
        for sp in json.loads(f.read_text(encoding="utf-8")):
            assert sp["env"]["t"] in ("room", "outdoor", "sea", "void"), sp["id"]
            assert len(sp["cam"]) == 6 and len(sp["details"]) >= 2, sp["id"]
            assert sp.get("items") or sp.get("people"), sp["id"]
            for it in sp.get("items", []):
                assert it[0] in names, (sp["id"], it[0])
            for r in sp.get("related", []):
                assert r in L.BASES, (sp["id"], r)
    assert all(n >= 50 for n in L.counts().values()), L.counts()
