"""Guardián de escena: suelo, zona transitable, objetos sólidos, sin solapes, máx. 2 personas, en toda la animación."""
import json
from pathlib import Path

from video_engine import stage_guard as g
from video_engine.tests.test_actor2d import _plan


def _anim(*acts):
    return {"version": 1, "actions": [dict(a) for a in acts], "camera": []}


def test_feet_never_above_floor_and_walks_keep_height():
    out, notes = g.constrain(_anim({"type": "actor_walk", "at": 0, "x": 0.2, "x2": 0.7, "y": 0.25, "y2": 0.1},
                                   {"type": "figure_walk", "at": 0, "x": 0.85, "x2": 0.8, "y": 0.4}), "interior_night")
    for a in out["actions"]:
        assert g.GROUND - 0.005 <= a["y"] <= g.GROUND + g.DEPTH and "y2" not in a
    assert notes


def test_inside_walkable_zone():
    out, _ = g.constrain(_anim({"type": "actor_walk", "at": 0, "x": -0.3, "x2": 1.4, "y": 0.72}), "interior_night")
    a = out["actions"][0]
    assert g.X_MIN <= a["x"] <= g.X_MAX and g.X_MIN <= a["x2"] <= g.X_MAX


def test_walk_stops_before_solid_object():
    spec = {"items": [{"type": "crate", "layer": "floor", "x": 0.6}]}
    out, notes = g.constrain(_anim({"type": "actor_walk", "at": 0, "x": 0.2, "x2": 0.85, "y": 0.72}), "interior_night", spec)
    a = out["actions"][0]
    assert a["x2"] + g._half(a) <= 0.6 - g.SOLID_HALF.get("crate", 0.08) + 1e-6 and any("atraviesa" in n for n in notes)


def _spans_ok(acts):
    people = [a for a in acts if a["type"] in g.PEOPLE]
    for i, a in enumerate(people):
        for b in people[i + 1:]:
            assert not g._actor_overlap(a, b), (a, b)
    return people


def test_two_people_same_spot_are_separated_and_not_face_to_face():
    out, _ = g.constrain(_anim({"type": "actor_idle", "at": 0, "x": 0.5, "y": 0.72, "face": 1},
                               {"type": "actor_idle", "at": 0, "x": 0.5, "y": 0.72, "face": -1}), "interior_night")
    a, b = _spans_ok(out["actions"])
    a_sees_b = (a["face"] == 1) == (b["x"] > a["x"])
    b_sees_a = (b["face"] == 1) == (a["x"] > b["x"])
    assert not (a_sees_b and b_sees_a)


def test_crossing_paths_and_crowds_are_reduced():
    out, _ = g.constrain(_anim({"type": "actor_walk", "at": 0, "x": 0.2, "x2": 0.8, "y": 0.72},
                               {"type": "actor_walk", "at": 0, "x": 0.8, "x2": 0.2, "y": 0.72},
                               {"type": "actor_idle", "at": 0, "x": 0.5, "y": 0.72}), "interior_night")
    assert len(_spans_ok(out["actions"])) == 1
    out, _ = g.constrain(_anim({"type": "figures_cross", "at": 0, "x": 0.3, "x2": 0.8, "count": 4, "gap": 0.05, "y": 0.73}), "interior_night")
    a = out["actions"][0]
    assert a["count"] == 2 and a["gap"] >= 2 * g._half(a) + g.GAP - 1e-9


def test_legacy_figures_clamped_and_separated():
    figs, _ = g.constrain_figures([{"id": "a", "x": 0, "z": -9}, {"id": "b", "x": 0, "z": 0}, {"id": "c", "x": 3, "z": 0}])
    assert len(figs) <= 2 and all(f["z"] >= 0 for f in figs)
    assert abs(figs[0]["x"] - figs[1]["x"]) >= 0.9


def test_all_storyboards_respect_rules_after_guard():
    for p in sorted(Path(__file__).resolve().parents[2].joinpath("storyboards").glob("2026-*.json")):
        sb = json.loads(p.read_text(encoding="utf-8"))
        _plan(sb)
        for sc in sb["scenes"]:
            st = sc.get("staging") or {}
            out, _ = g.constrain(sc.get("animation"), st.get("setting", ""), st.get("spec"), sc["scene_id"])
            if not out:
                continue
            floor = g.floor_of(st.get("setting", ""))
            people = _spans_ok(out["actions"])
            authored = {a.get("cast_id") for a in people if a.get("ensemble") and a.get("cast_id")}
            limit = 4 if 2 < len(authored) <= 4 else g.MAX_PEOPLE
            assert sum(int(a.get("count", 1)) if a["type"] == "figures_cross" else 1 for a in people) <= limit, (p.stem, sc["scene_id"])
            for a in people:
                assert floor - 0.026 <= a["y"] <= floor + g.DEPTH, (p.stem, sc["scene_id"], a)


def test_secondary_walk_shortens_instead_of_disappearing():
    out, notes = g.constrain(_anim(
        {"type": "actor_idle", "at": 0, "x": .25, "y": g.GROUND, "scale": 1},
        {"type": "actor_walk", "at": 0, "x": .82, "x2": .22, "y": g.GROUND, "scale": 1}),
        "interior_night")
    a, b = _spans_ok(out["actions"])
    assert b["x"] == .82 and .25 < b["x2"] < .82
    assert any("recolocado sin solape" in n for n in notes)


def test_secondary_relocation_avoids_furniture():
    spec = {"items": [{"type": "crate", "layer": "floor", "x": .26, "scale": .5}]}
    out, _ = g.constrain(_anim(
        {"type": "actor_idle", "at": 0, "x": .5, "y": g.GROUND, "scale": 1},
        {"type": "actor_idle", "at": 0, "x": .5, "y": g.GROUND, "scale": 1}),
        "interior_night", spec)
    a, b = _spans_ok(out["actions"])
    assert b["x"] > a["x"]
    assert g._free_actor_span(b, [a], g._solids(spec), [], g.GROUND)


def test_bound_secondary_not_moved_away_from_desk():
    out, _ = g.constrain(_anim(
        {"type": "actor_idle", "at": 0, "x": .5, "y": g.GROUND, "scale": 1},
        {"type": "actor_write", "at": 0, "x": .5, "ox": .73, "oy": .62,
         "y": g.GROUND, "scale": 1}), "interior_night")
    assert len(_spans_ok(out["actions"])) == 1


def test_blocked_walker_has_no_in_place_gait():
    source = (Path(__file__).resolve().parents[1] / "render3d/src/ActorActions.tsx").read_text()
    assert "finished || travel < 1 ? 0" in source
    assert "gaitEnvelope(t, a.at, motionEnd) * strideWeight" in source
