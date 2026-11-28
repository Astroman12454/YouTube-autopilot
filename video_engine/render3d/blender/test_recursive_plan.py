import unittest

import recursive_plan
import timetable
from episodes import episode_for


class RecursiveRoomTimeline(unittest.TestCase):
    def test_pov_episode_keeps_audio_in_boundaries_and_knocks_directional(self):
        plan={"id":recursive_plan.EPISODE_ID,"scenario":recursive_plan.SCENARIO,
              "lines":[{"frames":200} for _ in range(8)]}
        episode=episode_for(plan)
        shots,clock=episode.schedule(plan,"pov")
        self.assertEqual(len(shots),16)
        self.assertEqual(clock[-1],1600)
        self.assertEqual([s[2] for s in shots[:-1]],[s[1] for s in shots[1:]])
        events=episode.audio_timeline(shots,clock,"pov")["events"]
        self.assertTrue(all(0<=e["frame"]<clock[-1] for e in events))
        knocks=[e for e in events if e["type"]=="knock"]
        self.assertEqual(len(knocks),6)
        self.assertTrue(all(e["pan"]<0 for e in knocks[:3]))
        self.assertTrue(all(e["pan"]>0 for e in knocks[3:]))
        foot_echo=[e for e in events if e.get("source")=="footsteps beyond the partition"]
        self.assertEqual(len(foot_echo),5)
        self.assertEqual(sorted(e["pan"] for e in foot_echo),[e["pan"] for e in foot_echo])
        self.assertLess(foot_echo[-1]["frame"],shots[-1][1])
        with self.assertRaises(ValueError):
            episode.schedule(plan,"cinematic")

    def test_existing_stairwell_routes_keep_their_own_stage_and_credit(self):
        old=episode_for({"scenario":timetable.SCENARIO})
        self.assertEqual(old.stage_module,"scp087")
        self.assertIn("Zaeyde",old.credit)
        self.assertIn("Freudian",episode_for({"scenario":recursive_plan.SCENARIO}).credit)
