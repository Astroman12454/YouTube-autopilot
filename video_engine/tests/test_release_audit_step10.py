"""Phase 10 independent integration regressions (all zero-credit, no video render)."""
from copy import deepcopy
from pathlib import Path

from video_engine import composition_director, historical_sets, physical_layout
from video_engine.release_audit import collect, safe_to_render, blocking_for_gate


def baseline_manifest():
    return {"visual_qa": {"fallbacks": [], "qa": [],
                          "historical": {"scenes": [], "qa": []}},
            "composition": {"scenes": [], "review": []},
            "physical_layout": {"findings": []},
            "animation": {"engine": "v2+av3", "continuity": {"issues": []}}}


def test_empty_integrated_audit_is_pre_render_only_not_a_render_approval():
    src = baseline_manifest()
    original = deepcopy(src)
    qa = collect(src)
    assert qa["passed"] and safe_to_render(qa)
    assert qa["requires_actual_render_review"] is True
    assert qa["validation_level"] == "pre_render_only"
    assert qa["blocking"] == [] and qa["review"] == []
    assert src == original


def test_period_conflicts_do_not_silently_pass_before_renderer():
    _, historical = historical_sets.audit(
        {"kind": "interior", "items": [{"type": "frame", "layer": "wall", "x": .6}]},
        {"location_type": "gallery", "era": "1935"},
        scene_id="museum_shot", event_date="1911-08-21")
    src = baseline_manifest()
    src["visual_qa"]["historical"]["scenes"] = [historical]
    qa = collect(src)
    assert qa["blocking_count"] == 1
    assert qa["blocking"][0]["scene_id"] == "museum_shot"
    assert qa["blocking"][0]["code"] == "R10_HISTORICAL"
    assert not safe_to_render(qa)


def test_essential_case_prop_missing_from_renderer_is_blocking():
    src = baseline_manifest()
    src["visual_qa"]["fallbacks"] = [
        {"scene_id": "heist", "missing": "rare_key", "meaning_changed": True,
         "severity": "medium"}]
    qa = collect(src)
    assert qa["blocking_count"] == 1
    assert qa["blocking"][0]["source"] == "visual_director"


def test_real_unresolved_lighting_is_hard_block_not_fake_light():
    source = {"scene_id": "locked", "shot_type": "reconstruction_3d",
              "staging": {"setting": "generated", "spec_locked": True,
                          "spec": {"kind": "interior", "time": "night",
                                   "items": [{"type": "desk", "layer": "mid", "x": .6}],
                                   "light": {"type": "police", "x": .8}}}}
    previous = deepcopy(source)
    result_sb, composition = composition_director.direct({"scenes": [source]})
    assert result_sb["scenes"][0] == previous
    src = baseline_manifest()
    src["composition"] = composition
    quality = collect(src)
    assert any(x["code"] == "R10_LIGHT_SOURCE" for x in quality["blocking"])
    assert not quality["passed"]


def test_no_support_cannot_be_disguised_as_visual_success():
    source = {"scene_id": "unsupported", "shot_type": "reconstruction_3d",
              "staging": {"setting": "generated", "spec_locked": True,
                          "spec": {"kind": "interior", "time": "day",
                                   "items": [{"type": "phone", "layer": "mid", "x": .9}],
                                   "light": {"type": "ambient", "x": .5}}}}
    episode, composition = composition_director.direct({"scenes": [source]})
    src = baseline_manifest()
    src["composition"] = composition
    src["physical_layout"] = physical_layout.audit(episode)
    qa = collect(src)
    assert not qa["passed"]
    assert any(x["code"] in ("R10_PROP_SUPPORT", "R10_PHYSICS")
               for x in qa["blocking"])


def test_repairable_practical_lamp_does_not_create_false_blocker():
    source = {"scene_id": "correctable", "shot_type": "reconstruction_3d",
              "staging": {"setting": "generated",
                          "spec": {"kind": "interior", "time": "night",
                                   "items": [{"type": "floor_lamp", "layer": "mid", "x": .25}],
                                   "light": {"type": "lamp", "x": .87}}}}
    result, composition = composition_director.direct({"scenes": [source]})
    assert result["scenes"][0]["staging"]["spec"]["light"]["x"] == .25
    src = baseline_manifest()
    src["composition"] = composition
    src["physical_layout"] = physical_layout.audit(result)
    assert collect(src)["blocking"] == []


def test_ordinary_intercut_overlap_and_mild_wardrobe_jumps_are_review_not_block():
    src = baseline_manifest()
    src["physical_layout"]["findings"] = [
        {"scene_id": "hall", "code": "PHYS_OVERLAP",
         "object": "desk + chair", "detail": "Potential overlap"}]
    src["animation"]["continuity"]["issues"] = [
        {"scene_id": "hall", "code": "possible_wardrobe_jump",
         "severity": "low", "detail": "Verify clothes"}]
    qa = collect(src)
    assert qa["passed"] and qa["review_count"] == 2
    assert qa["blocking"] == []


def test_inconsistent_identified_actor_prevents_automatic_release():
    src = baseline_manifest()
    src["animation"]["continuity"]["issues"] = [
        {"scene_id": "third", "code": "actor_appearance_jump",
         "severity": "high", "detail": "Visible same person changed into other clothes"}]
    qa = collect(src)
    assert qa["blocking_count"] == 1
    assert blocking_for_gate(qa) == [
        {"code": "R10_CONTINUITY", "severity": "blocking",
         "scene_id": "third", "detail": "Visible same person changed into other clothes"}]


def test_renderer_downgrade_is_not_silently_accepted():
    src = baseline_manifest()
    src["animation"] = {"engine": "v1", "error": "A/V planner failed"}
    qa = collect(src)
    assert not qa["passed"] and qa["blocking"][0]["code"] == "R10_ANIMATION_ENGINE"


def test_auditor_handles_missing_optional_subsystem_data_and_is_deterministic():
    src = baseline_manifest()
    src["visual_qa"]["qa"] = [
        {"severity": "high", "scene_id": "a", "code": "bad_crop", "detail": "Important clue cropped"}]
    src["visual_qa"]["historical"]["qa"] = [
        {"severity": "medium", "scene_id": "b", "code": "different_places_same_set"}]
    saved = deepcopy(src)
    assert collect(src) == collect(src)
    assert src == saved
    assert collect(src)["blocking_count"] == 1
    assert collect({"animation": {}})["passed"] is True


def test_pipeline_gates_before_any_image_voice_or_video_credit_spend():
    source = (Path(__file__).resolve().parents[1] / "generator.py").read_text()
    early = source.index("early_quality = early_release_audit(manifest)")
    images = source.index("from .image_scenes import generate as gen_images")
    voice = source.index("audio_led_timing(sb, plan, cfg, run_dir, allow_voice_fallback, log, state, manifest)")
    after = source.index("integrated = audit_release(manifest)")
    video = source.index("\n    generate_scenes(sb, plan, provider, state, budget, refs, run_dir, log, max_attempts, cfg)")
    assert early < images < voice < after < video
    assert 'return finish("review_required")' in source
    assert 'gate_block.extend(blocking_for_gate(integrated))' in source
    assert 'and manifest["visual_gate"]["passed"]' in source
