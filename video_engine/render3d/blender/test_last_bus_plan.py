import json
import math
from pathlib import Path
import unittest

import last_bus_plan
from last_bus_camera import StreetCamera, sightline
from video_engine.illustrated2d.soundscape import effect


class LastBusPlanTests(unittest.TestCase):
    def setUp(self):
        root=Path(__file__).resolve().parents[3]
        plan=json.loads((root/"preproduction/last-bus-home-voice-request.json").read_text())
        self.shots, self.ends=last_bus_plan.schedule(plan, "pov")
        self.sound=last_bus_plan.audio_timeline(self.shots, self.ends, "pov")
        self.ranges=last_bus_plan.beat_ranges(self.ends)

    def keyframe(self, role, u):
        a,b=self.ranges[role]
        return a+round((b-a-1)*u)

    def test_steps_follow_camera_contacts_and_staggered_echoes(self):
        footsteps=[event for event in self.sound["events"] if event["type"]=="step"]
        self.assertEqual(
            [event["frame"] for event in footsteps if event["acoustic"]=="footwell"],
            [self.keyframe(role,u) for role,contacts in last_bus_plan.CONTACTS.items() for u in contacts],
        )
        self.assertEqual(
            [event["frame"] for event in footsteps if event["acoustic"]=="distant"],
            [self.keyframe("walking",u+.10) for u in last_bus_plan.CONTACTS["walking"][:4]],
        )

    def test_score_makes_room_for_the_close_breath(self):
        breath=self.keyframe("near_breath",last_bus_plan.BREATH)
        reveal=self.keyframe("near_face",last_bus_plan.REVEAL)
        self.assertTrue(self.sound["score"][0]["to"]<breath<reveal)
        self.assertEqual(self.sound["score"][1]["from"],reveal)

    def test_scrape_is_an_audible_finite_pavement_cue(self):
        event=next(e for e in self.sound["events"] if e["type"]=="pavement_scrape")
        self.assertEqual(event["frame"],self.keyframe("extra_step",last_bus_plan.SCRAPE))
        samples=list(effect(event["type"],11,event["surface"]))
        self.assertGreater(max(abs(sample) for sample in samples),.05)


    def test_camera_uses_one_shot_and_continuous_motion(self):
        self.assertEqual(self.shots,[("continuous",0,self.ends[-1],0)])
        camera=StreetCamera(self.ends)
        previous=None
        for frame in range(self.ends[-1]):
            eye,target,lens,roll=camera.pose(frame)
            yaw,pitch=sightline(eye,target)
            if previous is not None:
                old_eye,old_lens,old_yaw,old_pitch,old_roll=previous
                self.assertLess(math.dist(eye,old_eye),.14)
                self.assertLess(abs(lens-old_lens),1.9)
                self.assertLess(abs(yaw-old_yaw),.066)
                self.assertLess(abs(pitch-old_pitch),.045)
                self.assertLess(abs(roll-old_roll),.018)
            previous=eye,lens,yaw,pitch,roll


    def test_compact_sentence_clock_keeps_motion_curves_ordered(self):
        camera=StreetCamera(list(range(0,289,48)))
        for keys in (camera.eyes,camera.looks,camera.lens,camera.stranger):
            frames=[frame for frame,_ in keys]
            self.assertEqual(frames, sorted(set(frames)))
