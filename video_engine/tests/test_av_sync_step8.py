"""Step 8: frame-accurate editorial SFX and transition regressions.

A cue is only valid when the underlying frame visibly changes. These tests
require no video renders, AI calls, credentials or external paid services.
"""
from copy import deepcopy
import math
import wave

import numpy as np

from video_engine import evidence_motion, sfx


def board(family, **kwargs):
    return {"scene_id": "c1", "shot_type": kwargs.pop("shot_type", "evidence_board"),
            "board": {"evidence_family": family, **kwargs}}


def test_board_variable_cadence_follows_renderer_formula():
    for duration, count in ((1.0, 2), (2.2, 3), (4.6, 7), (6.0, 4)):
        sc = board("evidence_board", items=[{"type": "note", "text": str(i)}
                                            for i in range(count)])
        original = deepcopy(sc)
        events = evidence_motion.cues(sc, duration)
        frames = round(duration * 30)
        gap = max(7, min(15, frames // max(5, count + 3)))
        assert [e["frame"] for e in events if e["sound"] == "paper"] == [
            5 + i * gap for i in range(count) if 5 + i * gap < frames
        ]
        assert [e["frame"] for e in events if e["sound"] == "pin"] == [
            7 + i * gap for i in range(count) if 7 + i * gap < frames
        ]
        assert sc == original
        assert all(0 <= e["frame"] < frames for e in events)


def test_stamps_are_audible_once_when_they_appear():
    scene = board("evidence_board", items=[
        {"type": "document", "text": "Case file"}, {"type": "stamp", "text": "CONFIRMED"},
        {"type": "note", "text": "Witness"}
    ])
    events = evidence_motion.cues(scene, 4.0)
    stamps = [e for e in events if e["sound"] == "stamp"]
    assert len(stamps) == 1 and stamps[0]["frame"] == 20
    assert not any(e["sound"] == "paper" and e["frame"] == 20 for e in events)


def test_case_file_filters_empty_lines_and_limits_audio_to_visible_seven():
    data = ["A", "", "B", None, "C", "D", "E", "F", "G", "INVISIBLE"]
    sc = board("case_file", shot_type="document", lines=data)
    cues = evidence_motion.cues(sc, 5.0)
    assert [ev["frame"] for ev in cues if ev["sound"] == "pin"] == [
        10, 18, 26, 34, 42, 50, 58
    ]


def test_casefile_keyboard_only_matches_visible_filtered_character_stream():
    lines = ["DNA", "", "CASE", "TWO", "THREE", "FOUR", "FIVE", "SIX", "UNSEEN"]
    sc = board("case_file", shot_type="document", lines=lines, type_reveal=True)
    original = deepcopy(sc)
    events = sfx.effects_for_scene(sc, 5.0)
    shown = [x for x in lines if x][:7]
    expected = sfx.typing_key_cues(shown, 5.0)
    assert len(events) == len(expected) + 1  # opening folder sound
    actual_clicks = [at for at, _ in events if at > 0]
    assert actual_clicks == [at for at, _ in expected]
    assert sc == original


def test_too_long_to_type_does_not_emit_phantom_keys():
    long = ["F" * 150]
    sc = board("case_file", shot_type="document", lines=long, type_reveal=True)
    assert sfx.typing_key_cues(long, 4.0) == []
    assert [e["sound"] for e in evidence_motion.cues(sc, 4.0)] == ["paper", "pin"]
    # Only folder and line movement have a sound when typewriter is disabled.
    assert len(sfx.effects_for_scene(sc, 4.0)) == 2


def test_newspaper_lines_from_items_and_blanks_are_audible_when_visible():
    sc = board("archive_newspaper", shot_type="document", items=[
        {"text": "Verified"}, {"text": ""}, {"text": "Printed"},
        {"text": "Third"}])
    events = evidence_motion.cues(sc, 3.0)
    assert [e["frame"] for e in events if e["sound"] == "paper"] == [0, 6, 15, 24]


def test_generic_document_typewriter_does_not_emit_a_static_wall_of_keys():
    sc = {"shot_type": "document", "board": {
        "type_reveal": True, "lines": ["A" * 160]}}
    assert sfx.effects_for_scene(sc, 3.0) == []


def test_explicit_whoosh_reaches_cut_and_does_not_bleed_after_it(tmp_path):
    # No clip rendering: inspect exact stereo PCM sample ranges.
    two = [
        ({"shot_type": "document", "board": {"lines": ["A"]}, "sfx": []}, 0.0, 2.2),
        ({"shot_type": "document", "board": {"lines": ["B"]}, "sfx": [],
          "audio_transition": "whoosh"}, 2.2, 1.8)
    ]
    yes = tmp_path / "whoosh.wav"
    no = tmp_path / "dry.wav"
    sfx.build_sfx_track(two, 4.0, yes)
    dry = deepcopy(two)
    dry[1][0].pop("audio_transition")
    sfx.build_sfx_track(dry, 4.0, no)

    def read(path):
        with wave.open(str(path), "rb") as wf:
            assert wf.getnchannels() == 2 and wf.getframerate() == sfx.SR
            return np.frombuffer(wf.readframes(wf.getnframes()), dtype=np.int16).reshape(-1, 2)

    a, b = read(yes), read(no)
    cut = round(2.2 * sfx.SR)
    assert np.max(np.abs(a[cut-1500:cut].astype(np.int32) -
                             b[cut-1500:cut].astype(np.int32))) > 0
    assert np.array_equal(a[cut:], b[cut:])
    assert np.max(np.abs(a[:round(1.7*sfx.SR)].astype(np.int32) -
                             b[:round(1.7*sfx.SR)].astype(np.int32))) == 0


def test_render_source_still_uses_the_same_frame_formulas():
    from pathlib import Path
    src = Path(__file__).resolve().parents[1] / "render3d" / "src"
    board = (src / "Board2D.tsx").read_text(encoding="utf8")
    file = (src / "EvidenceCaseFile.tsx").read_text(encoding="utf8")
    news = (src / "EvidenceSpecials.tsx").read_text(encoding="utf8")
    assert "Math.floor(durationInFrames / Math.max(5, items.length + 3))" in board
    assert "frame: frame - 5 - i * revealGap" in board
    assert "const lines = (props.shot_type === \"document\"" in file
    assert "filter(Boolean).slice(0, 7)" in file
    assert "frame:frame-10-i*8" in file
    assert "frame:f-6-i*9" in news


def test_paid_true_crime_requires_speech_verified_audio_alignment():
    import pytest
    from video_engine.narration import require_verified_alignment

    sb = {"content_profile": "true_crime",
          "provenance": {"asset_preflight_required": True},
          "scenes": [{"scene_id": f"s{i}"} for i in range(1, 10)]}
    with pytest.raises(RuntimeError, match="VOICE_ALIGNMENT_UNVERIFIED"):
        require_verified_alignment(sb, "proportional", 0, 100)
    with pytest.raises(RuntimeError, match="VOICE_ALIGNMENT_UNVERIFIED"):
        require_verified_alignment(sb, "whisper", 65, 100)
    require_verified_alignment(sb, "whisper", 85, 100)


def test_noninvestigative_short_preserves_optional_alignment_fallback():
    from video_engine.narration import require_verified_alignment
    sb = {"content_profile": "general_history",
          "provenance": {"asset_preflight_required": True},
          "scenes": [{} for _ in range(9)]}
    require_verified_alignment(sb, "proportional", 0, 100)
    sb["content_profile"] = "true_crime"
    sb["scenes"] = [{} for _ in range(3)]
    require_verified_alignment(sb, "proportional", 0, 100)
