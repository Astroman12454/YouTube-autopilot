import json
from pathlib import Path
import unittest

import bedroom_plan


class BedroomPlanTests(unittest.TestCase):
    def setUp(self):
        source=Path(__file__).resolve().parents[3]/"preproduction/weight-at-the-foot-voice-request.json"
        self.plan=json.loads(source.read_text())
        self.shots,self.boundaries=bedroom_plan.schedule(self.plan,"pov")
        self.ranges={name:(start,stop) for name,start,stop,_ in self.shots}
        self.sound=bedroom_plan.audio_timeline(self.shots,self.boundaries,"pov")

    def frame(self,role,fraction):
        start,stop=self.ranges[role]
        return start+round((stop-start-1)*fraction)

    def test_creaks_follow_both_visible_contacts(self):
        creaks=[event["frame"] for event in self.sound["events"] if event["type"]=="seat_creak"]
        self.assertEqual(creaks,[self.frame("wake",bedroom_plan.FOOT_CONTACT),
                                 self.frame("pillow_weight",bedroom_plan.PILLOW_CONTACT)])

    def test_close_breath_leaves_room_for_silence(self):
        breath=next(event for event in self.sound["events"] if event.get("pan")==.92)
        self.assertEqual(breath["frame"],self.frame("listen",bedroom_plan.CLOSE_BREATH))
        self.assertLess(breath["frame"]+round(breath["performance"]["seconds"]*30),self.boundaries[-1]-30)
        self.assertTrue(all(beat["to"]<=self.ranges["listen"][0] for beat in self.sound["score"]))
