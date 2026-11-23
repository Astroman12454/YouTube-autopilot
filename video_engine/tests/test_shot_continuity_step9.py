"""ORYNAX step 9: no-render regression for continuity between adjacent cuts."""
from copy import deepcopy

import pytest

from video_engine import animation_director as ad
from video_engine.shot_continuity import audit_episode


def actor(cid, *, typ="actor_walk", look=None, seed=2, x=.2, x2=.6, **kw):
    return {"type": typ, "at": .2, "dur": 1.2, "cast_id": cid, "look": look or
            {"top": "#123456", "legs": "#555555"}, "seed": seed, "x": x, "x2": x2, **kw}


def scene(sid, actions=None, *, continuity_id="room-one", setting="generated",
          light="lamp", locked=False):
    items = [
        {"type": "desk", "layer": "mid", "x": .25},
        {"type": "cabinet", "layer": "back", "x": .78},
    ]
    spec = {"kind": "interior", "time": "night", "weather": "clear",
            "wall": {"style": "paneled"}, "floor": {"style": "wood"},
            "backdrop": "none", "items": items,
            "light": {"type": light, "x": .3}}
    st = {"setting": setting, "spec": spec}
    if continuity_id is not None:
        st["continuity_id"] = continuity_id
    if locked:
        st["spec_locked"] = True
    return {"scene_id": sid, "shot_type": "reconstruction_3d",
            "staging": st, "animation": {"version": 1, "actions": actions or [],
                                       "camera": [], "ambient": [], "sfx": [],
                                       "pattern": "hold"}}


def test_identical_cast_keeps_appearance_and_seed_in_linked_unlocked_generated_scenes():
    s1 = scene("s1", [actor("alice", look={"top": "#222222"}, seed=7)])
    s2 = scene("s2", [actor("alice", look={"top": "#999999"}, seed=11)])
    sb = {"cast": [{"cast_id": "alice"}], "scenes": [s1, s2]}
    report = audit_episode(sb)
    assert s2["animation"]["actions"][0]["look"] == {"top": "#222222"}
    assert s2["animation"]["actions"][0]["seed"] == 7
    assert {r["code"] for r in report["repairs"]} == {
        "restored_actor_look", "restored_actor_seed"
    }
    assert report["scenes_checked"] == 2
    assert report["high_risk"] == 0


def test_authored_and_locked_shots_are_not_rewritten():
    one = scene("one", [actor("alice", look={"top": "#111111"}, seed=7)])
    two = scene("two", [actor("alice", look={"top": "#222222"}, seed=9)], locked=True)
    before = deepcopy(two)
    result = audit_episode({"cast": [{"cast_id": "alice"}], "scenes": [one, two]})
    assert two == before
    assert {"actor_appearance_jump", "actor_identity_seed_jump"} <= {
        w["code"] for w in result["issues"]
    }


def test_explicit_costume_change_prevents_rewriting_real_clothing_change():
    one = scene("one", [actor("alice", look={"top": "#111111"})])
    two = scene("two", [actor("alice", look={"top": "#222222"})])
    result = audit_episode({
        "cast": [{"cast_id": "alice"}],
        "narration": {"segments": [{"scene_id": "two",
                                    "text": "She changed clothes and entered the hall."}]},
        "scenes": [one, two]
    })
    assert two["animation"]["actions"][0]["look"] == {"top": "#222222"}
    assert not any(r["code"] == "restored_actor_look" for r in result["repairs"])


def test_unrelated_locations_never_inherit_costume_or_geometry():
    one = scene("one", [actor("alice", look={"top": "#111111"})], continuity_id="roomA")
    two = scene("two", [actor("alice", look={"top": "#222222"})], continuity_id="roomB")
    before = deepcopy(two)
    result = audit_episode({"cast": [{"cast_id": "alice"}], "scenes": [one, two]})
    assert two == before and not result["issues"] and not result["repairs"]


def test_repeated_generic_generated_setting_is_not_proof_of_shared_room():
    one = scene("one", [actor("alice")], continuity_id=None)
    two = scene("two", [actor("alice", look={"top": "#999999"})], continuity_id=None)
    two["staging"]["spec"]["wall"]["style"] = "concrete"
    result = audit_episode({"cast": [{"cast_id": "alice"}], "scenes": [one, two]})
    assert result["repairs"] == []
    assert {w["code"] for w in result["issues"]} == {"possible_wardrobe_jump"}
    assert result["issues"][0]["severity"] == "low"


def test_contradictory_furniture_and_lights_are_reported_not_fabricated():
    first = scene("a", [])
    second = scene("b", [], light="window")
    second["staging"]["spec"]["items"][0]["x"] = .65
    second["staging"]["spec"]["floor"]["style"] = "tile"
    before = deepcopy(second)
    report = audit_episode({"cast": [], "scenes": [first, second]})
    assert second == before
    assert {"fixed_geometry_changed", "material_discontinuity", "light_source_jump"} <= {
        x["code"] for x in report["issues"]}


def test_light_switch_explicitly_justifies_change():
    first, second = scene("a", []), scene("b", [], light="window")
    report = audit_episode({
        "scenes": [first, second],
        "narration": {"segments": [{"scene_id": "b",
                                    "text": "He turned off the lamp."}]}
    })
    assert not [w for w in report["issues"] if w["code"] == "light_source_jump"]


def test_actor_position_jump_is_flagged_without_moving_them():
    one = scene("s1", [actor("alice", x=.3, x2=.85)])
    two = scene("s2", [actor("alice", x=.2, x2=.4)])
    before = deepcopy(two)
    report = audit_episode({"cast": [{"cast_id": "alice"}], "scenes": [one, two]})
    assert two == before
    assert any(w["code"] == "possible_actor_teleport" for w in report["issues"])


def test_non_cast_generated_bystanders_are_not_treated_as_the_same_character():
    one = scene("s1", [actor("_investigator", look={"top": "#111111"})])
    two = scene("s2", [actor("_investigator", look={"top": "#222222"})])
    result = audit_episode({"cast": [], "scenes": [one, two]})
    assert result["repairs"] == []


def test_custody_ages_by_owner_not_by_who_else_is_on_screen():
    p = {"alice": {"kind": "painting"}, "bob": {"kind": "bag"}}
    assert ad._age_possessions(p, {"bob"}) == []
    assert p["alice"]["unseen"] == 1 and p["bob"]["unseen"] == 0
    assert ad._age_possessions(p, {"bob"}) == []
    assert ad._age_possessions(p, {"bob"}) == ["alice"]
    assert "alice" not in p and p["bob"]["unseen"] == 0


def test_actor_presence_in_staging_counts_as_seen_but_narration_does_not():
    s = scene("s1", [])
    s["staging"]["figures"] = [{"cast_id": "alice", "start": [0, .2]}]
    assert ad._visible_cast_ids(s, {}) == {"alice"}
    assert ad._visible_cast_ids(scene("s2", []), {}) == set()


def _run_direct(monkeypatch, case_scenes):
    """Exercise production continuity code without a renderer, API or assets."""
    from video_engine import av3, evidence_scenes
    monkeypatch.setattr(evidence_scenes, "direct_evidence", lambda *a, **kw: {})
    monkeypatch.setattr(ad, "plan_scene", lambda *args, **kw: {
        "version": 1, "actions": [], "ambient": [], "sfx": [],
        "camera": [], "bed": None, "place": "interior", "pattern": "hold"})
    monkeypatch.setattr(av3, "enhance", lambda sc, anim, *args, **kw:
                        {**anim, "av3": True,
                         "actions": deepcopy(sc.get("_planned_actions", []))})
    sb = {"cast": [{"cast_id": "alice"}, {"cast_id": "bob"}],
          "narration": {"segments": [
              {"scene_id": sc["scene_id"], "text": sc.get("_narration", "")}
              for sc in case_scenes]},
          "scenes": case_scenes}
    return ad.direct(sb, {s["scene_id"]: 4.0 for s in case_scenes},
                     {}, "mystery", av3_on=True)


def _planned(sid, action, text=""):
    return {"scene_id": sid, "shot_type": "reconstruction_3d",
            "staging": {"setting": "interior_night"},
            "_planned_actions": [action], "_narration": text}


def test_custody_does_not_resurface_after_three_other_actor_shots(monkeypatch):
    taken = actor("alice", typ="actor_take", kind="painting")
    others = [actor("bob", typ="actor_idle") for _ in range(3)]
    walk = actor("alice", typ="actor_walk")
    sc = [_planned("take", taken, "She took the painting."),
          *[_planned(f"other{i}", a, "The guard looked around.") for i, a in enumerate(others)],
          _planned("return", walk, "She carried the painting down the hall.")]
    out, report = _run_direct(monkeypatch, sc)
    action = out["scenes"][-1]["animation"]["actions"][0]
    assert not action.get("carry")
    assert report["custody_expired"] == [{"scene_id": "other2", "cast_id": "alice"}]


def test_custody_survives_up_to_two_other_actor_shots_when_confirmed(monkeypatch):
    sc = [_planned("take", actor("alice", typ="actor_take", kind="painting"),
                   "She took the painting."),
          _planned("other0", actor("bob", typ="actor_idle"), "The guard looked around."),
          _planned("other1", actor("bob", typ="actor_idle"), "Outside, the guard waited."),
          _planned("return", actor("alice"), "She carried the painting down the hall.")]
    out, report = _run_direct(monkeypatch, sc)
    action = out["scenes"][-1]["animation"]["actions"][0]
    assert action.get("carry") and action["kind"] == "painting"
    assert report["custody_expired"] == []


def test_locked_author_animation_keeps_shot_and_clears_uncertain_custody(monkeypatch):
    sc = [_planned("take", actor("alice", typ="actor_take", kind="painting"),
                   "She took the painting."),
          {"scene_id": "locked", "shot_type": "reconstruction_3d",
           "animation": {"version": 1, "actions": [actor("bob", typ="actor_idle")],
                         "camera": [], "ambient": [], "sfx": []}},
          _planned("return", actor("alice"), "She carried the painting.")]
    out, _ = _run_direct(monkeypatch, sc)
    assert not out["scenes"][-1]["animation"]["actions"][0].get("carry")



def test_high_risk_conflicts_block_publication_but_warning_level_does_not():
    from video_engine.shot_continuity import blocking_findings
    report = {"issues": [
        {"scene_id": "second", "code": "set_identity_conflict",
         "severity": "high", "detail": "Different sets"},
        {"scene_id": "third", "code": "light_source_jump",
         "severity": "medium", "detail": "Review lighting"},
    ]}
    blocks = blocking_findings(report)
    assert len(blocks) == 1
    assert blocks[0]["code"] == "C09"
    assert blocks[0]["scene_id"] == "second"
    assert blocks[0]["severity"] == "blocking"
    assert blocking_findings({"issues": []}) == []
    assert blocking_findings(None) == []


def test_continuity_gate_is_integrated_into_final_publication_gate():
    from pathlib import Path
    src = (Path(__file__).resolve().parents[1] / "generator.py").read_text(encoding="utf-8")
    assert 'continuity_block = blocking_findings(areport.get("continuity"))' in src
    assert "gate_block.extend(blocking_for_gate(integrated))" in src
    assert 'continuity_block = blocking_findings(areport.get("continuity"))' in src
    assert '"passed": bool(fqa["passed"] and not gate_block)' in src
    assert 'and manifest["visual_gate"]["passed"]' in src



def test_invisible_legacy_figures_do_not_refresh_prop_custody():
    s = scene("s1", [])
    s["staging"]["figures"] = [{"cast_id": "alice", "start": [0, .2]}]
    modern = {"replace_figures": True, "actions": [actor("bob", typ="actor_idle")]}
    assert ad._visible_cast_ids(s, modern) == {"bob"}
    # If the old silhouettes still render, only then does their presence count.
    assert ad._visible_cast_ids(s, {"actions": modern["actions"]}) == {"alice", "bob"}



def test_same_specific_storyboard_location_flags_possible_reset_without_forcing_new_facts():
    first = scene("one", [], continuity_id=None)
    second = scene("two", [], continuity_id=None)
    for sc in (first, second):
        sc["environment"] = {"location": "Hinterkaifeck farmhouse interior"}
    second["staging"]["spec"]["wall"]["style"] = "concrete"
    frozen = deepcopy(second)
    report = audit_episode({"cast": [], "scenes": [first, second]})
    assert second == frozen
    assert [w["code"] for w in report["issues"]] == ["possible_set_reset"]
    assert report["issues"][0]["severity"] == "low"


def test_generic_room_labels_never_imply_same_room_across_shots():
    first = scene("one", [], continuity_id=None)
    second = scene("two", [], continuity_id=None)
    first["environment"] = {"location": "interior night"}
    second["environment"] = {"location": "interior night"}
    second["staging"]["spec"]["wall"]["style"] = "concrete"
    result = audit_episode({"cast": [], "scenes": [first, second]})
    assert result["issues"] == []


def test_second_gesture_in_same_shot_does_not_replace_first_identity_anchor():
    first = scene("one", [actor("alice", look={"top": "#111111"})])
    second = scene("two", [actor("alice", look={"top": "#222222"}),
                            actor("alice", typ="actor_look", look={"top": "#333333"})])
    report = audit_episode({"cast": [{"cast_id": "alice"}], "scenes": [first, second]})
    assert second["animation"]["actions"][0]["look"] == {"top": "#111111"}
    # Scene-local second gesture remains untouched; no accidental inheritance
    # from the last gesture for the next cut.
    assert second["animation"]["actions"][1]["look"] == {"top": "#333333"}
    assert len([r for r in report["repairs"] if r["code"] == "restored_actor_look"]) == 1


def test_scroll_walk_teleport_between_linked_cuts_is_detected():
    # Scroll position is the actual root motion in ActorActions.tsx; it must
    # not evade a continuity check just because scroll=True.
    first = scene("one", [actor("alice", x=.2, x2=.83, scroll=True)])
    second = scene("two", [actor("alice", x=.18, x2=.5, scroll=True)])
    report = audit_episode({"cast": [{"cast_id": "alice"}],
                            "scenes": [first, second]})
    matches=[w for w in report["issues"]
             if w["code"]=="possible_actor_teleport"]
    assert matches and matches[0]["severity"]=="medium"


def test_linked_screen_direction_flip_requests_review_not_fake_edit():
    first = scene("one", [actor("alice", x=.2, x2=.5, scroll=True)])
    second = scene("two", [actor("alice", x=.5, x2=.2, scroll=True)])
    before=deepcopy(second)
    report=audit_episode({"cast":[{"cast_id":"alice"}],
                          "scenes":[first,second]})
    assert second==before
    assert any(w["code"]=="possible_screen_direction_flip" for w in report["issues"])
    assert report["high_risk"]==0


def test_explicit_reversal_explains_screen_direction_change():
    first=scene("one",[actor("alice",x=.2,x2=.5,scroll=True)])
    second=scene("two",[actor("alice",x=.5,x2=.2,scroll=True)])
    report=audit_episode({
        "cast":[{"cast_id":"alice"}], "scenes":[first,second],
        "narration":{"segments":[{"scene_id":"two",
                                  "text":"She turned around and returned."}]}})
    assert not any(w["code"]=="possible_screen_direction_flip"
                   for w in report["issues"])
