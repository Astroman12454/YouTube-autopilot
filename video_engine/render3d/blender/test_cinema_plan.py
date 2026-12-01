import json
from pathlib import Path
import tempfile
import unittest
import wave
from array import array

import cinema_plan as episode
from video_engine.illustrated2d.horror_score import RATE,render_score


class CinemaPlanTests(unittest.TestCase):
    def setUp(self):
        plan=Path(__file__).resolve().parents[3]/"preproduction/row-seven-voice-request.json"
        self.shots,self.boundaries=episode.schedule(json.loads(plan.read_text()),"pov")
        self.timeline=episode.audio_timeline(self.shots,self.boundaries,"pov")

    def test_one_camera_and_one_seat_event(self):
        self.assertEqual(self.shots,[("continuous",0,self.boundaries[-1],0)])
        cues=episode.marks(self.boundaries)
        self.assertLess(max(cues["steps"]),min(cues["other"]))
        self.assertEqual([e["frame"] for e in self.timeline["events"] if e["type"]=="seat_creak"],[cues["seat"]])

    def test_score_has_notes_without_gaps(self):
        score=self.timeline["score"]
        self.assertEqual((score[0]["from"],score[0]["to"]),(0,self.boundaries[-1]))
        data={"id":"auditorium-test","fps":30,"frames":120,
              "score":[{"from":0,"to":120,"kind":"after_hours","energy":.59}]}
        with tempfile.TemporaryDirectory() as folder:
            out=Path(folder)/"score.wav"
            render_score(data,out)
            with wave.open(str(out),"rb") as wav:
                self.assertEqual(wav.getnframes(),4*RATE)
                samples=array("h")
                samples.frombytes(wav.readframes(4*RATE))
        for start in range(0,len(samples),2*RATE):
            window=samples[start:start+2*RATE]
            rms=(sum(s*s for s in window)/len(window))**.5
            self.assertGreater(rms,.032*32767)
