"""Step 5 — actor motion regressions: matching gait/translation/audio/props."""
from pathlib import Path

from video_engine import synced_audio

RENDER = Path(__file__).resolve().parents[1] / "render3d" / "src"


def _source(file):
    return (RENDER / file).read_text(encoding="utf-8")


def test_scroll_actor_parallax_uses_clamped_position_not_unbounded_time():
    src = _source("ActorActions.tsx")
    block = src.split("export function walkScroll(", 1)[1].split("export function actorWalkX(", 1)[0]
    assert "environmentTravel(actorWalkX(a, t), (a.x ?? 0.3) * W)" in block
    assert "Math.max(0, t - a.at) / p * STRIDE" not in block
    assert "clamp01((t - a.at) / Math.max(a.dur ?? 4, 0.001))" in src


def test_scroll_walk_cycles_follow_distance_not_fixed_time():
    src = _source("ActorActions.tsx")
    block = src.split("function actorWalk(", 1)[1].split("function actorTalk(", 1)[0]
    assert "cycleFromTravel(actorWalkX(a, t)" in block
    assert "gaitEnvelope(t, a.at, motionEnd)" in block
    assert "lerp(idle.legs[i][0], th * amp, gait)" in block
    assert "lerp(rest.ang[0], arm.ang[0], gait)" in block


def test_carry_grips_remain_locked_across_walk_and_stop():
    src = _source("ActorActions.tsx")
    block = src.split("function actorWalk(", 1)[1].split("function actorTalk(", 1)[0]
    assert "const grip = carriedGripLocal(a)" in block
    assert "pose.arms = carryingArms" in block
    assert "const carryingArms" in block
    assert "handoff_obj_x" in block


def test_figure_walk_eases_gait_with_actual_eased_root_movement():
    src = _source("Rig.tsx")
    block = src.split("figure_walk: (a, t)", 1)[1].split("figures_cross: (a, t)", 1)[0]
    assert "cycleFromTravel(x, x0" in block
    assert "gaitEnvelope(t, a.at, a.at + (a.dur ?? 4))" in block
    assert "const raw = clips.stride(ph), rest = clips.idle(t)" in block
    assert "Easing.inOut(Easing.sin)(p)" in block


def test_sprint_and_turn_no_binary_pose_snaps():
    src = _source("ActorMore.tsx")
    sprint = src.split("function actorRun(", 1)[1].split("function actorLook(", 1)[0]
    turning = src.split("function actorLook(", 1)[1].split("function lerpArm(", 1)[0]
    assert "gaitEnvelope(u, 0, tArr" in sprint
    assert "const bob = -16 * Math.abs" in sprint
    assert "signedTurnWidth(t, a.at)" in turning
    assert "k < 0.5 ? start : toward" not in turning


def test_scrolling_footfall_times_match_actual_travel_phase():
    a = {"type": "actor_walk", "scroll": True, "at": .15, "dur": 3.8,
         "x": .22, "x2": .83, "scale": .95, "amp": .62,
         "period": 1.05, "footstep_sound": "footstep_wood"}
    events = synced_audio.events_for_action(a, 4.8)
    assert len(events) >= 2
    stride = synced_audio.WALK_STRIDE * a["scale"] * a["amp"]
    distance = abs(a["x2"]-a["x"]) * synced_audio.W
    for k, event in enumerate(events):
        assert event["sound"] == "footstep_wood"
        phase = (event["at"]-a["at"]) / a["dur"] * distance / stride
        assert abs(phase - k / 2) < .0015, (event, phase, k)
        assert event["at"] < a["at"] + a["dur"]


def test_scroll_footsteps_stop_exactly_with_clip_and_reverse_direction():
    for start, end in ((.2, .8), (.8, .2)):
        a = {"type": "actor_walk", "scroll": True, "at": .5, "dur": 2.5,
             "x": start, "x2": end, "scale": .9, "amp": .7}
        events = synced_audio.events_for_action(a, 10)
        assert events and max(e["at"] for e in events) < 3.0
        assert events == synced_audio.events_for_action(a, 10)


def test_regular_walk_audio_still_uses_physical_stride_period():
    a = {"type": "actor_walk", "scroll": False, "at": .2, "x": .15,
         "x2": .85, "period": 1.0, "scale": 1.0, "amp": .8}
    events = synced_audio.events_for_action(a, 4)
    assert len(events) >= 2
    assert abs(events[1]["at"]-events[0]["at"]-.5) < .002


def test_root_motion_helper_is_used_in_all_actor_render_paths():
    for file in ("ActorActions.tsx", "ActorMore.tsx", "Rig.tsx"):
        src=_source(file)
        assert 'from "./HumanMotion"' in src
    assert (_source("HumanMotion.ts")).count("export const") >= 4
