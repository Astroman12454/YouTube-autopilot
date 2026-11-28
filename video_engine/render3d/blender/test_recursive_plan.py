import unittest

import recursive_plan
import timetable
from episodes import episode_for
from recursive_performance import CONTACT, LAMP_DIPS, lamp_output, marker_pose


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

    def test_release_leaves_marker_resting_and_synchronizes_light_and_sound(self):
        self.assertGreater(marker_pose(CONTACT-.10)[0][2],0)
        self.assertEqual(marker_pose(CONTACT)[0],(0.,0.,0.))
        self.assertEqual(marker_pose(.98)[0],(0.,0.,0.))
        self.assertGreater(marker_pose(.98)[1][0],marker_pose(CONTACT)[1][0])
        self.assertEqual(marker_pose(CONTACT)[2],0)
        self.assertEqual(marker_pose(.98)[2],1)
        self.assertEqual(lamp_output(0),1)
        self.assertEqual(lamp_output(1),1)
        self.assertTrue(all(lamp_output(mark)<.15 for mark in LAMP_DIPS))
        plan={"id":recursive_plan.EPISODE_ID,"lines":[{"frames":200} for _ in range(8)]}
        shots,clock=recursive_plan.schedule(plan,"pov")
        positions={role:(a,b) for role,a,b,_ in shots}
        events=recursive_plan.audio_timeline(shots,clock,"pov")["events"]
        start,stop=positions["place_marker"]
        tap,=[e["frame"] for e in events if e["type"]=="tap"]
        self.assertEqual(tap,start+round((stop-start-1)*CONTACT))
        start,stop=positions["same_room"]
        self.assertEqual([e["frame"] for e in events if e["type"]=="fixture_buzz"],
                         [start+round((stop-start-1)*dip) for dip in LAMP_DIPS])

    def test_existing_stairwell_routes_keep_their_own_stage_and_credit(self):
        old=episode_for({"scenario":timetable.SCENARIO})
        self.assertEqual(old.stage_module,"scp087")
        self.assertIn("Zaeyde",old.credit)
        self.assertIn("Freudian",episode_for({"scenario":recursive_plan.SCENARIO}).credit)
