import copy
import json
import os
from pathlib import Path

import pytest

from video_engine.budget import Budget, BudgetExceeded
from video_engine.config import ENGINE_DIR, load_config
from video_engine.planner import build_plan
from video_engine.providers import get_provider
from video_engine.state import RunState
from video_engine.validate import StoryboardError, validate_storyboard

EXAMPLE = ENGINE_DIR / "schema" / "examples" / "storyboard.example.json"


@pytest.fixture
def sb():
    return json.loads(EXAMPLE.read_text(encoding="utf-8"))


def test_example_is_valid(sb):
    assert validate_storyboard(sb) == []


def test_rejects_bad_duration_sum(sb):
    bad = copy.deepcopy(sb)
    bad["scenes"][0]["duration_s"] = 15
    with pytest.raises(StoryboardError):
        validate_storyboard(bad)


def test_rejects_music_without_license(sb):
    bad = copy.deepcopy(sb)
    bad["audio"]["music"] = {"enabled": True, "track_id": "x", "license_ref": None}
    with pytest.raises(StoryboardError):
        validate_storyboard(bad)


def test_rejects_segment_for_unknown_scene(sb):
    bad = copy.deepcopy(sb)
    bad["narration"]["segments"].append({"scene_id": "zzz", "text": "hola"})
    with pytest.raises(StoryboardError):
        validate_storyboard(bad)


def test_veo_plan_snaps_and_estimates(sb, monkeypatch):
    monkeypatch.setenv("GEMINI_API_KEY", "dummy-not-used")
    cfg = load_config()
    sb["scenes"][0]["duration_s"] = 7
    plan = build_plan(sb, get_provider("veo-3.1-lite", cfg), cfg)
    assert plan.scenes[0].duration_s == 8
    assert plan.est_video_usd == pytest.approx(40 * 0.05)
    assert plan.est_total_with_retries_usd > plan.est_total_usd
    assert any("ajustada" in w for w in plan.warnings)


def test_plan_respects_lowest_limit(sb, monkeypatch):
    monkeypatch.setenv("GEMINI_API_KEY", "dummy-not-used")
    cfg = load_config()
    plan = build_plan(sb, get_provider("veo-3.1-lite", cfg), cfg, max_budget_override=1.0)
    assert plan.limit_usd == 1.0
    assert not plan.within_budget


def test_budget_blocks_overspend():
    b = Budget(1.0)
    b.reserve(0.6, "a")
    with pytest.raises(BudgetExceeded):
        b.reserve(0.5, "b")


def test_state_persists(tmp_path):
    st = RunState(tmp_path)
    st.update_scene("s01", status="passed", clip="x.mp4")
    st.add_spend("s01", 0.4)
    again = RunState(tmp_path)
    assert again.scene("s01")["status"] == "passed"
    assert again.spent == 0.4


@pytest.mark.slow
def test_mock_run_regenerates_only_failed_scene(tmp_path, monkeypatch):
    from video_engine.generator import run

    monkeypatch.setenv("MOCK_FAIL_SCENES", "s03:1")
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    m = run(str(EXAMPLE), "mock", str(tmp_path), None, use_whisper=False, allow_voice_fallback=True, plan_only=False)
    attempts = {s["scene_id"]: s["attempts"] for s in m["scenes"]}
    assert m["status"] == "succeeded"
    assert attempts["s03"] == 2
    assert all(v == 1 for k, v in attempts.items() if k != "s03")
    assert m["video"]["width"] == 1080 and m["video"]["height"] == 1920
    assert m["ready_for_publish"] is False  # mock nunca es publicable
    assert Path(m["video"]["path"]).exists()


def test_align_handles_extra_recognized_words():
    from video_engine.subtitles import align

    script = "El aire no se siente húmedo".split()
    rec = [(0.0, 0.2, "El"), (0.2, 0.4, "aire"), (0.4, 0.5, "eh"), (0.5, 0.6, "no"),
           (0.6, 0.7, "se"), (0.7, 0.9, "siente"), (0.9, 1.2, "humedo")]
    out = align(script, rec)
    assert [w for _, _, w in out] == script
    assert out[0][0] == 0.0 and out[2][0] == 0.5
    assert all(out[i][0] <= out[i + 1][0] for i in range(len(out) - 1))


def test_extra_speech_detects_read_instructions():
    from video_engine.subtitles import extra_speech

    script = "Antes de verlo el bosque ya anuncia su presencia".split()
    rec = [(0, 0, w) for w in ("Narrador de documental de naturaleza en español " + " ".join(script)).split()]
    out = extra_speech(script, rec)
    assert out["leading_words"] == 6
    clean = extra_speech(script, [(0, 0, w) for w in script])
    assert clean["leading_words"] == 0 and clean["trailing_words"] == 0
