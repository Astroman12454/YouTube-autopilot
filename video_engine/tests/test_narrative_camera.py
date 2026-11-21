"""Narrative camera selection: deterministic, scene-aware, non-repeating."""
from video_engine.animation_director import select_camera_pattern, plan_scene, sanitize, _safe_camera_keys


def _scene(prompt=""):
    return {"scene_id": "s1", "shot_type": "reconstruction_3d",
            "visual_prompt": prompt, "staging": {"setting": "interior"}}


def test_camera_conveys_investigation_and_avoids_repeated_push():
    sc = _scene()
    assert select_camera_pattern(sc, "They found a fingerprint", None, None, 0, "mystery") == "push"
    assert select_camera_pattern(sc, "They found a fingerprint", None, "push", 1, "mystery") == "drift"


def test_location_establishing_and_aftermath_have_different_intentions():
    sc = _scene()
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
