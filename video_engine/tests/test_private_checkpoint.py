"""No-render smoke tests for failure artifacts and safe per-scene reuse."""
import json
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch

from video_engine.private_checkpoint import checkpoint
from video_engine.render_resume import prepare
from video_engine.state import RunState


def fake_run(tmp_path):
    rd = tmp_path / "episode"
    rd.mkdir()
    state = RunState(rd)
    plan = SimpleNamespace(scenes=[
        SimpleNamespace(scene_id="s01", duration_s=5),
        SimpleNamespace(scene_id="s02", duration_s=5)])
    sb = {
        "scenes": [{"scene_id": "s01", "visual_prompt": "forest"},
                   {"scene_id": "s02", "visual_prompt": "lake"}],
        "cast": [], "style": {"render_style": "stylized_3d"},
    }
    return rd, state, sb, plan


def test_resume_unchanged_passed_clip_and_only_render_missing(tmp_path):
    rd, state, sb, plan = fake_run(tmp_path)
    first = prepare(state, sb, plan, "render3d", renderer_hash="renderer-1")
    assert first["will_render"] == ["s01", "s02"]
    clip = rd / "clips" / "s01_try1.mp4"
    clip.parent.mkdir()
    clip.write_bytes(b"video-data" * 200)
    state.update_scene("s01", status="passed", clip=str(clip),
                       attempts=1, qa={"passed": True})
    result = prepare(state, sb, plan, "render3d", renderer_hash="renderer-1")
    assert result["reused_passed"] == ["s01"]
    assert result["will_render"] == ["s02"]


def test_changing_only_last_scene_keeps_first_and_invalidates_last(tmp_path):
    rd, state, sb, plan = fake_run(tmp_path)
    prepare(state, sb, plan, "render3d", renderer_hash="renderer-1")
    for sid in ("s01", "s02"):
        clip = rd / "clips" / f"{sid}.mp4"
        clip.parent.mkdir(exist_ok=True)
        clip.write_bytes(b"rendered-sequence-" * 150)
        state.update_scene(sid, status="passed", clip=str(clip),
                           qa={"passed": True}, attempts=1)
    sb["scenes"][1]["visual_prompt"] = "brighter lake with physical moonlight"
    outcome = prepare(state, sb, plan, "render3d", renderer_hash="renderer-1")
    assert outcome["reused_passed"] == ["s01"]
    assert outcome["invalidated"] == ["s02"]
    assert outcome["will_render"] == ["s02"]
    assert state.scene("s02")["attempts"] == 0


def test_missing_clip_or_changed_renderer_never_reuses_a_filename(tmp_path):
    rd, state, sb, plan = fake_run(tmp_path)
    prepare(state, sb, plan, "render3d", renderer_hash="v1")
    state.update_scene("s01", status="passed",
                       clip=str(rd / "clips" / "not-present.mp4"),
                       qa={"passed": True})
    outcome = prepare(state, sb, plan, "render3d", renderer_hash="v1")
    assert "s01" in outcome["will_render"]
    assert state.scene("s01")["status"] == "pending"
    clip = rd / "clips" / "s01.mp4"
    clip.parent.mkdir(exist_ok=True)
    clip.write_bytes(b"some-video-data" * 150)
    state.update_scene("s01", status="passed", clip=str(clip), qa={"passed": True})
    outcome = prepare(state, sb, plan, "render3d", renderer_hash="renderer-v2")
    assert "s01" in outcome["will_render"]


def test_retry_only_failed_scene_without_touching_passed_clips(tmp_path):
    rd, state, sb, plan = fake_run(tmp_path)
    prepare(state, sb, plan, "render3d", renderer_hash="v1")
    clip = rd / "clips" / "s01.mp4"
    clip.parent.mkdir(exist_ok=True)
    clip.write_bytes(b"good-clip" * 200)
    state.update_scene("s01", status="passed", clip=str(clip), qa={"passed": True})
    state.update_scene("s02", status="failed", attempts=2, qa={"passed": False})
    result = prepare(state, sb, plan, "render3d", allow_failed_retry=True,
                     renderer_hash="v1")
    assert result["reused_passed"] == ["s01"]
    assert state.scene("s02")["attempts"] == 0
    assert result["will_render"] == ["s02"]


def test_failed_last_scene_still_produces_private_visual_preview(tmp_path):
    rd, state, _, _ = fake_run(tmp_path)
    p = rd / "clips"
    p.mkdir()
    for sid, okay in (("s01", True), ("s02", False)):
        path = p / f"{sid}.mp4"
        path.write_bytes(b"mock-original-mp4" * 200)
        state.update_scene(sid, status="passed" if okay else "failed",
                           clip=str(path), qa={"passed": okay})
    def pretend_ffmpeg(argv, **kwargs):
        Path(argv[-1]).write_bytes(b"preview-file" * 200)
        return SimpleNamespace(returncode=0, stdout="", stderr="")
    with patch("video_engine.private_checkpoint.subprocess.run",
               side_effect=pretend_ffmpeg) as ffmpeg:
        outcome = checkpoint(rd, tmp_path / "review")
    assert ffmpeg.call_count == 3
    assert outcome["passed"] == ["s01"]
    assert outcome["failed"] == ["s02"]
    assert outcome["has_narration"] is False
    assert outcome["preview_file"] == "PRIVATE_VISUAL_PREVIEW_INCOMPLETE.mp4"
    assert outcome["all_shots_unapproved_file"] == "PRIVATE_ALL_SHOTS_UNAPPROVED.mp4"
    assert (tmp_path / "review" / outcome["all_shots_unapproved_file"]).exists()
    assert (tmp_path / "review" / outcome["preview_file"]).exists()
    assert outcome["publication_authorized"] is False


def test_no_scene_clips_produces_explicit_error_not_false_success(tmp_path):
    rd=tmp_path/"empty"
    rd.mkdir()
    outcome=checkpoint(rd, tmp_path/"review")
    assert not outcome["preview_file"]
    assert outcome["errors"]
    assert (tmp_path/"review"/"PRIVATE_CHECKPOINT.json").exists()


def test_checkpoint_rejects_external_files_from_untrusted_state(tmp_path):
    rd,state,_,_=fake_run(tmp_path)
    outside=tmp_path/"outside.mp4"
    outside.write_bytes(b"not-owned" * 200)
    state.update_scene("s01", status="passed", clip=str(outside),
                       qa={"passed": True})
    report=checkpoint(rd, tmp_path/"review")
    assert "s01" not in report["passed"]
    assert not report["preview_file"]
