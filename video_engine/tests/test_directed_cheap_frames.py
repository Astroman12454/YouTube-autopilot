"""Low-cost preview must inspect actual directed scene and catch late blackouts."""
from copy import deepcopy
from pathlib import Path
from unittest.mock import patch
import numpy as np

from video_engine.cheap_frames import render_stills


def test_pre_render_samples_after_animation_direction_and_rejects_blackout(tmp_path):
    sb={"scenes":[{"scene_id":"s01","order":1,"duration_s":5},
                  {"scene_id":"s02","order":2,"duration_s":5}],
        "cast":[],"style":{"render_style":"illustrated_2d"}}
    original=deepcopy(sb)

    def fake_direct(data, durations, *_args, **_kwargs):
        assert durations=={"s01":5,"s02":5}
        data["scenes"][1]["animation"]={"version":2,"camera":[{"t":0}]}
        return data,{}

    def props(job):
        if job.scene_id=="s02":
            assert job.extra["scene"]["animation"]["version"]==2
        return "Illustrated2D",{"animation":job.extra["scene"].get("animation",{})}

    def picture(path):
        return np.zeros((20,10,3),dtype=np.uint8) if "s02_end" in path else np.full((20,10,3),98,dtype=np.uint8)

    with patch("video_engine.animation_director.direct",side_effect=fake_direct),\
         patch("video_engine.cheap_frames.build_props",side_effect=props),\
         patch("video_engine.cheap_frames.subprocess.run"),\
         patch("video_engine.cheap_frames.cv2.imread",side_effect=picture),\
         patch("video_engine.cheap_frames.cv2.imwrite",return_value=True):
        report=render_stills(sb,tmp_path)
    assert sb==original
    assert report["animation_directed"] is True
    assert report["last_scene_blackout"] is True
    assert not report["ready_to_proceed"]
    assert report["final_video_produced"] is False


def test_purposeful_low_key_end_does_not_block_without_visible_drop(tmp_path):
    sb={"scenes":[{"scene_id":"s01","order":1,"duration_s":5}],"cast":[],"style":{}}
    with patch("video_engine.animation_director.direct",side_effect=lambda s,*a,**kw:(s,{})),\
         patch("video_engine.cheap_frames.build_props",return_value=("Illustrated2D",{})),\
         patch("video_engine.cheap_frames.subprocess.run"),\
         patch("video_engine.cheap_frames.cv2.imread",return_value=np.full((10,10,3),12,dtype=np.uint8)),\
         patch("video_engine.cheap_frames.cv2.imwrite",return_value=True):
        report=render_stills(sb,tmp_path)
    assert report["last_scene_blackout"] is False
    assert report["ready_to_proceed"] is True
