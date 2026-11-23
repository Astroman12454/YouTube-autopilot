"""Sentence-by-sentence narrative correspondence, no video or AI calls."""
from copy import deepcopy
import json
from pathlib import Path

from video_engine.narration_visual_lock import audit, sentences, cue_functions
from video_engine.evidence_narrative_design import compile_render_payload
from video_engine.murder_case_sets import recipe_spec
from video_engine.production_readiness import run as production_preflight

ROOT = Path(__file__).resolve().parents[2]
JULIA = ROOT / "storyboards" / "2026-11-23-julia-wallace-telephone-01-en.json"


def julia_scene(sid, phrase, cid, anchors):
    sb = json.loads(JULIA.read_text(encoding="utf-8"))
    sc = next(s for s in sb["scenes"] if s["scene_id"] == sid)
    sc = deepcopy(sc)
    sc["evidence_basis"]["claim_ids"] = [cid]
    sc["narration_visual_lock"] = {"beats": [
        {"quote": phrase, "claim_ids": [cid], "anchors": anchors}]}
    sb["scenes"] = [sc]
    sb["narration"]["segments"] = [
        {"scene_id": sid, "text": phrase, "claim_ids": [cid]}]
    sb["provenance"]["narration_visual_lock_required"] = True
    return sb


def anchor(function, kind, identifier, claim_id):
    return {"function": function, "kind": kind, "id": identifier,
            "claim_id": claim_id}


def codes(result):
    return {i["code"] for i in result["blocking"]}


def absent_address():
    return julia_scene(
        "s04", "Menlove Gardens East did not exist.", "c05", [
            anchor("nonexistent_address", "evidence_node", "n_address", "c05")])


def test_sentence_split_preserves_historical_initials_and_exact_words():
    text = ("The caller used R. M. Qualtrough. "
            "But the street did not exist.")
    assert sentences(text) == [
        "The caller used R. M. Qualtrough.",
        "But the street did not exist."]
    assert cue_functions("A phone call led to an address that did not exist.") == {
        "communication", "nonexistent_address"}


def test_document_illustrates_the_actual_spoken_absent_address():
    sb = absent_address()
    original = deepcopy(sb)
    early = audit(sb)
    assert early["passed"], early["blocking"]
    assert early["matches"][0]["rendered_functions"] == ["nonexistent_address"]
    assert sb == original


def test_compiled_document_must_survive_into_actual_render_data():
    sb = absent_address()
    assert audit(sb)["passed"]
    assert "NVL_NOT_RENDERED" in codes(audit(sb, phase="delivered"))
    sc = sb["scenes"][0]
    sc.setdefault("board", {})["narrative_v2"] = compile_render_payload(sb, sc)
    assert audit(sb, phase="delivered")["passed"]
    sc["board"]["narrative_v2"]["nodes"][0]["label"] = "MADE-UP TEXT"
    assert "NVL_NOT_RENDERED" in codes(audit(sb, phase="delivered"))


def test_contextual_street_is_not_proof_of_nonexistent_address():
    sb = absent_address()
    sc = sb["scenes"][0]
    sc["narration_visual_lock"]["beats"][0]["anchors"] = [
        anchor("nonexistent_address", "prop", "period_shopfront", "c05")]
    sc["shot_type"] = "reconstruction_3d"
    sc.pop("narrative_evidence")
    sc["staging"] = {
        "setting": "generated",
        "spec": recipe_spec("historic_street"),
        "brief": {"primary_subject": "period_shopfront"}}
    result = audit(sb)
    assert {"NVL_NOT_RENDERED", "NVL_IDEA_MISSING"} <= codes(result)


def test_unverified_murder_case_fact_cannot_be_used_to_explain_other_phrase():
    sb = absent_address()
    sc = sb["scenes"][0]
    sc["narration_visual_lock"]["beats"][0]["anchors"][0]["claim_id"] = "c01"
    result = audit(sb)
    assert {"NVL_CLAIMS", "NVL_IDEA_MISSING"} <= codes(result)


def test_correct_claim_id_wrong_meaning_still_does_not_pass():
    sb = absent_address()
    sc = sb["scenes"][0]
    sc["narrative_evidence"]["nodes"][0]["claim_id"] = "c04"
    sc["evidence_basis"]["claim_ids"].append("c04")
    sb["narration"]["segments"][0]["claim_ids"].append("c04")
    beat = sc["narration_visual_lock"]["beats"][0]
    beat["claim_ids"].append("c04")
    beat["anchors"][0]["claim_id"] = "c04"
    result = audit(sb)
    assert "NVL_UNRELATED_CLAIM" in codes(result)


def test_phone_prop_must_be_actual_hero_and_telephone_claim():
    sb = julia_scene(
        "s01", "A phone call came before Wallace arrived.", "c12", [
            anchor("communication", "prop", "phone", "c12")])
    sc = sb["scenes"][0]
    sc["staging"].update({
        "spec": recipe_spec("telephone_desk"),
        "brief": {"primary_subject": "phone"},
        "spec_locked": True})
    assert audit(sb)["passed"]
    sc["staging"]["brief"]["primary_subject"] = "desk"
    assert "NVL_NOT_RENDERED" in codes(audit(sb))


def test_generic_desk_does_not_count_as_phone_call():
    sb = julia_scene(
        "s01", "A phone call came before Wallace arrived.", "c12", [
            anchor("communication", "prop", "desk", "c12")])
    sc = sb["scenes"][0]
    sc["staging"]["spec"] = recipe_spec("telephone_desk")
    sc["staging"]["brief"] = {"primary_subject": "desk"}
    assert "NVL_NOT_RENDERED" in codes(audit(sb))


def test_court_verdict_requires_court_claim_not_an_illustrative_building():
    sb = julia_scene(
        "s04", "The court overturned his conviction.", "c10", [
            anchor("judicial_outcome", "evidence_node", "n_address", "c10")])
    sc = sb["scenes"][0]
    sc["narrative_evidence"]["nodes"][0]["claim_id"] = "c10"
    sc["narrative_evidence"]["nodes"][0]["kind"] = "document"
    assert audit(sb)["passed"]


def test_two_concepts_in_same_sentence_need_two_independent_drawn_anchors():
    sb = julia_scene(
        "s04", "A phone call led to a street that did not exist.", "c05", [
            anchor("nonexistent_address", "evidence_node", "n_address", "c05")])
    assert "NVL_IDEA_MISSING" in codes(audit(sb))
    # Editing the visual function label is not an escape hatch.
    sb["scenes"][0]["narration_visual_lock"]["beats"][0]["anchors"].append(
        anchor("communication", "evidence_node", "n_address", "c05"))
    assert "NVL_UNRELATED_CLAIM" in codes(audit(sb))


def test_every_sentence_in_a_single_segment_requires_own_visual_beat():
    sb = absent_address()
    first = "Menlove Gardens East did not exist."
    second = "But the address was still given."
    sb["narration"]["segments"][0]["text"] = first + " " + second
    assert "NVL_COVERAGE" in codes(audit(sb))
    sb["scenes"][0]["narration_visual_lock"]["beats"].append({
        "quote": second, "claim_ids": ["c05"],
        "anchors": [anchor("physical_detail", "evidence_node", "n_address", "c05")]})
    assert "NVL_UNRELATED_CLAIM" in codes(audit(sb))


def test_exact_spoken_words_must_match_beat_not_case_summary():
    sb = absent_address()
    sb["scenes"][0]["narration_visual_lock"]["beats"][0]["quote"] = (
        "A mysterious phone call changed everything.")
    assert "NVL_QUOTE" in codes(audit(sb))


def test_missing_contract_fails_only_for_new_opted_in_stories():
    sb = absent_address()
    del sb["scenes"][0]["narration_visual_lock"]
    assert "NVL_MISSING" in codes(audit(sb))
    sb["provenance"].pop("narration_visual_lock_required")
    assert audit(sb)["passed"]
    assert not audit(sb)["required"]


def test_readiness_wires_new_gate_before_any_video_render():
    sb = absent_address()
    del sb["scenes"][0]["narration_visual_lock"]
    _, report = production_preflight(sb)
    assert "NVL_MISSING" in {x["code"] for x in report["blocking"]}
    assert report["publication_authorized"] is False
    assert report["narration_visual_lock"]["phase"] == "preflight"


def test_builder_requires_contract_for_every_new_script_not_just_visual_theme():
    from video_engine.story_builder import build
    script = {
        "case_id": "julia-minimal", "title": "Historical case",
        "case": {"title": "Historical case", "event_date": "1931-01-20",
                 "judicial_status_checked_at": "2026-11-23"},
        "sources": [{"source_id": "source", "url": "https://example.org/report",
                     "title": "Report", "publisher": "Archive"}],
        "claims": [{"claim_id": "c1", "text": "A call was received.",
                    "status": "verified_fact", "source_ids": ["source"]}],
        "sentences": [{"text": "A call was received.", "claim_ids": ["c1"]}],
    }
    plan = {"episode_id": "2026-11-23-julia-minimal-01-en",
            "shots": {"s01": {"shot_type": "reconstruction_3d",
                              "recipe": "telephone_desk"}}}
    sb = build(script, plan)
    assert sb["provenance"]["narration_visual_lock_required"] is True
    assert "NVL_MISSING" in codes(audit(sb))
    plan["shots"]["s01"]["narration_visual_lock"] = {
        "beats": [{"quote": "A call was received.", "claim_ids": ["c1"],
                   "anchors": [anchor("communication", "prop", "phone", "c1")]}]}
    sb2 = build(script, plan)
    assert sb2["scenes"][0]["narration_visual_lock"]["beats"][0]["quote"] == (
        "A call was received.")


def test_validation_schema_accepts_exact_lock_structure_and_rejects_wrong_types():
    from jsonschema import Draft202012Validator
    schema = json.loads((ROOT / "video_engine" / "schema" /
                         "storyboard.v1.schema.json").read_text(encoding="utf-8"))
    part = schema["properties"]["scenes"]["items"]["properties"]["narration_visual_lock"]
    valid = absent_address()["scenes"][0]["narration_visual_lock"]
    assert not list(Draft202012Validator(part).iter_errors(valid))
    invalid = deepcopy(valid)
    invalid["beats"][0]["anchors"][0]["function"] = "random_false_purpose"
    assert list(Draft202012Validator(part).iter_errors(invalid))


def test_existing_published_scenes_remain_unchanged_for_legacy_without_flag():
    sb = json.loads(JULIA.read_text(encoding="utf-8"))
    frozen = deepcopy(sb)
    report = audit(sb)
    assert report["required"] is False
    assert sb == frozen


def test_gate_does_not_claim_to_replace_review_of_actual_video():
    assert audit(absent_address())["requires_postrender_visual_review"] is True


def test_real_source_bound_production_cannot_disable_the_visual_lock():
    from video_engine.tests.test_production_contract import sample
    sb = sample()
    old = deepcopy(sb)
    output, report = production_preflight(sb)
    assert sb == old  # never mutate the user's original research
    assert output["provenance"]["narration_visual_lock_required"] is True
    assert "NVL_MISSING" in {x["code"] for x in report["blocking"]}
    assert report["narration_visual_lock"]["required"] is True


def test_explicit_private_test_only_is_not_retroactively_forced():
    sb = json.loads(JULIA.read_text(encoding="utf-8"))
    assert sb["provenance"]["test_only"] is True
    _, report = production_preflight(sb)
    assert report["narration_visual_lock"]["required"] is False


def test_generic_phone_cannot_depict_murder_just_because_case_facts_match():
    sb = julia_scene(
        "s01", "Julia Wallace was murdered.", "c07", [
            anchor("physical_detail", "prop", "phone", "c07")])
    sc = sb["scenes"][0]
    sc["staging"]["spec"] = recipe_spec("telephone_desk")
    sc["staging"]["brief"] = {"primary_subject": "phone"}
    result = audit(sb)
    assert {"NVL_NOT_RENDERED", "NVL_IDEA_MISSING"} <= codes(result)


def test_same_source_backed_prop_is_valid_when_sentence_names_what_it_shows():
    sb = julia_scene(
        "s01", "Wallace arrived at his chess club.", "c12", [
            anchor("physical_detail", "prop", "chess_table", "c12")])
    sc = sb["scenes"][0]
    sc["staging"]["spec"] = recipe_spec("chess_club")
    sc["staging"]["brief"] = {"primary_subject": "chess_table"}
    assert audit(sb)["passed"]
