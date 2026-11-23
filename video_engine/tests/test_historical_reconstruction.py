"""Historical visual safety, distance explanation and non-fake communication.

Pure tests: no video rendering, voice APIs, external accounts or publication.
"""
from copy import deepcopy
import json
from pathlib import Path

from video_engine.historical_reconstruction import audit
from video_engine.evidence_narrative_design import (
    compile_render_payload, source_says_street_nonexistent,
)

ROOT = Path(__file__).resolve().parents[2]
JULIA = ROOT / "storyboards" / "2026-11-23-julia-wallace-telephone-01-en.json"


def story():
    return json.loads(JULIA.read_text(encoding="utf-8"))


def codes(report, key="blocking"):
    return {f["code"] for f in report[key]}


def test_julia_wallace_case_has_real_period_sets_but_needs_visual_variety():
    sb = story()
    original = deepcopy(sb)
    report = audit(sb)
    assert original == sb
    assert report["period_year"] == 1931
    assert report["nonexistent_places"] == ["menlove gardens east"]
    assert report["ready_for_history"] is True
    assert "HISTORY_CAMERA_VARIETY" in codes(report, "review")
    assert "HISTORY_DISTANCE_EXPLANATION" in codes(report, "review")


def test_street_nonexistence_must_come_from_claim_text_not_an_edited_label():
    sb = story()
    document = next(s for s in sb["scenes"] if s["scene_id"] == "s04")
    first = compile_render_payload(sb, document)
    assert first["render_ready"]
    assert first["nodes"][0]["meta"]["address_status"] == "nonexistent"
    assert "There was no Menlove Gardens East" in first["nodes"][0]["label"]
    document["narrative_evidence"]["nodes"][0]["label"] = "Fake dramatic allegation"
    second = compile_render_payload(sb, document)
    assert second["nodes"] == first["nodes"]
    assert source_says_street_nonexistent("There was no Menlove Gardens East in Liverpool.")
    assert not source_says_street_nonexistent("The address was 25 Menlove Gardens East.")


def test_claimless_or_unverified_street_claim_never_produces_special_stamp():
    sb = story()
    for claim in sb["claims"]:
        if claim["claim_id"] == "c05":
            claim["text"] = "The appointment had a street address."
    doc = next(s for s in sb["scenes"] if s["scene_id"] == "s04")
    result = compile_render_payload(sb, doc)
    assert result["render_ready"]
    assert "address_status" not in result["nodes"][0]["meta"]


def test_nonexistent_street_never_gets_a_real_map_pin():
    sb = story()
    sb["scenes"].append({
        "scene_id": "synthetic_map", "shot_type": "map",
        "board": {"points": [{"name": "25 Menlove Gardens East"}]},
        "narrative_evidence": {"preferred_module": "map_route", "nodes": [
            {"kind": "place", "meta": {
                "place_label": "25 Menlove Gardens East", "location_approved": True}}]},
    })
    out = audit(sb)
    assert "HISTORY_NONEXISTENT_PIN" in codes(out)
    assert not out["ready_for_history"]


def test_1931_scene_rejects_modern_phones_and_later_period_kiosks():
    sb = story()
    first = sb["scenes"][0]
    first["staging"]["spec"] = {"items": [
        {"type": "smartphone"}, {"type": "k6_red_telephone_kiosk"}]}
    result = audit(sb)
    issue = next(i for i in result["blocking"] if i["code"] == "HISTORY_ANACHRONISM")
    assert "smartphone" in issue["detail"]
    assert "k6_red_telephone_kiosk" in issue["detail"]
    assert issue["scene_id"] == "s01"


def test_modern_retrospective_can_explicitly_use_modern_gear():
    sb = story()
    first = sb["scenes"][0]
    first["staging"]["period_context"] = "retrospective"
    first["staging"]["spec"] = {"items": [{"type": "smartphone"}]}
    assert "HISTORY_ANACHRONISM" not in codes(audit(sb))


def test_all_historical_telephones_are_documented_not_implicitly_recorded():
    src = (ROOT / "video_engine" / "render3d" / "src" /
           "NarrativeEvidence.tsx").read_text(encoding="utf-8")
    call = src.split("export const CallTrace:React.FC<Props>=")[1].split(
        "export const ObjectReveal:React.FC<Props>=")[0]
    assert "DOCUMENTED TELEPHONE CALL" in call
    assert "NO AUDIO RECREATION" in call
    assert 'text={"RECORDED "+chan}' not in call
    doc = src.split("export const DocumentReveal:React.FC<Props>=")[1].split(
        "export const CallTrace:React.FC<Props>=")[0]
    assert "STREET DID NOT EXIST" in doc
    assert "n.meta?.address_status" in doc
    assert "label.slice(0," not in doc
    assert "opacity:reveal" in doc


def test_historical_ready_is_integrated_into_no_render_production_preflight():
    src = (ROOT / "video_engine" / "production_readiness.py").read_text(encoding="utf-8")
    assert 'history = audit_history(output)' in src
    assert 'issues.extend(history["blocking"])' in src
    assert '"historical_reconstruction":history' in src
