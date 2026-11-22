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
    # A generic "discovered" verb must not fabricate an unexplained
    # morphing blob, even when the narrative concerns a genuine artwork.
    # The morph component remains registered for explicitly authored shots.
    assert "ink_morph" in SCREEN_ACTIONS
    assert not any(a["type"] == "ink_morph" for a in plan["actions"])
    from video_engine.animation_director import sanitize
    approved = sanitize({"version": 1,
                         "actions": [{"type": "ink_morph", "at": 1.1,
                                      "why": "authored editorial reveal"}]}, 5.0)
    assert approved["actions"][0]["type"] == "ink_morph"


def test_painting_rig_remains_registered():
    from video_engine import av3
    assert {"painting_lift", "painting_hide", "figure_walk"}.issubset(set(av3.RIG_ACTIONS))
