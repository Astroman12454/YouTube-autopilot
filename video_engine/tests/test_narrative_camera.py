"""Narrative camera selection: deterministic, scene-aware, non-repeating."""
from video_engine.animation_director import select_camera_pattern, plan_scene, sanitize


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
