"""No-credit preproduction contract regression suite (runs without Remotion)."""
from copy import deepcopy

from video_engine.production_contract import prepare, research_inventory
from video_engine.murder_case_sets import recipe_spec


def sample():
    return {
        "case": {"case_id": "lake-bodom-1960"},
        "content_profile": "true_crime",
        "provenance": {"asset_preflight_required": True},
        "sources": [{"source_id": "archive", "url": "https://example.org/archived-case"}],
        "claims": [{"claim_id": "c1", "status": "verified_fact", "source_ids": ["archive"],
                    "text": "A group camped at the lake."}],
        "cast": [{"cast_id": "investigator", "representation": "generic_figure"}],
        "narration": {"segments": [{"scene_id": "s01", "text": "A group camped at the lake.",
                                    "claim_ids": ["c1"]}]},
        "scenes": [{"scene_id": "s01", "shot_type": "reconstruction_3d",
                    "environment": {"location": "Lake Bodom shoreline"},
                    "evidence_basis": {"claim_ids": ["c1"]},
                    "staging": {"setting": "interior_night",
                                "figures": [{"cast_id": "investigator", "start": [-.6, .12],
                                             "walk_to": [-.25, .12]}]},
                    "visual_requirements": {
                        "recipe": "lake_campsite", "props": ["tent", "pine"],
                        "cast_ids": ["investigator"], "actions": ["actor_walk"],
                        "sound_cues": ["water_lap"],
                        "evidence_claim_ids": ["c1"]}}]}


def codes(report):
    return {i["code"] for i in report["blocking"]}


def test_research_inventory_flags_unplanned_case():
    rec = research_inventory("totally-new-case")
    assert rec["status"] == "NEEDS_VISUAL_DESIGN"
    assert rec["ready_for_video"] is False
    assert rec["beats"] == []


def test_research_inventory_lists_real_lake_assets_without_claiming_approval():
    rec = research_inventory("lake-bodom-1960")
    assert rec["ready_for_video"] is False
    assert any(x["recipe"] == "lake_campsite" for x in rec["beats"])
    assert all(x["location_ready"] for x in rec["beats"])
    assert any("tent" in x["existing_props"] for x in rec["beats"])


def test_valid_researched_plan_locks_a_real_landscape_and_moving_actor():
    original = sample()
    frozen = deepcopy(original)
    enriched, report = prepare(original)
    assert original == frozen  # no mutation of input
    assert report["ready_for_render"], report["blocking"]
    shot = enriched["scenes"][0]
    assert shot["staging"]["setting"] == "generated"
    assert shot["staging"]["spec_locked"] is True
    assert shot["staging"]["spec"] == recipe_spec("lake_campsite")
    assert "actor_walk" in report["scenes"][0]["actions"]
    assert not report["owner_approved"]


def test_fails_before_render_when_a_claim_is_not_source_verified():
    sb = sample()
    sb["claims"][0]["source_ids"] = ["missing-archive"]
    _, report = prepare(sb)
    assert "ASSET_SOURCE" in codes(report)


def test_missing_prop_figure_and_rig_are_separate_actionable_gaps():
    sb = sample()
    req = sb["scenes"][0]["visual_requirements"]
    req["props"].append("camera_missing_from_renderer")
    req["cast_ids"].append("anonymous_suspect")
    req["actions"].append("actor_fly_through_roof")
    _, report = prepare(sb)
    assert {"ASSET_MISSING_MODEL", "ASSET_ACTOR", "ASSET_ACTION"} <= codes(report)


def test_move_requires_a_detailed_destination_not_a_vague_walk_in_prose():
    sb = sample()
    sb["scenes"][0]["staging"]["figures"][0].pop("walk_to")
    _, report = prepare(sb)
    assert "ASSET_ACTION" in codes(report)


def test_evidence_animation_without_verified_claim_and_trigger_is_blocked():
    sb = sample()
    sb["scenes"][0]["staging"]["visual_action"] = {
        "type": "rotary_dial", "claim_id": "c999",
        "source_checked": False, "trigger": "telephone"}
    _, report = prepare(sb)
    assert "ASSET_ACTION_SOURCE" in codes(report)


def test_safe_context_items_fill_only_when_explicitly_sited_and_claim_linked():
    sb = sample()
    sb["scenes"][0]["visual_requirements"]["approved_items"] = [
        {"type": "bush", "layer": "back", "x": .82, "scale": .75}]
    updated, report = prepare(sb)
    assert report["ready_for_render"], report
    assert "bush" in report["scenes"][0]["assets"]
    assert "bush" in [i["type"] for i in updated["scenes"][0]["staging"]["spec"]["items"]]


def test_unverifiable_evidence_is_never_invented_to_fill_scene():
    sb = sample()
    sb["scenes"][0]["visual_requirements"]["approved_items"] = [
        {"type": "knife_kitchen", "layer": "mid", "x": .7, "scale": .8}]
    updated, report = prepare(sb)
    assert "ASSET_ITEM" in codes(report)
    assert not any(x["type"] == "knife_kitchen"
                   for x in updated["scenes"][0]["staging"]["spec"]["items"])


def test_incomplete_research_brief_cannot_be_rendered():
    sb = sample()
    sb["scenes"][0]["visual_requirements"].pop("sound_cues")
    _, report = prepare(sb)
    assert "ASSET_BRIEF" in codes(report)


def test_a_legacy_storyboard_is_not_silently_restaged():
    sb = sample()
    sb["provenance"] = {}
    sb["scenes"][0].pop("visual_requirements")
    output, report = prepare(sb)
    assert report["required"] is False
    assert output["scenes"][0]["staging"]["setting"] == "interior_night"
