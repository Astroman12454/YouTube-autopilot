import json
from pathlib import Path
import unittest

import goatman_plan


class GoatmanPlanTests(unittest.TestCase):
    def setUp(self):
        root = Path(__file__).resolve().parents[3]
        self.plan = json.loads((root / "preproduction/goatman-voice-request.json").read_text())
        self.shots, self.boundaries = goatman_plan.schedule(self.plan, "pov")
        self.ranges = {name: (start, stop) for name, start, stop, _ in self.shots}
        self.audio = goatman_plan.audio_timeline(self.shots, self.boundaries, "pov")

    def test_same_words_face_and_door_get_complete_shots_without_score(self):
        inside, outside = goatman_plan.DIALOGUE
        self.assertEqual(self.plan["lines"][inside]["text"], self.plan["lines"][outside]["text"])
        for line, role in goatman_plan.DIALOGUE.items():
            start, stop = self.ranges[role]
            self.assertEqual((start, stop), tuple(self.boundaries[line:line+2]))
            self.assertFalse(any(beat["from"] < stop and start < beat["to"] for beat in self.audio["score"]))

    def test_contact_instants_follow_the_door_and_not_the_voices(self):
        start, stop = self.ranges["knocks"]
        expected = [start + round((stop-start-1)*u) for u in goatman_plan.KNOCKS]
        hits = [event["frame"] for event in self.audio["events"] if event["type"] == "knock"]
        self.assertEqual(hits, expected)
        self.assertEqual(self.audio["frames"], self.shots[-1][2])
