import json
from pathlib import Path
import unittest

import second_passenger_plan as episode
from video_engine.illustrated2d.soundscape import effect


class SecondPassengerPlanTests(unittest.TestCase):
    def setUp(self):
        root=Path(__file__).resolve().parents[3]
        plan=json.loads((root/"preproduction/second-passenger-voice-request.json").read_text())
        self.shots,self.ends=episode.schedule(plan,"pov")
        self.cues=episode.marks(self.ends)
        self.timeline=episode.audio_timeline(self.shots,self.ends,"pov")

    def test_one_take_and_door_opens_for_the_exit(self):
        self.assertEqual(self.shots,[("continuous",0,self.ends[-1],0)])
        self.assertEqual(episode.door_opening(self.cues,self.cues["open"]),0.)
        self.assertGreater(episode.door_opening(self.cues,self.cues["steps"][0]),.98)
        self.assertEqual(episode.door_opening(self.cues,self.cues["arrival"]),1.)
        self.assertEqual(episode.door_opening(self.cues,self.cues["shut"]),0.)

    def test_taps_are_timed_to_the_fixture(self):
        taps=[event["frame"] for event in self.timeline["events"] if event["type"]=="tap"]
        self.assertEqual(taps,[self.cues["first_tap"],self.cues["second_tap"]])
        for frame in taps:
            self.assertLess(episode.light_response(self.cues,frame)[0],.5)
        self.assertEqual(episode.light_response(self.cues,taps[0])[1],0.)
        self.assertEqual(episode.light_response(self.cues,taps[-1]+9)[1],1.)

    def test_count_changes_have_sound_and_breath_has_room(self):
        chimes=[event["frame"] for event in self.timeline["events"] if event["type"]=="lift_chime"]
        self.assertEqual(chimes,[self.cues[k] for k in ("two","floor_three","floor_four","one")])
        self.assertTrue(all(not (p["from"]<=self.cues["breath"]<p["to"]) for p in self.timeline["score"]))
        self.assertGreater(max(abs(sample) for sample in effect("lift_chime",13)),.10)
