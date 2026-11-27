import unittest

from stair_gait import STAIR_SHOTS, contacts, head_response, progress, travel_for, transfer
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
        self.assertTrue(all(event["acoustic"]=="near" for event in events if event["type"] in {"listener_breath","listener_gasp"}))
        for i in range(1,6):
            self.assertAlmostEqual(gait_distance(gait_contact(i,6)),i/6)

    def test_subjective_breathing_arrives_before_the_scare_and_recovers(self):
        shots, clock=schedule(self.plan(170),"pov")
        data=audio_timeline(shots,clock,"pov")
        spans={name:(start,stop) for name,start,stop,_ in shots}
        breaths=[e for e in data["events"] if e["type"]=="listener_breath"]
        gasp,=[e for e in data["events"] if e["type"]=="listener_gasp"]
        self.assertLess(breaths[0]["frame"],spans["threshold"][1])
        self.assertGreater(breaths[-1]["frame"],spans["collapse"][0])
        self.assertTrue(all(e["frame"]+e["durationFrames"]<=spans["reveal"][0]
                            or e["frame"]>=spans["turn_to_run"][0] for e in breaths))
        self.assertLess(spans["lunge"][0],gasp["frame"])
        self.assertLess(gasp["frame"],spans["lunge"][1])
        early=[e["performance"]["effort"] for e in breaths if e["frame"]<spans["reveal"][0]]
        late=[e["performance"]["effort"] for e in breaths if e["frame"]>=spans["turn_to_run"][0]]
        self.assertGreater(max(late),max(early))
        self.assertLess(late[-1],max(late))
        cues=data["score"]
        self.assertEqual(len(cues),3)
        self.assertTrue(all(a["to"]<b["from"] for a,b in zip(cues,cues[1:])))
        self.assertTrue(all(cue["to"]<=spans["still_face"][0]
                            or cue["from"]>=spans["turn_to_run"][0] for cue in cues))
        self.assertLess(sum(cue["to"]-cue["from"] for cue in cues),data["frames"]*.4)

    def test_native_steps_use_the_same_contacts_as_picture(self):
        shots,clock=schedule(self.plan(170),"pov")
        data=audio_timeline(shots,clock,"pov")
        roles={name:(start,stop) for name,start,stop,_ in shots}
        for name in STAIR_SHOTS:
            start,stop=roles[name]
            travel=travel_for(name,True)
            steps=[e for e in data["events"] if start<=e["frame"]<stop
                   and e.get("performance",{}).get("style")=="boot"]
            expect=list(contacts(travel))
            self.assertEqual(len(steps),len(expect))
            for event,(index,u) in zip(steps,expect):
                self.assertAlmostEqual(progress(u,travel),index,places=5)
                self.assertLessEqual(abs(event["frame"]-start-u*(stop-start-1)),.501)
                self.assertEqual(event["performance"]["climb"],name=="retreat")
                self.assertEqual(event["acoustic"],"footwell")
            self.assertEqual(head_response(name,0),(0.,0.,0.,0.))
            self.assertEqual(head_response(name,1),(0.,0.,0.,0.))
            self.assertTrue(all(abs(head_response(name,k/100)[2])<.030 for k in range(101)))
        self.assertLess(transfer(.2,False),transfer(.2,True))

    def test_unregistered_episode_cannot_fall_back_to_stock_visuals(self):
        plan=self.plan()
        plan["scenario"]="unregistered"
        with self.assertRaises(ValueError):
            schedule(plan)
