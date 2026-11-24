"""Adaptive speech+visual shot timing: zero-cost, no rendering or publishing."""
from copy import deepcopy
from pathlib import Path
from types import SimpleNamespace

import pytest

from video_engine.shot_pacing import choose_shot_pace, reading_floor
from video_engine.retention import story_director, script_report


def episode():
    lines = [
        "The initial phone call sent him elsewhere.",
        "The strange appointment address was never real.",
        "The conviction was overturned months afterwards.",
    ]
    return {
        "timing": "audio_led", "target_duration_s": 45,
        "sources": [{"source_id": "s", "url": "https://example.org/real-source"}],
        "claims": [
            {"claim_id": f"c{i}", "text": line, "status": "verified_fact",
             "source_ids": ["s"]}
            for i, line in enumerate(lines, 1)
        ],
        "narration": {"segments": [
            {"scene_id": "s01", "text": "A short factual opening."},
            {"scene_id": "s02", "text": "The dates matter."},
        ]},
        "scenes": [
            {"scene_id": "s01", "order": 1, "duration_s": 6,
             "shot_type": "reconstruction_3d"},
            {"scene_id": "s02", "order": 2, "duration_s": 6,
             "shot_type": "timeline",
             "narrative_evidence": {"preferred_module": "timeline_build",
                 "nodes": [
                     {"id": f"event{i}", "kind": "event", "claim_id": f"c{i}"}
                     for i in range(1, 4)]}},
        ],
    }


def test_short_and_long_shots_from_same_old_six_second_template():
    sb = episode()
    original = deepcopy(sb)
    short = choose_shot_pace(sb, sb["scenes"][0], [4.58])
    long = choose_shot_pace(sb, sb["scenes"][1], [5.05])
    assert short.duration_s == 5.0
    assert 7.0 <= long.duration_s <= 11.0
    assert long.duration_s > short.duration_s
    assert long.reason == "source_readability"
    assert long.extra_reading_hold_s > 0
    assert sb == original


def test_a_9_second_information_hold_is_allowed_without_9_second_narration():
    sb = episode()
    scene = sb["scenes"][1]
    # A shorter factual display is otherwise readable in less than 9s:
    # the explicit editorial hold is an independent option.
    for claim in sb["claims"]:
        claim["text"] = "The case date was recorded."
    scene["pacing"] = {"min_readable_s": 9.0, "purpose": "visual_explanation"}
    result = choose_shot_pace(sb, scene, [4.0])
    assert result.duration_s >= 9.0
    assert result.reason == "editorial_visual_hold"
    assert result.extra_reading_hold_s > 3
    assert result.spoken_s == 4.0


def test_silent_optional_scene_remains_at_authored_duration():
    sb = episode()
    sc = {"scene_id": "closing", "shot_type": "title_card", "duration_s": 3.2}
    pace = choose_shot_pace(sb, sc, [])
    assert pace.duration_s == 3.2
    assert pace.reason == "silent_authored_duration"


def test_short_atmospheric_scene_is_not_padded_to_six():
    sb = episode()
    result = choose_shot_pace(sb, sb["scenes"][0], [2.85])
    assert result.duration_s == 3.27


def test_real_speech_never_rounds_down_when_voice_ends_on_fractional_centisecond():
    sb = episode()
    shot = choose_shot_pace(sb, sb["scenes"][0], [4.674])
    assert shot.duration_s >= 4.674 + .42
    assert shot.duration_s == 5.1


def test_more_than_fifteen_seconds_requires_editorial_split_not_truncation():
    sb = episode()
    with pytest.raises(ValueError, match="SHOT_DURATION_EXCEEDS_LIMIT"):
        choose_shot_pace(sb, sb["scenes"][0], [16])


def test_unverified_decorative_evidence_text_never_earns_a_long_hold():
    sb = episode()
    sb["claims"][0]["status"] = "unknown"
    sc = {"scene_id": "unknown", "shot_type": "evidence_board",
          "narrative_evidence": {"preferred_module": "call_trace",
                                 "nodes": [{"kind": "communication", "claim_id": "c1",
                                            "label": "Completely fabricated long text " * 12}]}}
    assert reading_floor(sb, sc) == 0.0


def test_audio_led_placeholder_does_not_trigger_impossible_narration_block():
    sb = episode()
    sb["scenes"][0]["duration_s"] = 3.5
    sb["narration"]["segments"][0]["text"] = (
        "A mystery began when a caller gave the authorities a totally "
        "unverifiable street address that sent someone away from home."
    )
    assert "N06" not in {f["code"] for f in story_director(sb)["blocking"]}
    sb["timing"] = "fixed"
    assert "N06" in {f["code"] for f in story_director(sb)["blocking"]}


def test_retention_does_not_penalize_long_documentary_information_scene():
    sb = episode()
    sb["narration"]["segments"][1]["text"] = "This is why the first and second timelines must be read in full, carefully and without a forced cut."
    report = script_report(sb)
    assert not [x for x in report["findings"] if x["code"] == "R05"
                and x.get("scene_id") == "s02"]


def test_generator_audio_led_integration_paces_each_scene_without_video(monkeypatch, tmp_path):
    from video_engine import generator, narration, voice
    sb = episode()
    files = [tmp_path / "first.wav", tmp_path / "second.wav"]
    def fake_segments(_sb, _cfg, work, *_args):
        # Match the real segmenter contract without synthesizing any audio.
        (work / "words.json").write_text("[]", encoding="utf-8")
        return files, "test-voice", "whisper"
    monkeypatch.setattr(narration, "_single_call_segments", fake_segments)
    lengths = {str(files[0]): 4.58, str(files[1]): 5.05}
    monkeypatch.setattr(voice, "audio_duration", lambda p: lengths[str(p)])
    plan = SimpleNamespace(scenes=[
        SimpleNamespace(scene_id="s01", duration_s=6, timeline_s=6),
        SimpleNamespace(scene_id="s02", duration_s=6, timeline_s=6),
    ], video_seconds=12)
    state = SimpleNamespace(
        data={"stages": {"voice": {}}},
        mark_stage=lambda *args, **kwargs: None,
    )
    log = SimpleNamespace(log=lambda *args, **kwargs: None)
    manifest = {}
    generator.audio_led_timing(sb, plan, {"output": {"max_duration_s": 60}},
                               tmp_path, False, log, state, manifest)
    assert plan.scenes[0].duration_s == 5.0
    assert plan.scenes[1].duration_s > 7.0
    assert manifest["timing"]["policy"] == "adaptive_speech_and_visual_readability"
    assert [x["reason"] for x in manifest["timing"]["decisions"]] == [
        "narration", "source_readability"]
    assert manifest["timing"]["total_s"] == plan.video_seconds


def test_total_over_60_secs_is_blocked_before_scene_render(monkeypatch, tmp_path):
    from video_engine import generator, narration, voice
    sb = episode()
    sb["scenes"] = [
        {"scene_id": f"s{i}", "order": i, "duration_s": 6,
         "shot_type": "reconstruction_3d"}
        for i in range(1, 10)]
    sb["narration"] = {"segments": [
        {"scene_id": f"s{i}", "text": "Long factual sentence."}
        for i in range(1, 10)]}
    files = [tmp_path / f"{i}.wav" for i in range(1, 10)]
    def fake_segments(_sb, _cfg, work, *_args):
        # Match the real segmenter contract without synthesizing any audio.
        (work / "words.json").write_text("[]", encoding="utf-8")
        return files, "test-voice", "whisper"
    monkeypatch.setattr(narration, "_single_call_segments", fake_segments)
    monkeypatch.setattr(voice, "audio_duration", lambda _path: 7.1)
    plan = SimpleNamespace(scenes=[
        SimpleNamespace(scene_id=f"s{i}", duration_s=6, timeline_s=6)
        for i in range(1, 10)], video_seconds=54)
    state = SimpleNamespace(data={"stages": {"voice": {}}},
                            mark_stage=lambda *a, **kw: None)
    log = SimpleNamespace(log=lambda *a, **kw: None)
    with pytest.raises(RuntimeError, match="SHOT_PACING_EXCEEDS_TOTAL"):
        generator.audio_led_timing(sb, plan, {"output": {"max_duration_s": 60}},
                                   tmp_path, False, log, state, {})
