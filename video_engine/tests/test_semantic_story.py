"""Semantic shot-specific direction; no render or network required."""
from copy import deepcopy
from video_engine.semantic_story import direct


def episode():
    sb={"provenance":{"visual_story_direction_required":True},
        "sources":[{"source_id":"archive","url":"https://example.org/record"}],
        "claims":[{"claim_id":f"c{i}","status":"verified_fact",
                   "source_ids":["archive"]} for i in (1,2,3)],
        "cast":[{"cast_id":"observer"}],
        "narration":{"segments":[{"scene_id":f"s0{i}","claim_ids":[f"c{i}"]}
                                  for i in (1,2,3)]},
        "scenes":[]}
    for i in (1,2,3):
        sb["scenes"].append({
            "scene_id":f"s0{i}","order":i,"shot_type":"reconstruction_3d",
            "camera":{"movement":"pan_left" if i%2 else "dolly_in"},
            "evidence_basis":{"claim_ids":[f"c{i}"]},
            "staging":{"setting":"generated","spec_locked":True,
                       "figures":[{"cast_id":"observer","start":[0,.1]}],
                       "spec":{"kind":"exterior","backdrop":"water",
                               "items":[{"type":"tent","x":.4,"layer":"mid"},
                                        {"type":"pine","x":.8,"layer":"back"}]}},
            "visual_story":{"role":"orientation",
                            "subject":{"kind":"prop","id":"tent"},
                            "claim_ids":[f"c{i}"],
                            "why_this_image":"Show an existing tent in the documented campsite."}})
    return sb


def codes(report):
    return {x["code"] for x in report["blocking"]+report["review"]}


def test_case_subject_reaches_real_composition_without_changing_locked_geometry():
    sb=episode(); prev=deepcopy(sb)
    out, report=direct(sb)
    assert sb==prev
    assert report["focused_prop_count"]==3
    assert out["scenes"][0]["staging"]["brief"]["primary_subject"]=="tent"
    assert out["scenes"][0]["staging"]["spec"]==sb["scenes"][0]["staging"]["spec"]


def test_three_same_meaning_shots_block_even_when_camera_moves():
    _,r=direct(episode())
    assert "STORY_REPETITIVE_MEANING" in codes(r)
    assert r["passed"] is False


def test_true_actor_and_different_roles_resolve_repetition():
    sb=episode()
    sb["scenes"][1]["visual_story"].update(
        role="action",subject={"kind":"cast","id":"observer"})
    sb["scenes"][2]["visual_story"].update(
        role="absence",subject={"kind":"negative_space","id":"empty_campsite"})
    _,r=direct(sb)
    assert r["passed"],r["blocking"]


def test_missing_prop_cannot_be_conjured_from_story_description():
    sb=episode()
    sb["scenes"][0]["visual_story"]["subject"]["id"]="knife"
    out,r=direct(sb)
    assert "STORY_SUBJECT_NOT_RENDERED" in codes(r)
    assert "brief" not in out["scenes"][0]["staging"]


def test_unverified_factual_claim_cannot_focus_a_frame():
    sb=episode();sb["claims"][0]["status"]="unverified"
    _,r=direct(sb)
    assert "STORY_CLAIM" in codes(r)


def test_document_subject_must_exist_in_an_actual_board():
    sb=episode()
    sc=sb["scenes"][0]
    sc["shot_type"]="document"
    sc["board"]={"lines":["Sourced record"]}
    sc["visual_story"]["subject"]={"kind":"board","id":"lines"}
    _,good=direct(sb)
    assert "STORY_SUBJECT_NOT_RENDERED" not in codes(good)
    sc["board"]={}
    _,bad=direct(sb)
    assert "STORY_SUBJECT_NOT_RENDERED" in codes(bad)


def test_missing_new_contract_blocks_but_legacy_remains_unchanged():
    sb=episode();sb["scenes"][0].pop("visual_story")
    _,r=direct(sb)
    assert "STORY_VISUAL_MISSING" in codes(r)
    sb["provenance"]={}
    prev=deepcopy(sb)
    out,legacy=direct(sb)
    assert legacy["passed"]
    assert out==prev


def test_existing_different_composition_focus_cannot_be_overwritten():
    sb=episode()
    sb["scenes"][0]["staging"]["brief"]={"primary_subject":"pine"}
    out,r=direct(sb)
    assert "STORY_FOCUS_CONFLICT" in codes(r)
    assert out["scenes"][0]["staging"]["brief"]["primary_subject"]=="pine"


def test_negative_space_is_only_valid_for_absence_or_unresolved():
    sb=episode()
    sb["scenes"][0]["visual_story"]["subject"]={
        "kind":"negative_space","id":"silence"}
    _,bad=direct(sb)
    assert "STORY_SUBJECT_NOT_RENDERED" in codes(bad)
    sb["scenes"][0]["visual_story"]["role"]="absence"
    _,good=direct(sb)
    assert "STORY_SUBJECT_NOT_RENDERED" not in codes(good)


def test_old_lake_bodom_story_remains_private_and_not_edited():
    import json
    from pathlib import Path
    p=Path(__file__).resolve().parents[2]/"storyboards/2026-11-23-lake-bodom-1960-01-en.json"
    sb=json.loads(p.read_text(encoding="utf-8"))
    out,r=direct(sb)
    assert r["required"] is False
    assert sb==out
