"""ORYNAX cross-scene visual story rhythm; pure no-credit tests."""
from copy import deepcopy

from video_engine.visual_progression import audit


def shot(idx, *, scene="lake", time="night", motion="dolly_in",
         actors=None, actions=None, claims=None, prop="tent"):
    sid = f"s{idx:02d}"
    return {
        "scene_id": sid, "order": idx, "duration_s": 4.5,
        "shot_type": "reconstruction_3d",
        "camera": {"shot": "wide", "movement": motion},
        "staging": {"setting": "generated", "recipe_id": scene,
                    "figures": [{"cast_id": x, "start": [-.2, .1]} for x in actors or []],
                    "spec": {"kind": "exterior" if scene == "lake" else "interior",
                             "time": time, "weather": "clear",
                             "backdrop": "water" if scene == "lake" else "none",
                             "items": [{"type": prop, "layer": "mid", "x": .5, "scale": 1}]}},
        "visual_requirements": {"actions": actions or [], "props": [prop]},
        "evidence_basis": {"claim_ids": claims or [f"c{idx}"]},
    }


def episode(scenes, strict=True):
    return {"provenance": {"asset_preflight_required": strict}, "scenes": scenes,
            "narration": {"segments": [
                {"scene_id": s["scene_id"],
                 "text": f"Documented event {i}.",
                 "claim_ids": s["evidence_basis"]["claim_ids"]}
                for i, s in enumerate(scenes, 1)]}}


def issues(report):
    return {x["code"] for x in report["blocking"] + report["review"]}


def test_three_indistinguishable_film_frames_block_a_new_case():
    sb = episode([shot(i) for i in range(1, 4)])
    result = audit(sb)
    assert result["passed"] is False
    assert "VSEQ_TRIPLICATE" in issues(result)
    assert result["longest_identical_run"] == 3
    assert result["new_claim_count"] == 3
    assert result["publication_authorized"] is False


def test_scene_novelty_is_visual_not_just_different_narration():
    sb = episode([shot(i, claims=[f"unique_{i}"]) for i in range(1, 4)])
    report = audit(sb)
    assert "VSEQ_TRIPLICATE" in issues(report)


def test_forest_to_lake_with_actions_and_daylight_is_not_a_visual_repeat():
    sb = episode([
        shot(1, scene="forest", time="day", motion="pan_left", prop="pine"),
        shot(2, scene="lake", time="dusk", motion="dolly_in", prop="tent",
             actors=["camper"], actions=["actor_walk"]),
        shot(3, scene="lake", time="night", motion="pull", prop="rock"),
        shot(4, scene="archive", time="day", motion="drift", prop="papers"),
    ])
    original = deepcopy(sb)
    report = audit(sb)
    assert sb == original
    assert report["passed"] is True
    assert report["longest_identical_run"] == 1
    assert report["features"]["camera_mix"] == "varied"
    assert report["features"]["location_mix"] == "four_plus"
    assert report["features"]["exterior_mix"] == "mixed"


def test_legacy_cases_are_review_only_never_broken_by_visual_gate():
    sb = episode([shot(i) for i in range(1, 4)], strict=False)
    report = audit(sb)
    assert report["passed"] is True
    assert any(x["code"] == "VSEQ_TRIPLICATE" for x in report["review"])
    assert report["blocking"] == []


def test_missing_story_progression_generates_editorial_note_not_fake_new_fact():
    sb = episode([shot(i, claims=["c1"], motion="pan_left" if i % 2 else "pan_right")
                  for i in range(1, 6)])
    report = audit(sb)
    assert "VSEQ_STALL" in issues(report)
    assert report["new_claim_count"] == 1
    assert report["passed"]


def test_nonmoving_empty_opening_flagged_without_forced_camera_change():
    sb = episode([shot(1, motion="hold")])
    sb["scenes"][0]["staging"]["spec"]["items"] = []
    original = deepcopy(sb)
    report = audit(sb)
    assert "VSEQ_HOOK_IMAGE" in issues(report)
    assert sb == original


def test_storyboard_report_never_predicts_views_or_likes():
    report = audit(episode([shot(1, scene="forest", motion="hold")]))
    assert report["validation_level"] == "storyboard_only"
    assert "engagement" in report["score_explanation"]
    assert not report["publication_authorized"]
    assert report["features"]["actor_action_mix"] == "low_action"


def test_lake_bodom_episode_does_not_trigger_duplicate_film_block():
    import json
    from pathlib import Path
    target = (Path(__file__).resolve().parents[2] /
              "storyboards/2026-11-23-lake-bodom-1960-01-en.json")
    sb = json.loads(target.read_text(encoding="utf-8"))
    report = audit(sb)
    assert report["scene_count"] == 9
    assert report["passed"], report["blocking"]
    assert report["new_claim_count"] >= 8
