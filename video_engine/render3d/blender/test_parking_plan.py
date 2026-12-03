import json
import subprocess
from array import array
from pathlib import Path
from tempfile import TemporaryDirectory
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

    def test_breaths_approach_without_filling_the_final_silence(self):
        timeline=episode.audio_timeline(self.shots,self.bounds,"pov")
        three=[e for e in timeline["events"] if e["type"]=="listener_breath" and e["pan"]>0]
        self.assertEqual([e["acoustic"] for e in three],["distant","passage","near"])
        self.assertEqual([e["gain"] for e in three],sorted(e["gain"] for e in three))
        self.assertEqual([e["pan"] for e in three],sorted(e["pan"] for e in three))
        self.assertLess(three[-1]["frame"]+three[-1]["durationFrames"],timeline["masterSilence"][0]["from"])


    def test_silence_gate_preserves_stereo_before_and_after(self):
        blank="anullsrc=r=48000:cl=stereo:d=0.5"
        stereo="aevalsrc=0.06*sin(2*PI*240*t)|0.01*sin(2*PI*410*t):s=48000:d=0.5"
        peaks=[]
        with TemporaryDirectory() as temp:
            voice=Path(temp)/"silence.wav"
            score=Path(temp)/"score.wav"
            # Use PCM files like production. Concurrent lavfi inputs can deliver EOF out of order.
            for source,stem in ((blank,voice),(stereo,score)):
                subprocess.run(["ffmpeg","-v","error","-f","lavfi","-i",source,"-ac","2",str(stem)],check=True)
            for present in (False,True):
                graph=mix_graph(False,True,silence=[(.2,.3)],present_score=present)
                output=subprocess.check_output(["ffmpeg","-v","error","-i",str(voice),"-i",str(score),"-i",str(voice),
                       "-filter_complex",graph,"-map","[a]","-ac","2","-f","s16le","pipe:1"])
                pcm=array("h",output)
                self.assertEqual(len(pcm),48000)
                self.assertTrue(any(l!=r for l,r in zip(pcm[:18000:2],pcm[1:18000:2])))
                self.assertFalse(any(pcm[20160:27840]))
                self.assertTrue(any(l!=r for l,r in zip(pcm[30000::2],pcm[30001::2])))
                peaks.append(max(map(abs,pcm[:18000])))
        self.assertGreater(peaks[1],1.3*peaks[0])
