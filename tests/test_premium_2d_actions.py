"""Regression tests for narrative actions in the 2D AV3 pilot.

These assert selection and schema compatibility only; a human still needs to inspect renders.
"""
import unittest

from video_engine import av3
from video_engine.animation_director import WORLD_ACTIONS


class Premium2DActionTests(unittest.TestCase):
    def make_anim(self):
        return {"version": 1, "actions": [], "sfx": [], "camera": [],
                "ambient": [], "pattern": "push", "place": "interior"}

    def test_painting_is_physically_removed(self):
        scene = {"_text": "He removed the painting and its frame.",
                 "visual_prompt": "Illustrated painting on Louvre wall"}
        out = av3.enhance(scene, self.make_anim(), 5.0, "mystery", 2)
        self.assertEqual(out["narrative_action_2d"], "painting_lift")
        self.assertEqual(out["actions"][0]["type"], "painting_lift")
        self.assertTrue(out["av3"])

    def test_painting_is_hidden(self):
        scene = {"_text": "He kept the painting hidden in his Paris room.",
                 "visual_prompt": "Illustrated room with a wooden trunk"}
        out = av3.enhance(scene, self.make_anim(), 5.0, "mystery", 6)
        self.assertEqual(out["actions"][0]["type"], "painting_hide")

    def test_worker_walking(self):
        scene = {"_text": "The worker walked through the corridor.",
                 "visual_prompt": "Animated museum worker crossing historic hallway"}
        out = av3.enhance(scene, self.make_anim(), 5.0, "mystery", 1)
        self.assertEqual(out["actions"][0]["type"], "figure_walk")

    def test_generic_scene_not_forced_into_painting_animation(self):
        scene = {"_text": "The investigators questioned the witness.",
                 "visual_prompt": "Detectives near a table"}
        out = av3.enhance(scene, self.make_anim(), 5.0, "mystery", 4)
        self.assertNotIn("narrative_action_2d", out)

    def test_renderer_action_catalog_matches(self):
        self.assertTrue({"painting_lift", "painting_hide", "figure_walk"}.issubset(WORLD_ACTIONS))


if __name__ == "__main__":
    unittest.main()
