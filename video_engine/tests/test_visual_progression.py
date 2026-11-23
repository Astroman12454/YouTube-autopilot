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


def test_lake_bodom_episode_is_rejected_before_another_paid_render():
    import json
    from pathlib import Path
    target = (Path(__file__).resolve().parents[2] /
              "storyboards/2026-11-23-lake-bodom-1960-01-en.json")
    sb = json.loads(target.read_text(encoding="utf-8"))
    report = audit(sb)
    assert report["scene_count"] == 9
    assert not report["passed"]
    assert {"VSEQ_INFO_DENSITY", "VSEQ_NO_EVIDENCE",
            "VSEQ_NO_ORIENTATION", "VSEQ_RECON_RUN"} <= issues(report)
    assert report["new_claim_count"] >= 8
    assert report["information_coverage"]["explanatory_shots"] == 0


def investigative_episode():
    # Five grounded reconstructions interleaved with four *actual* explanatory
    # modules, without synthesizing extra claims or inventing case evidence.
    scenes = [shot(i, scene=f"set_{i}", motion="pan_left" if i % 2 else "pull")
              for i in range(1, 10)]
    scene_data = {
        2: ("document", {"lines": ["A source-backed case detail"]}),
        4: ("map", {"points": [{"label": "Recorded location", "x": .5, "y": .5}]}),
        6: ("evidence_board", {"items": [{"type": "note", "text": "Verified case fact"}]}),
        8: ("timeline", {"events": [{"date": "1960", "text": "Documented sequence"}]}),
    }
    for idx, (kind, board) in scene_data.items():
        scenes[idx - 1]["shot_type"] = kind
        scenes[idx - 1]["board"] = board
    sb = episode(scenes)
    sb["content_profile"] = "true_crime"
    sb["timing"] = "audio_led"
    return sb


def test_investigative_storyboard_with_four_supported_explainers_passes():
    sb = investigative_episode()
    unchanged = deepcopy(sb)
    result = audit(sb)
    assert sb == unchanged
    assert result["passed"], result["blocking"]
    assert result["information_coverage"]["explanatory_shots"] == 4
    assert result["information_coverage"]["explanatory_share"] >= .4


def test_empty_document_does_not_count_as_real_information():
    sb = investigative_episode()
    sb["scenes"][1]["board"] = {"title": "EVIDENCE"}
    result = audit(sb)
    assert not result["passed"]
    assert "VSEQ_INFO_DENSITY" in issues(result)


def test_long_reconstruction_streak_still_blocks_with_sufficient_evidence_elsewhere():
    sb = investigative_episode()
    # Concentrate explanation at the end instead of interleaving it.
    for scene in sb["scenes"]:
        scene.pop("board", None)
        scene["shot_type"] = "reconstruction_3d"
    for idx, kind, board in (
        (5, "document", {"lines": ["Verified statement"]}),
        (6, "map", {"points": [{"label": "Lake", "x": .5, "y": .5}]}),
        (7, "timeline", {"events": [{"date": "1960", "text": "Event"}]}),
        (8, "evidence_board", {"items": [{"type": "note", "text": "Recorded item"}]}),
    ):
        sb["scenes"][idx - 1]["shot_type"] = kind
        sb["scenes"][idx - 1]["board"] = board
    result = audit(sb)
    assert not result["passed"]
    assert "VSEQ_RECON_RUN" in issues(result)
    assert "VSEQ_INFO_DENSITY" not in issues(result)


def test_fixed_timing_in_investigative_episode_requires_redesign():
    sb = investigative_episode()
    sb["timing"] = "fixed"
    result = audit(sb)
    assert "VSEQ_AUDIO_PLAN" in issues(result)
    assert not result["passed"]
