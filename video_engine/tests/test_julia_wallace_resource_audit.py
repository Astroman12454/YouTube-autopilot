"""Julia Wallace script-first material inspection: never launches voice or video."""
import json
from pathlib import Path

from video_engine import preproduction_gate
from video_engine.murder_case_sets import RECIPE_SPECS
from video_engine.stage_guard import COMPOSER_HALF, SOLID, SOLID_HALF
from video_engine.historical_reconstruction import audit as history_audit


ROOT = Path(__file__).resolve().parents[2]
STORY = ROOT / "storyboards" / "2026-11-23-julia-wallace-telephone-01-en.json"
BLUEPRINT = ROOT / "preproduction" / "julia-wallace-1931-resources.v1.json"


def source():
    return json.loads(STORY.read_text(encoding="utf-8"))


def blueprint():
    return json.loads(BLUEPRINT.read_text(encoding="utf-8"))


def test_all_eight_scenes_have_narration_matched_resource_inventories():
    sb, report = source(), blueprint()
    assert report["start_authorized"] is False
    assert report["publish_authorized"] is False
    assert report["production_status"] == "BLOCKED"
    assert len(report["scenes"]) == len(sb["scenes"]) == 8
    assert [x["id"] for x in report["scenes"]] == [
        x["scene_id"] for x in sb["scenes"]]
    for sc, needs in zip(sb["scenes"], report["scenes"]):
        spoken = " ".join(s["text"] for s in sb["narration"]["segments"]
                          if s["scene_id"] == sc["scene_id"])
        assert needs["spoken"] == spoken
        assert set(needs["claim_ids"]) == set(sc["evidence_basis"]["claim_ids"])
        assert needs["blocking"] and needs["priority"] in {"critical","high"}
        assert needs["needed"]["visuals"] and needs["needed"]["timing"]
        assert "sounds" in needs["needed"]


def test_candidate_stays_blocked_by_real_no_credit_resource_gate():
    sb = source()
    original = json.dumps(sb, sort_keys=True)
    report = preproduction_gate.check(sb)
    assert json.dumps(sb, sort_keys=True) == original
    assert report["scene_count"] == 8
    assert report["status"] == "BLOCKED"
    assert report["ready_for_start_authorization"] is False
    assert report["start_authorized"] is False
    assert all(s["not_declared"] for s in report["scenes"])
    codes = {x.get("code") for x in report["blocking"]}
    assert "NVL_MISSING" in codes
    assert "ASSET_BRIEF" in codes


def test_early_public_call_box_has_real_illustrative_geometry_recipe_and_collision():
    prop = "early_public_call_box"
    recipe = RECIPE_SPECS["early_call_box_street"]
    assert recipe["kind"] == "exterior"
    assert prop in {it["type"] for it in recipe["items"]}
    assert {"gas_streetlamp","period_shopfront"} <= {
        it["type"] for it in recipe["items"]}
    assert prop in SOLID and prop in SOLID_HALF and prop in COMPOSER_HALF
    ts = (ROOT / "video_engine" / "render3d" / "src" /
          "Composer.tsx").read_text(encoding="utf-8")
    assert "early_public_call_box:" in ts
    # Explicit illustration/chronology distinction: don't accidentally
    # represent a 1936 K6 booth in 1931 Liverpool.
    assert "NOT a claim that the exact Wallace call box" in ts


def test_earlier_history_cannot_show_an_1921_era_call_box():
    sb = source()
    sb["case"]["event_date"] = "1901-01-20"
    scene = sb["scenes"][5]
    scene["staging"]["spec"] = RECIPE_SPECS["early_call_box_street"]
    report = history_audit(sb)
    assert any(x["code"] == "HISTORY_ANACHRONISM"
               for x in report["blocking"])


def test_1931_public_call_box_is_era_compatible_without_claiming_an_original():
    sb = source()
    sb["scenes"][5]["staging"]["spec"] = RECIPE_SPECS["early_call_box_street"]
    result = history_audit(sb)
    assert not any(i["code"] == "HISTORY_ANACHRONISM"
                   for i in result["blocking"])
    six = blueprint()["scenes"][5]
    assert any(x.startswith("JWA06_NO_SOURCE_BOUND_DISTANCE_GRAPHIC")
               for x in six["blocking"])
    assert any(r["id"] == "early_public_call_box"
               for r in six["implemented_resources"])


def test_script_does_not_silently_claim_400_metres_or_a_fake_street_map():
    sb, report = source(), blueprint()
    s06 = next(s for s in sb["narration"]["segments"]
               if s["scene_id"] == "s06")
    assert "four hundred yards" in s06["text"]
    assert "400 yards" in report["source_policy"]["callbox_distance"]
    assert report["source_policy"]["place_policy"].startswith(
        "Menlove Gardens East did NOT exist.")
    assert sb["timing"] == "fixed"  # needs editorial migration to audio_led
    assert "SOURCE_STORYBOARD_TIMING_FIXED" in report["global_blockers"][0]
