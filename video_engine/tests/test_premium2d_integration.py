"""Premium 2D smoke tests for the deterministic planning/renderer contract."""
from video_engine.animation_director import plan_scene, SCREEN_ACTIONS


def test_flubber_morph_has_narrative_trigger():
    scene = {
        "scene_id": "s01",
        "_text": "Investigators discovered the missing painting.",
        "shot_type": "reconstruction_3d",
        "visual_prompt": "Illustrated evidence discovered in an archive",
    }
    plan = plan_scene(scene, [], 5.0, 0.12, "mystery", 0, {}, [], None)
    assert "ink_morph" in SCREEN_ACTIONS
    assert any(a["type"] == "ink_morph" for a in plan["actions"])


def test_painting_rig_remains_registered():
    from video_engine import av3
    assert {"painting_lift", "painting_hide", "figure_walk"}.issubset(set(av3.RIG_ACTIONS))
