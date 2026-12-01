import json
from pathlib import Path
import unittest

import parking_plan as episode
from video_engine.illustrated2d.horror_mix import mix_graph


class ParkingPlanTests(unittest.TestCase):
    def setUp(self):
        plan=Path(__file__).resolve().parents[3]/"preproduction/level-b2-voice-request.json"
        self.shots,self.bounds=episode.schedule(json.loads(plan.read_text()),"pov")

    def test_one_take_and_three_successive_sensors(self):
        self.assertEqual(self.shots,[("continuous",0,self.bounds[-1],0)])
        cues=episode.marks(self.bounds)
        order=[cues[name] for name in ("hook","far","mid","near","hush","reveal","strike","cut")]
        self.assertEqual(order,sorted(set(order)))

    def test_silence_precedes_reveal_instead_of_muting_the_impact(self):
        for boundaries in (self.bounds,[0,65,130,195,260]):
            cues=episode.marks(boundaries)
            self.assertLess(cues["near"],cues["hush"])
            self.assertLess(cues["hush"],cues["reveal"])
            self.assertLess(cues["reveal"],cues["strike"])
            self.assertLess(cues["strike"],cues["cut"])
        timeline=episode.audio_timeline(self.shots,self.bounds,"pov")
        silence=timeline["masterSilence"][0]
        self.assertIn("aeval",mix_graph(True,True,silence=[(silence["from"]/30,silence["to"]/30)]))
        self.assertNotIn("aeval",mix_graph(True,True))
