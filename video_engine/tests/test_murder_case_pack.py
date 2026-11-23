"""ORYNAX preproduction: prove 20 murder stories can use real, safe graphics.

No video, generative-model requests, TTS, paid assets or publishing calls.
These are *preparatory scene recipes*, not approved historical scripts.
"""
from copy import deepcopy
import json
from pathlib import Path

import pytest

from video_engine import animation_director as anim
from video_engine import murder_case_sets as kit
from video_engine import scene_director, stage_guard, story_builder

ROOT = Path(__file__).resolve().parents[1]


def test_twenty_distinct_murder_stories_have_five_distinctly_directed_beats():
    data = kit.case_library()
    cases = data["cases"]
    assert data["case_count"] == 20 == len(cases)
    assert len({x["id"] for x in cases}) == 20
    assert len({x["priority"] for x in cases}) == 20
    assert set(x["priority"] for x in cases) == set(range(1, 21))
    assert sum(len(x["visual_beats"]) for x in cases) == 100
    for c in cases:
        assert c["research_status"] == "seed_verified_needs_per_claim_factcheck"
        assert c["action_requires_claim_id"] is True
        assert c["judicial_status"] and c["editorial_guardrail"]
        assert c["factual_anchor"] and all(s.get("url", "").startswith("https://") for s in c["sources"])
        assert len(c["sources"]) >= 1
        assert [b["shot"] for b in c["visual_beats"]] == [1, 2, 3, 4, 5]
        assert len({b["recipe"] for b in c["visual_beats"]}) >= 4
        assert all(b["status"] == "illustrative_not_evidence" for b in c["visual_beats"])


def test_prior_channel_cases_are_excluded_and_pending_murders_are_included():
    ids = {c["id"] for c in kit.case_library()["cases"]}
    assert "villisca-1912" in ids and "setagaya-2000" in ids
    excluded = " ".join(kit.case_library()["prior_exclusions"])
    assert "hinterkaifeck" in excluded and "jarabo" in excluded and "alcatraz" in excluded
    assert not ids.intersection(kit.case_library()["prior_exclusions"])


def test_all_one_hundred_scene_recipes_are_renderable_and_not_misleading():
    report = kit.report_readiness()
    assert report["case_count"] == 20 and report["beat_count"] == 100
    assert report["unique_recipes"] >= 30
    assert report["ready_to_publish"] is False
    assert report["requires_editorial_sources_and_video_review"] is True
    assert report["issues"] == []


def test_pack_stage_recipes_never_insert_deceptive_or_graphic_evidence():
    types = {i["type"] for spec in kit.RECIPE_SPECS.values() for i in spec["items"]}
    forbidden = {"body", "victim", "blood", "gore", "gunshot", "bullet_hole",
                 "corpse", "knife_kitchen", "pistol_semi", "revolver"}
    assert not types.intersection(forbidden)
    assert all(spec["density"] == "medium" and spec["kind"] in ("interior", "exterior")
               for spec in kit.RECIPE_SPECS.values())
    assert kit.recipe_spec("police_archive") is not kit.recipe_spec("police_archive")


def test_new_shapes_match_the_real_composer_catalog():
    js = (ROOT / "render3d" / "src" / "Composer.tsx").read_text()
    for prop in ("horse_cart", "gas_streetlamp", "wood_cabin", "period_shopfront",
                 "church_pew", "cinema_seats", "diner_booth", "rail_tracks",
                 "evidence_marker", "chess_table", "garage_workbench",
                 "sealed_envelope", "cipher_sheet", "ticket_stub",
                 "fingerprint_kit", "evidence_bag", "police_notebook",
                 "garage_shutter", "theater_marquee"):
        assert prop in set(scene_director.FLOOR_TYPES + scene_director.TOP_TYPES
                           + scene_director.WALL_TYPES)
        assert "  " + prop + ": (" in js
    assert 'if (style === "wood")' in js
    assert 'if (style === "plaster")' in js


def test_cue_catalog_matches_live_animation_renderer_and_sfx():
    living = (ROOT / "render3d" / "src" / "Living.tsx").read_text()
    for key, sound in {"rotary_dial": "switch_click",
                       "cipher_reveal": "paper_slide",
                       "evidence_seal": "paper_slide"}.items():
        assert key in anim.SCREEN_ACTIONS
        assert "  " + key + ": (a" in living
        assert anim.ACTION_SOUND[key][0] == sound


def _make_script():
    return {
        "case_id": "julia-wallace-1931",
        "title": "Julia Wallace",
        "case": {"title": "The telephone message",
                 "event_date": "1931-01-20",
                 "judicial_status_checked_at": "2026-11-22"},
        "sources": [{"source_id": "q1", "type": "primary",
                     "publisher": "Liverpool City Police history",
                     "title": "Julia Wallace Murder",
                     "url": "https://www.liverpoolcitypolice.co.uk/murders/julia-wallace-murder/"}],
        "claims": [{"claim_id": "c1", "status": "verified_fact", "text": "A message was left for William at a chess club.",
                    "source_ids": ["q1"]}],
        "sentences": [{"text": "A telephone call changed everything.",
                       "claim_ids": ["c1"], "visual_hint": "1931 chess club desk"}]
    }


def test_story_builder_uses_the_real_locked_recipe_without_inventing_extra_proofs():
    sc = _make_script()
    plan = {"episode_id": "2026-11-22-julia-wallace-preview-01-en",
            "render_style": "illustrated_2d",
            "shots": {"s01": {"shot_type": "reconstruction_3d",
                              "recipe": "telephone_desk",
                              "visual_action": {"type": "rotary_dial", "claim_id": "c1",
                                                "trigger": "telephone"}}}}
    before = deepcopy(sc)
    episode = story_builder.build(sc, plan)
    assert sc == before
    shot = episode["scenes"][0]
    assert shot["staging"]["setting"] == "generated"
    assert shot["staging"]["spec_locked"] is True
    assert shot["staging"]["recipe_id"] == "telephone_desk"
    assert shot["staging"]["spec"] == kit.recipe_spec("telephone_desk")
    assert shot["staging"]["visual_action"]["claim_id"] == "c1"
    assert shot["staging"]["visual_action"]["source_checked"] is True
    assert all(i["type"] != "fingerprint_kit" for i in shot["staging"]["spec"]["items"])
    from video_engine.scene_director import keeps_own_set
    assert keeps_own_set(shot)


def test_actions_require_an_explicit_matching_claim_and_spoken_trigger():
    sc = _make_script()
    plan = {"episode_id": "2026-11-22-julia-wallace-preview-02-en",
            "shots": {"s01": {"recipe": "telephone_desk",
                              "visual_action": {"type": "rotary_dial", "claim_id": "c1",
                                                "trigger": "telephone"}}}}
    episode = story_builder.build(sc, plan)
    shot = episode["scenes"][0]
    good = anim.plan_scene(shot, [(0.4, "A"), (.75, "telephone"), (1.3, "call")],
                           4, .12, "mystery", 0, {}, [], None)
    assert any(a["type"] == "rotary_dial" for a in good["actions"])
    assert any(s["sound"] == "switch_click" for s in good["sfx"])

    missing = anim.plan_scene(shot, [(0.2, "Something"), (.7, "else")],
                              4, .12, "mystery", 0, {}, [], None)
    assert not any(a["type"] == "rotary_dial" for a in missing["actions"])
    wrong = deepcopy(shot)
    wrong["staging"]["visual_action"]["claim_id"] = "unverified"
    denied = anim.plan_scene(wrong, [(0.4, "telephone")],
                              4, .12, "mystery", 0, {}, [], None)
    assert not any(a["type"] == "rotary_dial" for a in denied["actions"])
    bad_plan = deepcopy(plan)
    bad_plan["shots"]["s01"]["visual_action"]["claim_id"] = "absent"
    assert not story_builder.build(sc, bad_plan)["scenes"][0]["staging"].get("visual_action")


def test_cast_and_furniture_physics_preserved_in_period_rooms():
    room = kit.recipe_spec("chess_club")
    # Retain the actual rectangle dimensions when placing a walking investigator:
    # the new chess table is solid, so actors may not cross its occupied span.
    movement = {"version": 1, "actions": [
        {"type": "actor_walk", "at": .1, "x": .16, "x2": .88, "y": .72,
         "period": 1.1, "scale": .84}
    ], "camera": []}
    clean, notes = stage_guard.constrain(movement, "generated", room)
    if clean and clean["actions"]:
        move = clean["actions"][0]
        assert move["x2"] <= stage_guard.X_MAX
        assert move["y"] >= stage_guard.GROUND - .005
    assert notes  # the person cannot walk through the chess table


def test_no_case_became_a_verified_script_just_by_entering_the_library():
    from video_engine.release_audit import collect
    assert kit.case_library()["created_for"].startswith("preproduction")
    assert collect({"animation": {}})["requires_actual_render_review"]
    assert all(b["status"] == "illustrative_not_evidence"
               for c in kit.case_library()["cases"] for b in c["visual_beats"])



def test_an_unsupported_or_disputed_historical_claim_never_triggers_action():
    sc = _make_script()
    plan = {"episode_id": "2026-11-22-julia-wallace-preview-03-en",
            "shots": {"s01": {"recipe": "telephone_desk",
                              "visual_action": {"type": "rotary_dial", "claim_id": "c1",
                                                "trigger": "telephone"}}}}
    disputed = deepcopy(sc)
    disputed["claims"][0]["status"] = "disputed"
    assert "visual_action" not in story_builder.build(disputed, plan)["scenes"][0]["staging"]
    unsourced = deepcopy(sc)
    unsourced["claims"][0]["source_ids"] = []
    assert "visual_action" not in story_builder.build(unsourced, plan)["scenes"][0]["staging"]
    missing = deepcopy(sc)
    missing["claims"][0]["source_ids"] = ["nonexistent-source"]
    assert "visual_action" not in story_builder.build(missing, plan)["scenes"][0]["staging"]
    # Directly authored visual-action commands with no factual check cannot
    # activate special animations merely by inventing a claim_id.
    shot = story_builder.build(sc, plan)["scenes"][0]
    shot["staging"]["visual_action"].pop("source_checked")
    out = anim.plan_scene(shot, [(.5, "telephone")], 4.0, .12, "mystery", 0, {}, [], None)
    assert not any(a["type"] == "rotary_dial" for a in out["actions"])


def test_research_choreography_and_continuity_reach_real_actor_staging():
    script = _make_script()
    movement = {"type": "actor_walk", "x2": .62, "dur": 3.5}
    sp = {"recipe": "telephone_desk",
          "figures": [{"cast_id": "investigator", "start": [-.25, .1]}],
          "actor_action": movement,
          "continuity_id": "1931-club-hall",
          "visual_requirements": {
              "recipe": "telephone_desk",
              "props": [], "cast_ids": ["investigator"],
              "actions": ["actor_walk"], "sound_cues": [],
              "evidence_claim_ids": ["c1"]}}
    plan = {"episode_id": "2026-11-23-test-choreography-01-en",
            "shots": {"s01": sp}}
    original = deepcopy(script)
    result = story_builder.build(script, plan)
    staging = result["scenes"][0]["staging"]
    assert script == original
    assert staging["actor_action"] == movement
    assert staging["continuity_id"] == "1931-club-hall"
    assert staging["spec_locked"] is True
    assert result["scenes"][0]["visual_requirements"]["actions"] == ["actor_walk"]


def test_research_does_not_install_unverified_or_unplanned_movement():
    script = _make_script()
    plan = {"episode_id": "2026-11-23-test-unplanned-01-en",
            "shots": {"s01": {
                "recipe": "telephone_desk",
                "figures": [{"cast_id": "investigator", "start": [0, .1]}],
                "actor_action": {"type": "actor_walk", "x2": .7, "dur": 4},
                "visual_requirements": {
                    "actions": [], "evidence_claim_ids": ["c1"]}}}}
    result = story_builder.build(script, plan)
    assert "actor_action" not in result["scenes"][0]["staging"]
    plan["shots"]["s01"]["visual_requirements"]["actions"] = ["actor_walk"]
    plan["shots"]["s01"]["visual_requirements"]["evidence_claim_ids"] = ["not-verified"]
    result = story_builder.build(script, plan)
    assert "actor_action" not in result["scenes"][0]["staging"]
