import unittest

from timetable import EPISODE, FPS, SCENARIO, SHOTS, audio_timeline, schedule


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

    def test_unregistered_episode_cannot_fall_back_to_stock_visuals(self):
        plan=self.plan()
        plan["scenario"]="unregistered"
        with self.assertRaises(ValueError):
            schedule(plan)
