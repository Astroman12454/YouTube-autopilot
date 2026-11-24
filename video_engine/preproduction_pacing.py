"""No-credit pacing forecast before generating a fresh ORYNAX voice.

The earlier Julia test spent a voice call only to discover a 70.18s cut.
An observed 15-scene recording now provides per-shot empirical rates.
This does NOT predict the exact future TTS duration; actual WAV + verified
Whisper timing remain hard blockers. It catches plans exceeding the configured technical limit
BEFORE the next charge using REAL scene narration + sourced reading holds.
"""
from __future__ import annotations

import json
from pathlib import Path

from .shot_pacing import _words, choose_shot_pace

REPO = Path(__file__).resolve().parents[1]


def benchmark(sb: dict) -> dict:
    reference = (sb.get("provenance") or {}).get("speech_benchmark_ref")
    if not reference:
        return {"required": False, "ready_for_voice": True,
                "blocking": [], "review": []}
    result = {"required": True, "ready_for_voice": False,
              "blocking": [], "review": [], "scenes": [],
              "voice_credits_spent": False, "media_render_started": False}
    try:
        path = (REPO / str(reference)).resolve()
        if (not str(reference).startswith("preproduction/")
                or not path.is_relative_to(REPO / "preproduction")):
            raise ValueError("benchmark source must be in the repository's preproduction directory")
        doc = json.loads(path.read_text(encoding="utf-8"))
        if (doc.get("version") != 1 or not isinstance(doc.get("scenes"), list)):
            raise ValueError("unsupported empirical voice benchmark")
        rates = {s["scene_id"]: s for s in doc["scenes"]}
        multiplier = float(doc.get("safety_multiplier") or 1.10)
        from .config import load_config
        limit = float(load_config()["output"]["max_duration_s"])
        if not 1.0 <= multiplier <= 1.35 or limit < 25:
            raise ValueError("invalid benchmark safety/maximum policy")
        by_scene = {}
        for seg in (sb.get("narration") or {}).get("segments") or []:
            by_scene.setdefault(seg.get("scene_id"), []).append(seg)
        expected_total = stressed_total = 0.
        for sc in sorted(sb.get("scenes") or [],key=lambda x:x["order"]):
            sid=sc["scene_id"]
            baseline=rates.get(sid)
            phrases=by_scene.get(sid) or []
            if (not baseline or not phrases or
                    float(baseline.get("original_words") or 0) <= 0
                    or float(baseline.get("spoken_s") or 0) <= 0):
                raise ValueError(f"missing observed voice rate for {sid}")
            words=sum(_words(s.get("text")) for s in phrases)
            if words < 1:
                raise ValueError(f"scene {sid} has no spoken text")
            empirical=float(baseline["spoken_s"])*words/float(baseline["original_words"])
            expected=choose_shot_pace(sb,sc,[empirical]).duration_s
            stress=choose_shot_pace(sb,sc,[empirical*multiplier]).duration_s
            expected_total+=expected
            stressed_total+=stress
            result["scenes"].append({
                "scene_id":sid,"new_words":words,
                "observed_spoken_seconds_per_word":round(
                    float(baseline["spoken_s"])/float(baseline["original_words"]),4),
                "expected_duration_s":expected,
                "safety_duration_s":stress})
        result.update({
            "source_run_id":doc.get("source_run_id"),
            "observed_multiplier":multiplier,
            "max_video_s":limit,
            "estimated_total_s":round(expected_total,2),
            "safety_total_s":round(stressed_total,2),
            "remaining_margin_s":round(limit-stressed_total,2),
            "ready_for_voice":stressed_total<=limit})
        if stressed_total>limit:
            result["blocking"].append({
                "code":"VOICE_PACING_FORECAST_OVER_LIMIT",
                "scene_id":"episode",
                "detail":f"Estimated safety voice+evidence edit {stressed_total:.2f}s exceeds {limit:.0f}s",
                "fix":"Split into coherent episodes if necessary; preserve verified information and natural speech."})
        else:
            result["review"].append({
                "code":"VOICE_FORECAST_NOT_GUARANTEE","scene_id":"episode",
                "detail":f"Actual speech and reading time may vary; allow natural timing up to {limit:.0f}s."})
    except (OSError, ValueError, TypeError, KeyError, IndexError) as exc:
        result["blocking"].append({
            "code":"VOICE_PACING_FORECAST_INVALID","scene_id":"episode",
            "detail":str(exc)[:240],"fix":"Repair empirical timing sample; never bypass before TTS."})
    return result
