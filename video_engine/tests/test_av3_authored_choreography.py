"""Story-specific AV3 regression: researched actors must survive generic visual heuristics.

No voice, browser or MP4; directly calls the real animation director.
"""
import json
from pathlib import Path
from video_engine.animation_director import direct
from video_engine.production_contract import verify_delivered_actions


ROOT = Path(__file__).resolve().parents[2]


def _load(name):
    return json.loads((ROOT / "storyboards" / name).read_text(encoding="utf-8"))


def test_all_four_bodom_walks_reach_render_actions_without_fictional_rafts():
    sb = _load("2026-11-23-lake-bodom-1960-01-en.json")
    durations = {s["scene_id"]: s["duration_s"] for s in sb["scenes"]}
    sb, report = direct(sb, durations, {}, "dread", av3_on=True)
    assert not report.get("av3_errors"), report.get("av3_errors")
    scenes = {s["scene_id"]: s for s in sb["scenes"]}
    for sid in ("s02", "s03", "s05", "s06"):
        actions = scenes[sid]["animation"]["actions"]
        walks = [a for a in actions if a.get("type") == "actor_walk"]
        assert len(walks) == 1, (sid, actions)
        assert walks[0]["cast_id"] in {f["cast_id"] for f in scenes[sid]["staging"]["figures"]}
        assert walks[0]["scroll"] is True
        assert not any(a.get("type") in ("raft_launch", "figures_cross", "figure_walk")
                       for a in actions), (sid, actions)
    delivered = verify_delivered_actions(sb)
    # The choreography exists, but the rejected film's four walks are too slow.
    assert not delivered["ready_for_render"]
    assert {x["code"] for x in delivered["blocking"]} == {"ASSET_SLOW_WALK"}
    assert {x["scene_id"] for x in delivered["blocking"]} == {"s02", "s03", "s05", "s06"}


def test_no_launch_without_a_built_raft_and_a_narrated_launch():
    sb = _load("2026-11-23-lake-bodom-1960-01-en.json")
    durations = {s["scene_id"]: s["duration_s"] for s in sb["scenes"]}
    sb, _ = direct(sb, durations, {}, "dread", av3_on=True)
    for sc in sb["scenes"]:
        assert "raft_launch" not in {a.get("type")
                                      for a in (sc.get("animation") or {}).get("actions", [])}


def test_explicit_alcatraz_raft_launch_is_still_supported():
    sb = _load("2026-11-19-alcatraz-escape-1962-03-en.json")
    for sc in sb["scenes"]:
        sc["_text"] = " ".join(g["text"] for g in sb["narration"]["segments"]
                                if g["scene_id"] == sc["scene_id"])
    durations = {s["scene_id"]: 4.0 for s in sb["scenes"]}
    words = {s["scene_id"]: [[0.3*i, w] for i,w in enumerate(s["_text"].split())]
             for s in sb["scenes"]}
    sb,_ = direct(sb, durations, words, "mystery", av3_on=True)
    shot = next(s for s in sb["scenes"] if s["scene_id"] == "s09")
    actions = shot["animation"]["actions"]
    assert any(a.get("type") == "raft_launch" for a in actions), actions


def test_rebuilt_bodom_stationary_actor_direction_prevents_slow_walk():
    sb = _load("2026-11-23-lake-bodom-1960-02-editorial-rebuild-en.json")
    durations = {sc["scene_id"]: sc["duration_s"] for sc in sb["scenes"]}
    sb, report = direct(sb, durations, {}, "dread", av3_on=True)
    assert not report.get("av3_errors"), report.get("av3_errors")
    scenes = {sc["scene_id"]: sc for sc in sb["scenes"]}
    for sid in ("s03", "s06"):
        actual = {x.get("type") for x in scenes[sid]["animation"].get("actions", [])}
        assert "actor_idle" in actual, (sid, actual)
        assert "actor_walk" not in actual and "actor_run" not in actual, (sid, actual)
    verified = verify_delivered_actions(sb)
    assert verified["ready_for_render"], verified["blocking"]
