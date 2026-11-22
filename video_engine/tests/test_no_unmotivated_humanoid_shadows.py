"""Regression: the black head + torso overlay must never appear on buildings."""
from pathlib import Path

from video_engine import animation_director as director

RENDER_SRC = Path(__file__).resolve().parents[1] / "render3d" / "src" / "Living.tsx"


def test_empty_farmhouse_with_no_cast_never_gets_a_phantom_person():
    scene = {"scene_id": "s01", "shot_type": "reconstruction_3d",
             "staging": {"figures": [], "props": []}, "environment": {"location": "farmhouse", "time": "night"}}
    words = [(0.2, "Six"), (0.4, "people"), (0.6, "were"), (0.8, "murdered"),
             (1.0, "at"), (1.2, "an"), (1.4, "isolated"), (1.6, "Bavarian"), (1.8, "farmhouse")]
    anim = director.plan_scene(scene, words, 4.3, 0.1, "dread", 0, {}, [], None)
    assert not [a for a in anim.get("actions", []) if a["type"] == "shadow_pass"]


def test_uncertainty_words_do_not_insert_a_human_shape():
    scene = {"scene_id": "s01", "shot_type": "reconstruction_3d",
             "staging": {"figures": []}, "environment": {"location": "isolated farmhouse", "time": "night"}}
    words = [(0.2, "Nobody"), (0.5, "knows"), (1, "who"), (1.5, "was"), (2, "watching")]
    anim = director.plan_scene(scene, words, 4.3, 0.1, "mystery", 0, {}, [], None)
    assert not [a for a in anim.get("actions", []) if a["type"] == "shadow_pass"]


def test_old_saved_shadow_pass_is_inert_in_renderer():
    src = RENDER_SRC.read_text(encoding="utf-8")
    begin = src.index("  shadow_pass:")
    end = src.index("  // linterna que barre", begin)
    fragment = src[begin:end]
    assert "=> null" in fragment
    assert "<ellipse" not in fragment and "<path" not in fragment
