"""ERYNAX new-case documentary preflight: source-gated, zero-cost, not publishable."""
import json
from pathlib import Path

from video_engine import evidence_scenes
from video_engine.evidence_narrative_design import compile_render_payload
from video_engine.retention import story_director
from video_engine.scene_catalog import preflight
from video_engine.validate import validate_storyboard
from video_engine.visual_gate import blocking, lint_storyboard

ROOT=Path(__file__).resolve().parents[2]
SB_PATH=ROOT/"storyboards"/"2026-11-23-julia-wallace-telephone-01-en.json"


def load():
    return json.loads(SB_PATH.read_text(encoding="utf-8"))


def test_historical_factual_constraints_and_no_publish():
    sb=load()
    assert validate_storyboard(sb)==[]
    assert sb["case"]["judicial_status"]=="unsolved"
    assert sb["provenance"]["publication_allowed"] is False
    assert sb["provenance"]["test_only"] is True
    assert sb["target_duration_s"]==40
    assert sum(s["duration_s"] for s in sb["scenes"])==40
    assert sb["case"]["judicial_status_source_ids"]
    assert len(sb["sources"])>=2
    assert sb["style"]["violence_level"]=="none"
    assert sb["cast"]==[]
    assert all(s["visual_prompt"] and s["evidence_basis"]["claim_ids"]
               for s in sb["scenes"])


def test_four_real_new_evidence_animations_source_validated():
    sb=load()
    expected={"s03":"call_trace","s04":"document_reveal",
              "s07":"timeline_build","s08":"unsolved_questions"}
    for sc in sb["scenes"]:
        if sc["scene_id"] not in expected:
            assert sc.get("narrative_evidence") is None
            continue
        report=compile_render_payload(sb,sc)
        assert report["render_ready"],(sc["scene_id"],report)
        assert report["module"]==expected[sc["scene_id"]]
        assert report["nodes"]
        assert report["disclosure"].startswith("ILLUSTRATIVE")
    evidence_scenes.direct_evidence(sb)
    for sc in sb["scenes"]:
        if sc["scene_id"] in expected:
            assert sc["board"]["narrative_v2"]["module"]==expected[sc["scene_id"]]
            assert not sc["board"].get("links")


def test_no_reused_dark_office_or_unsupported_historic_props():
    sb=load()
    cooked,notes,warnings=preflight(sb)
    planned={sc["scene_id"]:sc for sc in cooked["scenes"]}
    expect={"s01":"telephone_desk","s02":"chess_club",
            "s05":"period_parlor","s06":"historic_street"}
    for sid,recipe in expect.items():
        st=planned[sid]["staging"]
        assert st["setting"]=="generated",(sid,st)
        assert st["recipe_id"]==recipe,(sid,st)
        assert st["spec_locked"] is True
        assert len(st["spec"]["items"])>=2
        assert all(it.get("type") for it in st["spec"]["items"])
    assert not any(w.startswith("BLOCKING") for w in warnings),warnings


def test_story_direction_and_visual_gate_before_credit_spend():
    sb=load()
    narrator=story_director(sb)
    assert narrator["ready_for_render"],narrator
    assert narrator["hook_type"]=="factual_conflict"
    issues=blocking(lint_storyboard(sb))
    assert not issues,issues
    assert len(sb["narration"]["segments"])==8
    assert all(8 <= len(seg["text"].split()) <= 16
               for seg in sb["narration"]["segments"])
