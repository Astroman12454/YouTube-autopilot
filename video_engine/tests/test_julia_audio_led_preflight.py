"""Review the new Julia Wallace 15-shot candidate WITHOUT starting video."""
import json
from pathlib import Path

from video_engine.preproduction_gate import check
from video_engine.narration_visual_lock import sentences
from video_engine.shot_pacing import reading_floor
from video_engine.evidence_narrative_design import compile_render_payload

ROOT=Path(__file__).resolve().parents[2]
STORY=ROOT / "storyboards/2026-11-24-julia-wallace-audio-led-preflight-en.json"


def candidate():
    return json.loads(STORY.read_text(encoding="utf-8"))


def test_revised_story_covers_all_words_via_actual_scene_specific_visual_anchors():
    sb=candidate()
    assert sb["timing"]=="audio_led"
    assert sb["provenance"]["test_only"] is True
    assert sb["provenance"]["publication_allowed"] is False
    assert sb["provenance"]["narration_visual_lock_required"] is True
    assert sb["target_duration_s"]<=60
    assert len(sb["scenes"])==15==len(sb["narration"]["segments"])
    assert len(sb["cast"])==1
    assert all(s["visual_requirements"]["sound_cues"] for s in sb["scenes"])
    assert reading_floor(sb, sb["scenes"][13]) >= 7
    assert all(sc["narration_visual_lock"]["beats"]
               for sc in sb["scenes"])
    for sc, segment in zip(sb["scenes"],sb["narration"]["segments"]):
        assert sc["scene_id"]==segment["scene_id"]
        assert [b["quote"] for b in sc["narration_visual_lock"]["beats"]] == sentences(segment["text"])


def test_two_different_questions_at_end_have_independent_source_backed_cards():
    sb=candidate()
    sc=sb["scenes"][-1]
    assertions=sc["narrative_evidence"]["nodes"]
    assert {n["claim_id"] for n in assertions} == {"c11","c14"}
    assert len(sc["narration_visual_lock"]["beats"])==3
    assert all(len(beat["anchors"]) == 1 for beat in sc["narration_visual_lock"]["beats"])
    assert {sc["narration_visual_lock"]["beats"][i]["anchors"][0]["trigger"] for i in (1,2)}=={
        "Who made the call","Who killed her"}
    payload=compile_render_payload(sb,sc)
    assert payload["render_ready"],payload
    assert len(payload["nodes"])==3


def test_distance_comparison_in_revised_script_is_a_source_compiled_non_map_graphic():
    sb=candidate()
    sc=sb["scenes"][11]
    assert sc["narrative_evidence"]["preferred_module"]=="distance_fact"
    compiled=compile_render_payload(sb,sc)
    assert compiled["render_ready"],compiled
    assert compiled["module"]=="distance_fact"
    assert compiled["draw_route"] is False
    assert compiled["nodes"][0]["meta"]["distance_label"]=="ABOUT 400 YARDS"


def test_private_candidate_cannot_start_until_complete_preproduction_check():
    sb=candidate()
    report=check(sb)
    assert report["scene_count"] == len(sb["scenes"])
    assert report["start_authorized"] is False
    assert report["publish_authorized"] is False
    # A failing preflight is a legitimate development report, never START.
    # This test intentionally requires all currently KNOWN dependencies.
    if report["blocking"]:
        issues=[
            {"scene":x.get("scene_id","episode"),"code":x.get("code"),
             "detail":str(x.get("detail",""))[:160]}
            for x in report["blocking"]
        ]
        raise AssertionError("AUDIT BLOCKED:\n"+json.dumps(issues,indent=2,ensure_ascii=False))
    assert report["status"]=="READY_FOR_OWNER_REVIEW"
    assert report["ready_for_start_authorization"] is True
