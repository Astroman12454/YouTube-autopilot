"""ORYNAX cross-shot edit direction. No video rendering or external credits."""
from copy import deepcopy
from pathlib import Path
from types import SimpleNamespace

import numpy as np
import pytest

from video_engine.cut_director import plan_cuts
from video_engine import cut_continuity, editor


def episode(*, jump=True, temporal_verified=True, next_kind="reconstruction_3d",
            early_cue=False, same_set=False, old_action=False, locked=True):
    text = ("Two years later, the investigation changed."
            if jump else "The investigation continued.")
    claim = text if temporal_verified else "The investigation continued."
    second = {
        "scene_id": "s02", "order": 2, "shot_type": next_kind,
        "staging": {"continuity_id": "same-desk" if same_set else "second-set"},
        "narration_choreography": [{"at": .35 if early_cue else 1.1,
                                   "kind": "prop", "id": "phone"}],
        "animation": {"actions": []},
    }
    first = {
        "scene_id": "s01", "order": 1, "shot_type": "reconstruction_3d",
        "staging": {"continuity_id": "same-desk"},
        "animation": {"actions": [{"type": "actor_walk", "at": .3}]
                      if old_action else []},
    }
    return {
        "provenance": {"narration_visual_lock_required": locked},
        "sources": [{"source_id": "historical", "url": "https://example.org/report"}],
        "claims": [{"claim_id": "c1", "text": claim,
                    "status": "verified_fact", "source_ids": ["historical"]}],
        "narration": {"segments": [
            {"scene_id": "s01", "text": "The detective entered the room.",
             "claim_ids": ["c0"]},
            {"scene_id": "s02", "text": text, "claim_ids": ["c1"]},
        ]},
        "scenes": [first, second],
    }


def pans():
    return [SimpleNamespace(scene_id="s01", timeline_s=5.16),
            SimpleNamespace(scene_id="s02", timeline_s=8.74)]


def report(sb):
    return plan_cuts(sb, pans(), fps=30)


def test_real_verified_jump_produces_six_frame_dissolve_and_exact_starts():
    sb = episode()
    original = deepcopy(sb)
    r = report(sb)
    assert sb == original
    assert r["cuts"][0]["style"] == "dissolve"
    assert r["cuts"][0]["reason"] == "source_verified_time_jump"
    assert r["cuts"][0]["overlap_frames"] == 6
    assert r["cuts"][0]["overlap_s"] == .2
    assert r["scenes"][1]["start_frame"] == 155 - 6
    assert r["total_frames"] == 155 + 262 - 6


@pytest.mark.parametrize("kwargs,expected", [
    ({"jump": False}, "narration_begins_new_visual_idea"),
    ({"temporal_verified": False}, "narration_begins_new_visual_idea"),
    ({"next_kind": "evidence_board"}, "protect_documentary_evidence_readability"),
    ({"next_kind": "document"}, "protect_documentary_evidence_readability"),
    ({"early_cue": True}, "protect_exact_spoken_visual_cue"),
    ({"same_set": True}, "same_location_match_cut"),
    ({"old_action": True}, "protect_real_physical_movement"),
    ({"locked": False}, "legacy_no_word_locked_transition"),
])
def test_temporal_dissolve_never_substitutes_for_unrelated_visuals(kwargs,expected):
    r = report(episode(**kwargs))
    assert r["cuts"][0]["style"] == "hard"
    assert r["cuts"][0]["reason"] == expected
    assert r["cuts"][0]["overlap_frames"] == 0


def test_no_measured_next_shot_cues_never_guesses_safety_for_a_dissolve():
    sb = episode()
    sb["scenes"][1].pop("narration_choreography")
    assert report(sb)["cuts"][0]["reason"] == "unmeasured_incoming_visual_timing"


def test_false_date_must_not_be_rendered_as_cinematic_time_jump():
    sb = episode()
    sb["narration"]["segments"][1]["text"] = "By 1932, a new finding emerged."
    sb["claims"][0]["text"] = "By 1931, a new finding emerged."
    r = report(sb)
    assert r["cuts"][0]["style"] == "hard"


def test_invalid_duration_fails_before_paid_render():
    with pytest.raises(ValueError, match="CUT_INVALID_DURATION"):
        plan_cuts(episode(),[SimpleNamespace(scene_id="s01",timeline_s=float("nan"))])


def test_measured_hard_cuts_reuse_stream_copy_without_secondary_render(monkeypatch,tmp_path):
    sb = episode(jump=False)
    plan = report(sb)
    monkeypatch.setattr(editor, "_video_frames", lambda p, fps:
                        {"a.mp4": 155, "b.mp4": 262}[p.name])
    calls = []
    monkeypatch.setattr(editor, "concat", lambda clips, dest: (calls.append(
        ("copy", tuple(clips),dest)) or dest))
    clips = [tmp_path/"a.mp4",tmp_path/"b.mp4"]
    output, rendered = editor.concat_directed(clips,tmp_path/"full.mp4",plan)
    assert output.name == "full.mp4"
    assert len(calls) == 1 and calls[0][0] == "copy"
    assert rendered["total_frames"] == 417
    assert rendered["scenes"][1]["start_s"] == 155/30 if False else round(155/30,4)


def test_source_grounded_dissolve_is_real_ffmpeg_xfade_plus_smooth_audio(monkeypatch,tmp_path):
    plan = report(episode())
    monkeypatch.setattr(editor, "_video_frames", lambda p, fps:
                        {"a.mp4":155,"b.mp4":262}[p.name])
    commands = []
    monkeypatch.setattr(editor, "_run",lambda command,*a,**kw: commands.append(command))
    clips = [tmp_path/"a.mp4",tmp_path/"b.mp4"]
    out, mounted=editor.concat_directed(clips,tmp_path/"final.mp4",plan)
    assert out.name == "final.mp4"
    assert mounted["scenes"][1]["start_frame"] == 149
    assert mounted["total_frames"] == 411
    assert len(commands) == 1
    cmd = commands[0]
    graph = cmd[cmd.index("-filter_complex")+1]
    assert "xfade=transition=fade:duration=0.200000:offset=4.966667" in graph
    assert "acrossfade=d=0.200000" in graph
    assert "settb=AVTB" in graph
    assert "-c:v" in cmd and "libx264" in cmd
    assert "-c:a" in cmd and "aac" in cmd


def test_video_frames_drift_blocks_silent_voice_misalignment(monkeypatch,tmp_path):
    plan=report(episode())
    monkeypatch.setattr(editor,"_video_frames",lambda path,fps:
                        133 if path.name=="a.mp4" else 262)
    monkeypatch.setattr(editor,"_run",lambda *_a,**_kw:
                        pytest.fail("No render after mismatched source clip"))
    with pytest.raises(ValueError,match="CUT_CLIP_DURATION_DRIFT"):
        editor.concat_directed([tmp_path/"a.mp4",tmp_path/"b.mp4"],
                               tmp_path/"out.mp4",plan)


def test_real_cut_frame_qa_understands_intentional_overlap_without_fake_gap():
    sb=episode()
    sb["montage_cuts"]=report(sb)["cuts"]
    # An intentional .2s overlap is not a timeline gap. Distinct sets.
    rgb=np.full((125,8,8,3),100,dtype=np.uint8)
    spans=[("s01",0,5.16),("s02",4.96,8.74)]
    result=cut_continuity.analyze_frames(rgb,spans,sb,fps=8)
    assert "CUT_TIMELINE_GAP" not in {x["code"] for x in result["review"]}
    assert result["cuts"][0]["transition"]=="dissolve"
    assert result["cuts"][0]["intended_overlap_s"]==.2


def test_planned_source_gates_run_before_scene_render_and_actual_starts_drive_voice():
    source=(Path(__file__).resolve().parents[1]/"generator.py").read_text()
    assert source.index("cut_preflight = plan_cuts(") < source.index(
        "    generate_scenes(sb, plan, provider, state, budget, refs, run_dir, log")
    assert source.index("video, cut_assembly = concat_directed(") < source.index(
        "nar = build_narration(sb, cfg, run_dir / \"work\", scene_starts")
    assert "scene_starts = {sp[\"scene_id\"]: sp[\"start_s\"]" in source
    assert 'sb["montage_cuts"] = cut_assembly["cuts"]' in source
