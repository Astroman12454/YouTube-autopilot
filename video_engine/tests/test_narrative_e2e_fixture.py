"""No-credit preflight for a source-anchored full-documentary E2E test.

The actual 25-second MP4 is assembled in the independent GitHub Actions
preview workflow with offline speech and Remotion, never released.
"""
import json
from pathlib import Path

from video_engine.evidence_narrative_design import compile_render_payload
from video_engine.retention import story_director
from video_engine.validate import validate_storyboard
from video_engine.evidence_scenes import direct_evidence
from video_engine.scene_catalog import preflight
from video_engine.visual_gate import lint_storyboard, blocking

FIXTURE=Path(__file__).parent/"fixtures"/"narrative_e2e_hinterkaifeck.json"


def load():
    return json.loads(FIXTURE.read_text(encoding="utf-8"))


def test_complete_sourced_short_is_schema_valid_without_auto_publish():
    sb=load()
    assert validate_storyboard(sb) == []
    assert sb["provenance"]["test_only"] is True
    assert sb["provenance"]["publication_allowed"] is False
    assert sb["target_duration_s"] == sum(s["duration_s"] for s in sb["scenes"]) == 25
    assert len(sb["narration"]["segments"]) == len(sb["scenes"]) == 5


def test_source_first_timeline_and_unsolved_ending_compiled_without_legacy_links():
    sb=load()
    for scene, module in ((sb["scenes"][1],"timeline_build"),
                          (sb["scenes"][-1],"unsolved_questions")):
        plan=compile_render_payload(sb,scene)
        assert plan["render_ready"] is True, plan
        assert plan["module"] == module
        assert plan["nodes"]
        assert all(n["claim_id"] in {c.get("claim_id") or c.get("id") for c in sb["claims"]}
                   for n in plan["nodes"])
    direct_evidence(sb)
    assert sb["scenes"][1]["board"]["narrative_v2"]["module"] == "timeline_build"
    assert sb["scenes"][-1]["board"]["narrative_v2"]["module"] == "unsolved_questions"
    assert not sb["scenes"][1]["board"].get("links")


def test_no_brand_before_hook_and_no_preflight_blockers():
    sb=load()
    report=story_director(sb)
    assert report["ready_for_render"], report["blocking"]
    assert report["hook_type"] == "factual_conflict"
    lint=lint_storyboard(sb)
    assert not blocking(lint), blocking(lint)
    out, notes, warnings=preflight(sb)
    assert not any(x.startswith("BLOCKING") for x in warnings), (notes,warnings)
    assert all("narrative_evidence" in out["scenes"][i] for i in (1,4))
