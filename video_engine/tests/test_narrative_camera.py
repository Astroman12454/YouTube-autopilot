"""Narrative camera selection: deterministic, scene-aware, non-repeating."""
from video_engine.animation_director import select_camera_pattern, plan_scene, sanitize, _safe_camera_keys, _follow_actor_camera


def _scene(prompt=""):
    return {"scene_id": "s1", "shot_type": "reconstruction_3d",
            "visual_prompt": prompt, "staging": {"setting": "interior"}}


def test_camera_avoids_unverified_keyword_only_closeups():
    sc = _scene()
    assert select_camera_pattern(sc, "They found a fingerprint", None, None, 0, "mystery") == "drift"
    assert select_camera_pattern(sc, "They found a fingerprint", None, "drift", 1, "mystery") == "hold"


def test_location_establishing_and_aftermath_have_different_intentions():
    sc = _scene()
    sc["staging"] = {"setting": "generated", "spec": {"kind": "exterior", "items": []}}
    assert select_camera_pattern(sc, "They arrived at the island", None, None, 0, "mystery") == "pan_right"
    assert select_camera_pattern(sc, "He vanished forever", None, None, 0, "mystery") == "pull"


def test_action_reveal_is_not_repeated():
    sc = _scene()
    action = {"type": "door_open", "at": 1.1, "x": .6, "y": .7}
    assert select_camera_pattern(sc, "Door", action, None, 0, "dread") == "reveal"
    assert select_camera_pattern(sc, "Door", action, "reveal", 1, "dread") != "reveal"


def test_full_plan_remains_sanitizable_and_camera_bounded():
    sc = _scene()
    words = [(0.4, "They"), (0.8, "found"), (1.0, "evidence")]
    planned = plan_scene(sc, words, 4.0, .12, "mystery", 0, {}, [], None)
    clean = sanitize(planned, 4.0)
    assert clean is not None
    assert clean["pattern"] in ("push", "reveal", "pull", "drift", "pan_left", "pan_right")
    assert all(0 <= k["t"] <= 4.0 and 1.02 <= k["zoom"] <= 1.6 for k in clean["camera"])


def test_identical_input_is_deterministic():
    sc = _scene("The city at night")
    args = (sc, "The city", None, "push", 3, "dread")
    assert select_camera_pattern(*args) == select_camera_pattern(*args)


def test_safe_frame_limits_panning_at_every_keyframe():
    original = [{"t": 0, "zoom": 1.05, "x": 700, "y": -900},
                {"t": 2, "zoom": 1.3, "x": -800, "y": 1000}]
    keys = _safe_camera_keys(original, 3.0)
    assert original[0]["x"] == 700  # input stays unchanged
    for key in keys:
        z = key["zoom"]
        assert abs(key["x"]) <= ((z - 1) * 1080 / (2 * z)) * .7 + .11
        assert abs(key["y"]) <= ((z - 1) * 1920 / (2 * z)) * .7 + .11


def test_short_reveal_collapses_duplicate_keyframes():
    sc = _scene()
    scene = {**sc, "_hook": True}
    planned = plan_scene(scene, [], .4, .12, "dread", 0, {}, [], None)
    keys = planned["camera"]
    assert all(a["t"] < b["t"] for a, b in zip(keys, keys[1:]))
    assert all(0 <= k["t"] <= .4 for k in keys)


def test_explicit_animation_cannot_escape_safe_frame():
    planned = {"version": 1, "camera": [
        {"t": 0, "zoom": 1.03, "x": 3000, "y": -3000},
        {"t": 2, "zoom": 1.15, "x": 1000, "y": 1000}]}
    clean = sanitize(planned, 2)
    for k in clean["camera"]:
        z = k["zoom"]
        assert abs(k["x"]) <= ((z - 1) * 1080 / (2 * z)) * .7 + .11
        assert abs(k["y"]) <= ((z - 1) * 1920 / (2 * z)) * .7 + .11


def test_follow_scroll_walk_tracks_progress_without_losing_context():
    initial = {"pattern": "push", "camera": [{"t": 0, "zoom": 1.1, "x": 0}],
               "actions": [{"type": "actor_walk", "scroll": True, "at": .2,
                            "dur": 3.0, "x": .25, "x2": .78}]}
    followed = _follow_actor_camera(initial, 4.0)
    assert followed["pattern"] == "follow_actor"
    assert followed["camera"][0]["x"] < followed["camera"][-1]["x"]
    assert all(followed["camera"][i]["t"] < followed["camera"][i + 1]["t"]
               for i in range(len(followed["camera"]) - 1))
    assert initial["pattern"] == "push"
    for k in followed["camera"]:
        z = k["zoom"]
        assert abs(k["x"]) <= ((z - 1) * 1080 / (2 * z)) * .7 + .11


def test_follow_ignores_free_running_or_exiting_actor():
    for actor in ({"type": "actor_walk", "x": .2, "x2": .8, "at": .1},
                  {"type": "actor_run", "x": .2, "x2": .8, "at": .1},
                  {"type": "actor_walk", "scroll": True, "exit": True,
                   "x": -.1, "x2": 1.1, "at": .1}):
        anim = {"camera": [{"t": 0, "zoom": 1.1, "x": 0}], "actions": [actor]}
        assert _follow_actor_camera(anim, 4.0) is anim


def test_follow_respects_opening_hook_and_short_shots():
    anim = {"actions": [{"type": "figure_walk", "x": .2, "x2": .8,
                         "at": .1, "dur": 3.0}], "camera": []}
    assert _follow_actor_camera(anim, 4.0, hook=True) is anim
    assert _follow_actor_camera(anim, 1.0) is anim


def test_figure_walk_follow_matches_eased_rig_trajectory():
    from math import cos, pi
    anim = {"pattern": "push", "camera": [],
            "actions": [{"type": "figure_walk", "x": .25, "x2": .75,
                         "at": .2, "dur": 3.0}]}
    result = _follow_actor_camera(anim, 4.0)
    keys = result["camera"]
    assert len(keys) <= 6
    assert result["pattern"] == "follow_actor"
    assert all(a["t"] < b["t"] for a, b in zip(keys, keys[1:]))
    # Middle sample follows the same sinusoidal interpolation as Rig.tsx.
    half = next(k for k in keys if abs(k["t"] - 1.7) < .01)
    assert abs(half["x"]) < .11
    quarter = next(k for k in keys if abs(k["t"] - .95) < .01)
    target = ((.25 - .5) * 1080 * .18 + (.75 - .25) * 1080 * .18 *
              (1 - cos(pi * .25)) / 2)
    assert abs(quarter["x"] - target) < .12


def test_figure_walk_follow_does_not_get_ahead_on_truncated_shot():
    anim = {"actions": [{"type": "figure_walk", "x": .2, "x2": .8,
                         "at": .2, "dur": 6.0}], "camera": []}
    result = _follow_actor_camera(anim, 3.0)
    assert result["pattern"] == "follow_actor"
    last_x = result["camera"][-1]["x"]
    assert last_x < 0
