"""Regression tests: ORYNAX visual quality is not restricted to a legacy 2D house style."""
import json
from pathlib import Path

from video_engine.visual_gate import lint_storyboard
from video_engine.providers.render3d import build_props
from video_engine.providers.base import VideoJob
from video_engine.validate import validate_storyboard

REPO = Path(__file__).resolve().parents[2]
STORYBOARD = REPO / "storyboards" / "2026-11-20-mona-lisa-theft-1911-01-en.json"
ALLOWED_2D = ("illustrated_2d", "ai_illustrated", "painted_2d",
              "noir_2d", "graphic_novel_2d", "stylized_retro_2d", "pixelart_2d", "stickman_2d")


def _storyboard():
    return json.loads(STORYBOARD.read_text(encoding="utf-8"))


def test_mona_lisa_hook_and_style_not_blocked():
    sb = _storyboard()
    assert len(sb["style"]["hook_text"].replace("*", "").split()) <= 9
    assert not [e for e in lint_storyboard(sb) if e["code"] in ("V01", "V02") and e["severity"] == "blocking"]


def test_2d_styles_accepted_by_schema_and_visual_gate():
    sb = _storyboard()
    for style in ALLOWED_2D:
        sb["style"]["render_style"] = style
        validate_storyboard(sb)
        assert not [e for e in lint_storyboard(sb) if e["code"] == "V01" and e["severity"] == "blocking"]


def test_supported_2d_styles_never_route_to_3d():
    sb = _storyboard()
    scene = next(s for s in sb["scenes"] if s["shot_type"] == "reconstruction_3d")
    for style in ALLOWED_2D:
        job = VideoJob(scene_id=scene["scene_id"], prompt="illustrated reconstruction",
                       duration_s=5, extra={"scene": scene, "cast": sb.get("cast", []),
                                           "render_style": style})
        comp, _ = build_props(job)
        assert comp == "Scene2D", (style, comp)


def test_stickman_style_sets_flag_only_for_stickman():
    sb = _storyboard()
    scene = next(s for s in sb["scenes"] if s["shot_type"] == "reconstruction_3d")
    for style, expected in (("stickman_2d", True), ("illustrated_2d", False)):
        job = VideoJob(scene_id=scene["scene_id"], prompt="", duration_s=3,
                       extra={"scene": scene, "cast": sb.get("cast", []), "render_style": style})
        comp, props = build_props(job)
        assert comp == "Scene2D"
        assert bool(props.get("stickman")) is expected


def test_stickman_profiles_are_optional_and_isolated():
    sb = _storyboard()
    scene = next(s for s in sb["scenes"] if s["shot_type"] == "reconstruction_3d")
    for profile in ("clean", "crime_noir", "documentary", "intense"):
        sb["style"].update(render_style="stickman_2d", stickman_profile=profile)
        validate_storyboard(sb)
        job = VideoJob(scene_id=scene["scene_id"], prompt="", duration_s=3,
                       extra={"scene": scene, "cast": sb.get("cast", []),
                              "render_style": "stickman_2d", "stickman_profile": profile})
        comp, props = build_props(job)
        assert comp == "Scene2D"
        assert props["stickman_profile"] == profile
        job.extra["render_style"] = "illustrated_2d"
        _, props = build_props(job)
        assert "stickman_profile" not in props


def test_stickman_profile_default_and_unknown_runtime_value():
    sb = _storyboard()
    scene = next(s for s in sb["scenes"] if s["shot_type"] == "reconstruction_3d")
    job = VideoJob(scene_id=scene["scene_id"], prompt="", duration_s=3,
                   extra={"scene": scene, "cast": sb.get("cast", []),
                          "render_style": "stickman_2d"})
    assert build_props(job)[1]["stickman_profile"] == "clean"
    job.extra["stickman_profile"] = "invalid"
    assert build_props(job)[1]["stickman_profile"] == "clean"


def test_stickman_profiles_do_not_restyle_documentary_boards():
    sb = _storyboard()
    scene = next(s for s in sb["scenes"] if s["shot_type"] == "document")
    job = VideoJob(scene_id=scene["scene_id"], prompt="", duration_s=4,
                   extra={"scene": scene, "cast": sb.get("cast", []),
                          "render_style": "stickman_2d", "stickman_profile": "crime_noir"})
    comp, props = build_props(job)
    assert comp == "Board2D"
    assert "stickman" not in props and "stickman_profile" not in props


def test_reaction_actions_are_registered_in_shared_catalogs():
    from video_engine.actor_director import REACTION_ACTIONS, ACTOR_ACTIONS
    from video_engine.animation_director import WORLD_ACTIONS
    from video_engine.stage_guard import PEOPLE
    from video_engine.narration_visual_lock import ACTION_FUNCTIONS, ACTION_PHRASES
    for action in REACTION_ACTIONS:
        assert action in ACTOR_ACTIONS
        assert action in WORLD_ACTIONS
        assert action in PEOPLE
        assert action in ACTION_FUNCTIONS["physical_detail"]
        assert action in ACTION_PHRASES


def test_voice_gain_matches_dialogue_reference_and_is_bounded(monkeypatch):
    from video_engine import editor
    for measured, expected in ((-30.0, 12.0), (-22.0, 7.0), (-15.0, 0.0),
                               (-8.0, -7.0), (-1.0, -12.0), (None, 0.0)):
        monkeypatch.setattr(editor, "measure_lufs", lambda *a: measured)
        gain, report = editor.voice_gain_db(Path("voice.wav"))
        assert gain == expected
        assert report["voice_gain_db"] == expected
        assert report["estimated_voice_lufs"] == (None if measured is None else measured + expected)


def test_music_gain_is_relative_to_corrected_dialogue(monkeypatch):
    from video_engine import editor
    monkeypatch.setattr(editor, "measure_lufs",
                        lambda path, *a: -22.0 if path.name == "voice.wav" else -20.0)
    gain, report = editor.music_gain_db(Path("voice.wav"), Path("music.wav"))
    assert report["voice_lufs"] == -15.0
    assert gain == -5.0
