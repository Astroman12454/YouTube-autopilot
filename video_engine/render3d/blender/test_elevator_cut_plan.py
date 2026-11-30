import json
from pathlib import Path
import unittest

import elevator_cut_plan as episode


class ElevatorCutPlanTests(unittest.TestCase):
    def setUp(self):
        path=Path(__file__).resolve().parents[3]/"preproduction/second-passenger-intense-voice-request.json"
        self.plan=json.loads(path.read_text())
        self.shots,self.ends=episode.schedule(self.plan,"pov")
        self.cues=episode.cue_marks(self.ends)
        self.timeline=episode.audio_timeline(self.shots,self.ends,"pov")

    def test_action_at_every_edit_and_contiguous_clock(self):
        self.assertEqual(len(self.shots),17)
        self.assertEqual(self.shots[0][1],0)
        self.assertEqual(self.shots[-1][2],self.ends[-1])
        self.assertEqual([x[2] for x in self.shots[:-1]],[x[1] for x in self.shots[1:]])
        for name,cue in (("cover","tap2"),("drop","reveal"),("sill","sill"),("dark","final_hit")):
            start,stop,_=episode.ranges(self.ends)[name]
            self.assertTrue(start<=self.cues[cue]<stop)

    def test_reveal_and_breath_have_their_own_acoustic_space(self):
        reveal=self.cues["reveal"]
        self.assertLess(reveal,self.ends[2]+self.plan["lines"][2]["leadFrames"])
        for name in ("breath","reply"):
            frame=self.cues[name]
            self.assertTrue(all(not (span["from"]<=frame<span["to"]) for span in self.timeline["score"]))
            self.assertTrue(any(event["frame"]==frame and event["type"]=="listener_breath"
                                for event in self.timeline["events"]))
        self.assertEqual([e["frame"] for e in self.timeline["events"] if e["type"]=="step"],self.cues["steps"])
