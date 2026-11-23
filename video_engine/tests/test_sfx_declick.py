"""Micro de-click only at scene audio edges; no changes to voice/music."""
import numpy as np
from video_engine.sfx import declick_scene_edges, SR


def test_declick_protects_ambient_edges_but_does_not_touch_center():
    original=np.ones(round(SR*.10),dtype=np.float64)*.35
    left,right=declick_scene_edges(original,-original)
    assert left[0]==0 and left[-1]==0
    assert right[0]==0 and right[-1]==0
    assert np.isclose(left[len(left)//2], .35)
    assert np.isclose(right[len(right)//2], -.35)
    assert np.all(original == .35)


def test_minuscule_scene_is_not_indexed_out_of_bounds():
    a=np.ones(6,dtype=np.float64)
    l,r=declick_scene_edges(a,a)
    assert len(l)==6 and len(r)==6
    assert l[0]==0 and l[-1]==0


def test_stereo_duration_disagreement_fails_closed():
    try:
        declick_scene_edges(np.ones(10),np.ones(9))
        assert False, "Expected stereo length mismatch"
    except ValueError:
        pass


def test_silent_audio_remains_silent_without_added_sfx():
    z=np.zeros(round(.025*SR),dtype=np.float64)
    a,b=declick_scene_edges(z,z)
    assert not np.any(a) and not np.any(b)
