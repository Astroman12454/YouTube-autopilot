"""Never waste already-rendered ORYNAX shots just because aesthetics flag a fade."""
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch
import pytest

from video_engine.recover_finished_short import (
    source_clips, picture_duration, visual_fix, encode_scene,
)


def test_old_s09_qa_failure_is_not_a_missing_video(tmp_path):
    root = tmp_path/"episode"
    clips = root/"clips"
    clips.mkdir(parents=True)
    (clips/"s09_try1.mp4").write_bytes(b"decoded visual clip")
    # A previously rejected artistic fade doesn't make an MP4 unreadable.
    with patch("video_engine.recover_finished_short.probe",
               return_value={"streams":[{"codec_type":"video"}],
                             "format":{"duration": "5.0"}}):
        shot = {"scene_id":"s09","order":9}
        found = source_clips(root,[shot])
    assert found[0][1].name == "s09_try1.mp4"


def test_reuse_exact_source_clip_and_refuse_missing_or_unreadable(tmp_path):
    root=tmp_path/"episode"
    (root/"clips").mkdir(parents=True)
    with pytest.raises(RuntimeError,match="Missing previously rendered"):
        source_clips(root,[{"scene_id":"s01","order":1}])
    (root/"clips"/"s01_try1.mp4").write_bytes(b"x"*1200)
    with patch("video_engine.recover_finished_short.probe",
               return_value={"streams":[],"format":{"duration":"5.0"}}):
        with pytest.raises(RuntimeError,match="No decodable"):
            source_clips(root,[{"scene_id":"s01","order":1}])


def test_do_not_waste_animation_time_to_fix_last_dark_cut():
    assert visual_fix("s09",5.) == (2.72,2.28)
    assert visual_fix("s08",5.) == (5.,0.)
    assert visual_fix("s09",6.) == (2.72,3.28)


def test_speech_can_extend_an_existing_scene_not_be_cut_off():
    assert picture_duration(4.1)==5.
    assert picture_duration(5.5)==5.83


def test_scene_encoding_uses_existing_pixels_and_noninventive_last_frame_hold(tmp_path):
    src=tmp_path/"original.mp4"; dst=tmp_path/"finished.mp4"
    with patch("video_engine.recover_finished_short.subprocess.run",
               return_value=SimpleNamespace(returncode=0)) as called:
        encode_scene(src,dst,"s09",5.)
    command=called.call_args.args[0]
    filter_ = command[command.index("-vf")+1]
    assert "trim=duration=2.720" in filter_
    assert "tpad=stop_mode=clone:stop_duration=2.280" in filter_
    assert "scale=1080:1920" in filter_
    assert any("anullsrc" in arg for arg in command)
    assert "remotion" not in " ".join(command)


def test_normal_scenes_are_never_discarded_for_visual_review(tmp_path):
    with patch("video_engine.recover_finished_short.subprocess.run",
               return_value=SimpleNamespace(returncode=0)) as called:
        encode_scene(tmp_path/"s01.mp4",tmp_path/"norm.mp4","s01",5.)
    vf=called.call_args.args[0][called.call_args.args[0].index("-vf")+1]
    assert "trim=duration=5.000" in vf
    assert "tpad=stop_mode=clone:stop_duration=0.000" in vf
