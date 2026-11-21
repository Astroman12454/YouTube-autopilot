"""A/V: los impulsos deben corresponder a una fase visible, no a un temporizador arbitrario."""
import math

import numpy as np

from video_engine import synced_audio
from video_engine.sound_design import EVENTS, SR, render_scene


def test_writing_scratches_follow_real_pen_phase_and_stop_with_animation():
    a = {"type": "actor_write", "at": .25, "dur": 4}
    events = synced_audio.events_for_action(a, 4.6)
    times = [e["at"] for e in events]
    assert len(times) >= 10
    period = 2 * math.pi / 23  # penAt() in ActorActions.tsx
    assert all(abs((b - a_) - period) < .0002 for a_, b in zip(times, times[1:]))
    assert times[0] >= .25 and times[-1] < .25 + 4 * .82
    assert {e["sound"] for e in events} == {"pen_scratch"}


def test_work_impacts_align_with_visible_tool_contact():
    a = {"type": "actor_work", "at": .3, "kind": "carve", "dur": 2.7}
    e = synced_audio.events_for_action(a, 4)
    assert all(abs((x["at"] - .3) / .55 - (.25 + i)) < 1e-3 for i, x in enumerate(e))
    assert all(x["sound"] == "tool_tap" for x in e)
    sew = synced_audio.events_for_action(dict(a, kind="sew"), 4)
    assert abs(sew[0]["at"] - (.3 + .9 * .5)) < .0001
    assert all(x["sound"] == "cloth_rustle" for x in sew)


def test_stash_events_follow_lid_object_and_latch_phases():
    a = {"type": "actor_stash", "at": .2, "dur": 4.2}
    e = synced_audio.events_for_action(a, 4.6)
    assert [x["sound"] for x in e] == ["lid_creak", "cloth_rustle", "soft_thud", "lid_latch"]
    assert [x["at"] for x in e] == [round(.2 + p * 4.2, 4) for p in (.1, .38, .65, .86)]


def test_footsteps_cease_when_actor_reaches_target():
    a = {"type": "actor_walk", "at": .1, "period": .9, "x": .24, "x2": .39, "scale": 1, "amp": 1}
    e = synced_audio.events_for_action(a, 4.6)
    arrival = synced_audio._movement_end(a, 4.6, False)
    assert e and all(x["at"] < arrival for x in e)
    assert e[-1]["at"] < 3


def test_run_uses_half_cycle_not_quarter_cycle():
    a = {"type": "actor_run", "at": .1, "period": .62, "x": -.12, "x2": 1.12, "scale": 1}
    e = synced_audio.events_for_action(a, 4.6)
    assert len(e) >= 2
    assert abs(e[1]["at"] - e[0]["at"] - .31) < .0001


def test_sound_catalog_and_audio_timing():
    assert all(k in EVENTS for k in ("pen_scratch", "tool_tap", "cloth_rustle", "soft_thud", "lid_creak", "lid_latch"))
    cues = synced_audio.events_for_action({"type": "actor_write", "at": .3, "dur": 2.8}, 4)
    L, R = render_scene({"sfx": cues}, 4)
    assert len(L) == len(R) == 4 * SR
    assert np.max(np.abs(L)) > 0.001
    # La señal comienza únicamente tras el primer evento.
    assert np.max(np.abs(L[:int((cues[0]["at"]-.005)*SR)])) == 0
    assert np.max(np.abs(L[int((cues[0]["at"]+.005)*SR):int((cues[0]["at"]+.045)*SR)])) > 0.001


def test_director_uses_synchronized_audio_for_real_actions():
    from video_engine import actor_director
    for kind in ("actor_walk", "actor_run", "actor_write", "actor_work", "actor_stash", "actor_take", "actor_door"):
        a = {"type": kind, "at": .2, "dur": 3.8, "period": .8, "src": "wall", "x": .2, "x2": .8}
        assert actor_director._verb_sfx(kind, a, 4.5) == synced_audio.events_for_action(a, 4.5)


def test_visual_formulas_remain_in_sync_with_python_event_planner():
    from pathlib import Path
    src = (Path(__file__).resolve().parents[1] / "render3d/src/ActorActions.tsx").read_text()
    assert "Math.sin(u * 23)" in src
    assert "const per = kind === \"sew\" ? 0.9 : 0.55" in src
    assert "io(seg(u, 0.1, 0.3))" in src
    assert "io(seg(u, 0.72, 0.86))" in src
