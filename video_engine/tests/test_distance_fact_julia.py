"""A real 1931 400-yard clue, shown as a diagram not a fake map.

No TTS, media render, paid services or video publication.
"""
from copy import deepcopy
import json
from pathlib import Path

from video_engine.evidence_narrative_design import compile_render_payload, design_plan
from video_engine.evidence_motion import cues
from video_engine.narration_visual_lock import audit
from video_engine.narration_choreography import apply

ROOT = Path(__file__).resolve().parents[2]
SB = ROOT / "storyboards" / "2026-11-23-julia-wallace-telephone-01-en.json"


def specimen():
    sb = json.loads(SB.read_text(encoding="utf-8"))
    sc = deepcopy(next(s for s in sb["scenes"] if s["scene_id"] == "s06"))
    sc["shot_type"] = "evidence_board"
    sc["board"]["items"] = [] if isinstance(sc.get("board"), dict) else []
    sc["narrative_evidence"] = {
        "objective": "locate", "idea": "Show the documented call-box distance without claiming a real route.",
        "preferred_module": "distance_fact", "nodes": [
            {"id": "n_distance", "kind": "statement", "claim_id": "c08",
             "label": "about 400 yards", "meta": {"source_label": "Historical accounts"}}],
        "relations": [], "takeaway_claim_id": "c08",
    }
    sentence = "The booth was about four hundred yards from Wallace's home."
    sc["narration_visual_lock"] = {"beats": [{
        "quote": sentence, "claim_ids": ["c08"], "anchors": [{
            "function": "spatial_fact", "kind": "evidence_node",
            "id": "n_distance", "claim_id": "c08",
            "trigger": "four hundred yards"}]}]}
    sb["narration"]["segments"] = [{
        "scene_id": "s06", "text": sentence, "claim_ids": ["c08"]}]
    sb["scenes"] = [sc]
    sb["provenance"]["narration_visual_lock_required"] = True
    return sb, sc


def test_documented_julia_distance_creates_real_non_map_renderer_module():
    sb, scene = specimen()
    selection = design_plan(sb, scene)
    assert selection["module"] == "distance_fact", selection
    payload = compile_render_payload(sb, scene)
    assert payload["render_ready"], payload
    assert payload["draw_route"] is False
    assert payload["relations"] == []
    assert payload["nodes"][0]["meta"]["distance_label"] == "ABOUT 400 YARDS"
    assert payload["nodes"][0]["meta"]["from_label"] == "WALLACE HOME"
    assert payload["nodes"][0]["meta"]["to_label"] == "PUBLIC TELEPHONE BOX"
    assert payload["nodes"][0]["label"] == sb["claims"][7]["text"]


def test_nonexistent_address_cannot_be_measured_to_an_invented_map_point():
    sb, scene = specimen()
    scene["narrative_evidence"]["nodes"][0]["claim_id"] = "c05"
    assert not compile_render_payload(sb, scene)["render_ready"]


def test_distance_graphic_requires_claim_stating_measurement_not_prompt_text():
    sb, scene = specimen()
    claim = next(c for c in sb["claims"] if c["claim_id"] == "c08")
    claim["text"] = "Police traced the call to a public telephone box near the Wallace home."
    assert not compile_render_payload(sb, scene)["render_ready"]


def test_speech_locked_distance_reveals_on_real_word_and_same_frame_pin():
    sb, scene = specimen()
    scene["board"] = {
        "evidence_family": "narrative_v2",
        "narrative_v2": compile_render_payload(sb, scene)}
    assert audit(sb, phase="delivered")["passed"]
    words = {"s06": [(.10,"The"),(.3,"booth"),(.51,"was"),(.64,"about"),
                    (1.50,"four"),(1.7,"hundred"),(1.89,"yards"),
                    (2.12,"from"),(2.3,"Wallace's"),(2.62,"home")]}
    result = apply(sb, words, {"s06": 5.3}, alignment_method="whisper",
                   confirmed_by_scene={"s06": set(range(10))})
    assert result["ready_for_render"], result
    frame = round((1.50+.12)*30)
    assert scene["board"]["narrative_v2"]["narration_cues"][0]["frame"] == frame
    assert frame in [e["frame"] for e in cues(scene,5.3)]
    assert {e["sound"] for e in cues(scene,5.3)} == {"pin"}


def test_renderer_has_large_distance_but_no_geo_fake_route():
    src = (ROOT / "video_engine/render3d/src/NarrativeEvidence.tsx").read_text()
    section = src.split("export const DistanceFact:React.FC<Props>")[1].split(
        "export const DocumentReveal:React.FC<Props>")[0]
    assert 'n.meta?.distance_label' in section
    assert 'NOT TO SCALE' in section and 'NOT A VERIFIED ROUTE' in section
    assert 'nodeRevealFrame(data,n,marks[1])' in section
    assert "latitude" not in section.lower() and "longitude" not in section.lower()
