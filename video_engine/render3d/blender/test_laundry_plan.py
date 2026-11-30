import json
from pathlib import Path
import unittest

import laundry_plan as episode


class LaundryPlanTests(unittest.TestCase):
    def setUp(self):
        plan=Path(__file__).resolve().parents[3]/"preproduction/out-of-order-voice-request.json"
        self.shots,self.bounds=episode.schedule(json.loads(plan.read_text()),"pov")
        self.cues=episode.marks(self.bounds)
        self.audio=episode.audio_timeline(self.shots,self.bounds,"pov")

    def test_paired_knocks_match_tempo_under_different_perspective(self):
        knocks=[e for e in self.audio["events"] if e["type"]=="knock"]
        self.assertEqual(len(knocks),4)
        self.assertEqual(knocks[1]["frame"]-knocks[0]["frame"],knocks[3]["frame"]-knocks[2]["frame"])
        self.assertEqual([e["surface"] for e in knocks],["metal"]*4)
        self.assertNotEqual(knocks[0]["pan"],knocks[2]["pan"])

    def test_empty_drum_and_final_door_are_separate_reveals(self):
        spans=episode.ranges(self.bounds)
        self.assertEqual(len(self.shots),14)
        self.assertEqual([s[2] for s in self.shots[:-1]],[s[1] for s in self.shots[1:]])
        for cue,name in (("hand","hand"),("latch","latch"),("swing","empty"),("final","inside")):
            start,stop,_=spans[name]
            self.assertTrue(start<=self.cues[cue]<stop)
        for key in ("door1","door2","crack"):
            self.assertTrue(all(not p["from"]<=self.cues[key]<p["to"] for p in self.audio["score"]))
