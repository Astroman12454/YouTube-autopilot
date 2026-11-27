import unittest

from timetable import EPISODE, FPS, SCENARIO, SHOTS, audio_timeline, gait_contact, gait_distance, schedule


class NativeStoryTiming(unittest.TestCase):
    def plan(self, length=170):
        return {"id":EPISODE,"scenario":SCENARIO,"lines":[{"frames":length} for _ in SHOTS]}

    def test_cuts_cover_measured_narration_without_drift(self):
        lengths=[228,185,242,187,203,138,176,132]
        plan=self.plan()
        plan["lines"]=[{"frames":n} for n in lengths]
        shots,boundaries=schedule(plan)
        self.assertEqual(boundaries[-1],1491)
        self.assertEqual(FPS,30)
        self.assertEqual([s[2] for s in shots[:-1]],[s[1] for s in shots[1:]])
        for line in range(len(SHOTS)):
            chosen=[s for s in shots if s[3]==line]
            self.assertEqual((chosen[0][1],chosen[-1][2]),(boundaries[line],boundaries[line+1]))

    def test_cry_stops_before_exit_and_sting_matches_the_lunge(self):
        for length in (48,170):
            shots,boundaries=schedule(self.plan(length))
            data=audio_timeline(shots,boundaries)
            self.assertTrue(all(0<=e["frame"]<data["frames"] for e in data["events"]))
            spans={shot[0]:shot[1:3] for shot in shots}
            cry=[e for e in data["events"] if e["type"]=="distant_cry"]
            self.assertEqual(len({(e["gain"],e["pan"]) for e in cry}),1)
            self.assertEqual(cry[-1]["frame"]+cry[-1]["durationFrames"],spans["silence"][0])
            sting=next(e for e in data["events"] if e["type"]=="tension_hit")
            self.assertTrue(spans["lunge"][0]<=sting["frame"]<spans["lunge"][1])
            self.assertTrue(all(s["from"]<s["to"] for s in data["score"]))

    def test_subjective_edits_and_foley_preserve_narration_clock(self):
        standard, base=schedule(self.plan(170))
        subjective, clock=schedule(self.plan(170),"pov")
        self.assertEqual(clock,base)
        self.assertEqual(len(subjective),len(standard)+1)
        spans={name:(start,stop) for name,start,stop,_ in subjective}
        self.assertEqual(spans["lunge"][1],spans["turn_to_run"][0])
        self.assertEqual(spans["turn_to_run"][1],spans["retreat"][0])
        events=audio_timeline(subjective,clock,"pov")["events"]
        cries=[event for event in events if event["type"]=="distant_cry"]
        self.assertEqual(len({event["gain"] for event in cries}),1)
        self.assertGreater(len({event["pan"] for event in cries}),1)
        self.assertEqual(cries[-1]["frame"]+cries[-1]["durationFrames"],spans["silence"][0])
        self.assertTrue(all(event["acoustic"]=="distant" for event in cries))
        self.assertTrue(all(event["acoustic"]=="near" for event in events if event["type"]=="breath"))
        for i in range(1,6):
            self.assertAlmostEqual(gait_distance(gait_contact(i,6)),i/6)

    def test_unregistered_episode_cannot_fall_back_to_stock_visuals(self):
        plan=self.plan()
        plan["scenario"]="unregistered"
        with self.assertRaises(ValueError):
            schedule(plan)
