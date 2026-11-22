"""P0 documentary narrative diagnostics: factual tension, not frantic visuals."""
import copy
import json
from pathlib import Path

import pytest

from video_engine import retention
from video_engine.config import load_config
from video_engine.validate import StoryboardError, validate_storyboard

ROOT=Path(__file__).resolve().parents[1]
EXAMPLE=ROOT/"schema"/"examples"/"storyboard.example.json"


def simple(lines):
    return {"target_duration_s":30,"narration":{"segments":[
        {"scene_id":f"s{i+1}","text":v,"claim_ids":[f"c{i+1}"]} for i,v in enumerate(lines)]},
        "scenes":[{"scene_id":f"s{i+1}","order":i+1,"shot_type":"reconstruction_3d",
                   "duration_s":5,"evidence_basis":{"claim_ids":[f"c{i+1}"]}}
                  for i,_ in enumerate(lines)]}


def test_brand_first_is_blocked_before_render():
    sb=simple(["Welcome to ORYNAX. Follow our channel.","A verified letter explained the timeline."])
    report=retention.story_director(sb)
    assert not report["ready_for_render"]
    assert "N01" in {x["code"] for x in report["blocking"]}


def test_exact_adjacent_duplicate_claim_is_blocked_not_prettified():
    sb=simple(["The archived letter was delivered.", "The archived letter was delivered."])
    report=retention.story_director(sb)
    assert "N03" in {x["code"] for x in report["blocking"]}
    assert all("camera" not in f["detail"].lower() for f in report["findings"])


def test_neutral_date_opening_generates_review_not_synthetic_suspense():
    sb=simple(["In 1918, a building stood in a northern village.",
               "The police later described an unresolved crime."])
    report=retention.story_director(sb)
    assert report["ready_for_render"]
    assert "N02" in {x["code"] for x in report["review"]}


def test_false_unsolved_ending_blocked_when_judicial_status_is_solved():
    sb=simple(["A documented crime occurred.","An official inquiry reported its findings.",
               "This case remains unsolved."])
    sb["case"]={"judicial_status":"convicted_final"}
    r=retention.story_director(sb)
    assert "N11" in {x["code"] for x in r["blocking"]}


def test_a_arm_25_seconds_passes_schema_and_output_floor():
    sb=json.loads(EXAMPLE.read_text(encoding="utf-8"))
    sb["target_duration_s"]=25
    for s in sb["scenes"]:
        s["duration_s"]=5
    sb["experiment"]={"experiment_id":"orynax-duration-v1-16","arm":"A","pair_id":"pair-01"}
    validate_storyboard(sb)
    assert load_config()["output"]["min_duration_s"]==25
    sb["experiment"]["approval_status"]="PENDING_PER_CLAIM_VERIFICATION"
    with pytest.raises(StoryboardError,match="verificación"):validate_storyboard(sb)


def test_b_arm_45_seconds_accepted_and_scored_against_40_to_50():
    sb=json.loads(EXAMPLE.read_text(encoding="utf-8"))
    sb["target_duration_s"]=45
    for s in sb["scenes"]:
        s["duration_s"]=9
    # Example is Spanish; total narration needs 1.4-2.8 words/sec.
    extra=" También verificaron las fechas y compararon los registros disponibles cuidadosamente."
    sb["narration"]["full_text"]+=extra
    sb["narration"]["segments"][-1]["text"]+=extra
    sb["experiment"]={"experiment_id":"orynax-duration-v1-16","arm":"B","pair_id":"pair-02"}
    validate_storyboard(sb)
    r=retention.script_report(sb)
    assert r["target_s"]==[40.0,50.0]
    sb["experiment"]["arm"]="A"
    with pytest.raises(StoryboardError,match="experimento A"):validate_storyboard(sb)


def test_generator_checks_narrative_before_provider_and_artwork():
    text=(ROOT/"generator.py").read_text(encoding="utf-8")
    assert text.index("narrative_check = story_director(sb)") < text.index(
        "from .scene_director import direct")
    assert text.index("narrative_check = story_director(sb)") < text.index(
        "provider = get_provider(provider_name, cfg)")
    assert 'manifest["narrative_qa"]' in text
    assert '"engine": {"version": "orynax-narrative-evidence-v2.1"' in text



def test_verified_homicide_fact_immediately_is_a_hook_even_with_context_after():
    sb=simple([
        "Six people were murdered at an isolated Bavarian farmhouse.",
        "An official record documented the investigation."
    ])
    report=retention.script_report(sb)
    assert report["timeline"][0]["end"]>3.6
    assert not {x["code"] for x in report["findings"]} & {"R02", "R04"}
    assert retention.story_director(sb)["hook_type"]=="factual_conflict"
