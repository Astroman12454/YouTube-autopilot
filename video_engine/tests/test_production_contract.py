"""No-credit preproduction contract regression suite (runs without Remotion)."""
from copy import deepcopy

from video_engine.production_contract import prepare, research_inventory, verify_delivered_actions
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


def test_missing_actual_actor_action_blocks_before_video_render():
    sb = sample()
    _, before = prepare(sb)
    assert before["ready_for_render"]
    # Visual briefing claims that the investigator walks, but AV3 produced idle.
    sb["scenes"][0]["animation"] = {
        "version": 1, "actions": [{"type": "actor_idle", "x": .39, "at": .1}]}
    result = verify_delivered_actions(sb)
    assert "ASSET_MISSING_MOTION" in codes(result)
    assert not result["ready_for_render"]


def test_actually_delivered_walk_requires_nonzero_distance():
    sb = sample()
    sb["scenes"][0]["animation"] = {
        "version": 1, "actions": [{"type": "actor_walk", "x": .4, "x2": .405, "at": .1}]}
    assert "ASSET_STATIONARY_WALK" in codes(verify_delivered_actions(sb))
    sb["scenes"][0]["animation"]["actions"][0]["x2"] = .59
    assert verify_delivered_actions(sb)["ready_for_render"]


def test_claim_is_not_assumed_verified_when_status_missing():
    sb = sample()
    del sb["claims"][0]["status"]
    _, report = prepare(sb)
    assert "ASSET_SOURCE" in codes(report)


def test_furniture_overlap_is_detected_in_strict_preproduction():
    sb = sample()
    st = sb["scenes"][0]["staging"]
    from video_engine.murder_case_sets import recipe_spec
    st.update({"setting": "generated", "spec_locked": True,
               "recipe_id": "lake_campsite", "spec": recipe_spec("lake_campsite")})
    st["spec"]["items"] += [
        {"type": "table", "layer": "mid", "x": .48, "scale": .9},
        {"type": "desk", "layer": "mid", "x": .49, "scale": .9}]
    _, report = prepare(sb)
    assert "ASSET_PHYSICS" in codes(report)


def test_slow_authored_walk_blocks_long_true_crime_before_render():
    sb = sample()
    scenes = []
    for i in range(6):
        scene = deepcopy(sb["scenes"][0])
        scene["scene_id"] = f"s{i+1:02d}"
        scene["animation"] = {"actions": [{
            "type": "actor_walk", "x": -.4, "x2": .0,
            "at": .1, "dur": 2.0 if i else 5.0,
        }]}
        scenes.append(scene)
    sb["scenes"] = scenes
    slow = verify_delivered_actions(sb)
    assert not slow["ready_for_render"]
    assert "ASSET_SLOW_WALK" in codes(slow)
    assert any(x.get("scene_id") == "s01" and x["code"] == "ASSET_SLOW_WALK"
               for x in slow["blocking"])
    sb["scenes"][0]["animation"]["actions"][0]["dur"] = 2.0
    assert verify_delivered_actions(sb)["ready_for_render"]


def test_short_experimental_walk_not_rejected_by_true_crime_speed_policy():
    sb = sample()
    sb["scenes"][0]["animation"] = {"actions": [{
        "type": "actor_walk", "x": -.4, "x2": .0, "dur": 5.0,
    }]}
    assert verify_delivered_actions(sb)["ready_for_render"]


def test_source_backed_survivor_status_board_rejects_invented_outcome():
    sb = sample()
    sc = sb["scenes"][0]
    sc["shot_type"] = "evidence_board"
    sc.pop("staging", None)
    sc["visual_requirements"].update({"props": [], "cast_ids": [],
                                      "actions": [], "sound_cues": []})
    sc["board"] = {"display_mode": "survivor_status", "items": [
        {"type": "note", "text": "CAMPER A: DIED"},
        {"type": "note", "text": "CAMPER B: DIED"},
        {"type": "note", "text": "CAMPER C: DIED"},
        {"type": "note", "text": "CAMPER D: SURVIVED"},
    ]}
    sb["claims"][0]["text"] = "Three teenagers were murdered; the fourth survived."
    _, ok = prepare(sb)
    assert "ASSET_OUTCOME_UNVERIFIED" not in codes(ok)
    sc["board"]["items"][3]["text"] = "CAMPER D: DIED"
    _, bad = prepare(sb)
    assert "ASSET_OUTCOME_UNVERIFIED" in codes(bad)
    sc["board"]["items"][3]["text"] = "CAMPER D: SURVIVED"
    sb["claims"][0]["text"] = "Four people camped at a lake."
    _, unsupported = prepare(sb)
    assert "ASSET_OUTCOME_UNVERIFIED" in codes(unsupported)
