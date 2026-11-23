"""Use a measured prior narration to avoid another 70-second false START.

All checks use only source-text and previous observed timings: no voice,
Remotion, network access, payments or social publication.
"""
from copy import deepcopy
import json
from pathlib import Path

from video_engine.preproduction_gate import check
from video_engine.preproduction_pacing import benchmark

SB = Path(__file__).resolve().parents[2] / "storyboards" / "2026-11-24-julia-wallace-audio-led-preflight-en.json"


def script():
    return json.loads(SB.read_text(encoding="utf-8"))


def test_real_voice_benchmark_would_not_approve_original_120_word_script():
    sb=script()
    for seg in sb["narration"]["segments"]:
        seg["text"] += " The historical investigation continued with several further documented details."
    r=benchmark(sb)
    assert not r["ready_for_voice"]
    assert r["safety_total_s"] > 60
    assert {f["code"] for f in r["blocking"]} == {"VOICE_PACING_FORECAST_OVER_LIMIT"}


def test_revised_script_fits_real_empirical_reading_budget_with_10pct_slack():
    sb=script()
    original=deepcopy(sb)
    r=benchmark(sb)
    assert sb==original
    assert r["required"] and r["ready_for_voice"],r
    assert not r["blocking"]
    assert r["estimated_total_s"] < 60
    assert r["safety_total_s"] <= 60
    assert r["remaining_margin_s"] > 1
    assert r["source_run_id"] == 45289948410
    assert len(r["scenes"]) == 15
    assert r["voice_credits_spent"] is False
    assert r["media_render_started"] is False


def test_script_first_gate_includes_pacing_and_does_not_approve_render():
    r=check(script())
    assert r["status"]=="READY_FOR_OWNER_REVIEW",r["blocking"]
    assert r["speech_pacing_preflight"]["ready_for_voice"] is True
    assert r["start_authorized"] is False
    assert r["publish_authorized"] is False


def test_corrupt_or_missing_empirical_sample_fails_closed():
    sb=script()
    sb["provenance"]["speech_benchmark_ref"]="preproduction/does-not-exist.json"
    r=benchmark(sb)
    assert not r["ready_for_voice"]
    assert {f["code"] for f in r["blocking"]} == {"VOICE_PACING_FORECAST_INVALID"}


def test_different_storyboard_scene_structure_cannot_reuse_foreign_sample():
    sb=script()
    sb["scenes"][0]["scene_id"]="different_voice_segment"
    r=benchmark(sb)
    assert not r["ready_for_voice"]
    assert {f["code"] for f in r["blocking"]} == {"VOICE_PACING_FORECAST_INVALID"}
