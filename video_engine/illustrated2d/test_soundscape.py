import tempfile, unittest, wave
from pathlib import Path
from array import array
from video_engine.illustrated2d.soundscape import render_soundscape, music_expression, mix_spatial, effect, RATE
class SoundscapeTest(unittest.TestCase):
    def test_timed_stereo_and_headroom(self):
        data={"fps":30,"frames":30,"events":[{"type":"knock","frame":15,"pan":-1}]}
        with tempfile.TemporaryDirectory() as tmp:
            p=Path(tmp)/"fx.wav";render_soundscape(data,p)
            with wave.open(str(p),"rb") as f:
                self.assertEqual(f.getnchannels(),2);self.assertEqual(f.getnframes(),RATE)
                pcm=array("h");pcm.frombytes(f.readframes(RATE))
            self.assertFalse(any(pcm[:RATE]));self.assertTrue(any(pcm[RATE::2]));self.assertFalse(any(pcm[1::2]))
            self.assertLessEqual(max(map(abs,pcm)),round(.65*32767))
    def test_spatial_reflections_stay_inside_authored_cutoff(self):
        pcm=array("f",[0])*(RATE*2)
        limit=round(.15*RATE)
        mix_spatial(pcm,[1.0]+[0.0]*240,0,limit,1.0,-.5,"shaft")
        first_right=next(i for i,v in enumerate(pcm[1::2]) if v)
        self.assertGreater(first_right,0)
        self.assertGreater(pcm[0],pcm[2*first_right+1])
        self.assertTrue(any(pcm[2*round(.056*RATE):2*limit]))
        self.assertFalse(any(pcm[2*limit:]))

    def test_listener_breath_and_gasp_are_deterministic_and_distinct(self):
        settings={"seconds":.40,"effort":.78}
        breath=list(effect("listener_breath",25,performance=settings))
        gasp=list(effect("listener_gasp",25,performance=settings))
        self.assertEqual(len(breath),round(.40*RATE))
        self.assertEqual(breath,list(effect("listener_breath",25,performance=settings)))
        self.assertNotEqual(breath,list(effect("listener_breath",88,performance=settings)))
        self.assertGreater(max(map(abs,gasp)),max(map(abs,breath)))
        self.assertEqual(breath[0],0.)
        self.assertLess(abs(breath[-1]),.001)

    def test_boot_sounds_separate_ascent_from_descent(self):
        ascent=list(effect("step",6,"concrete",performance={"style":"boot","climb":True}))
        descent=list(effect("step",6,"concrete",performance={"style":"boot","climb":False}))
        self.assertEqual(len(ascent),len(descent))
        self.assertNotEqual(ascent,descent)
        self.assertNotEqual(ascent,list(effect("step",7,"concrete",performance={"style":"boot","climb":True})))
        self.assertGreater(max(map(abs,descent)),max(map(abs,ascent)))

    def test_music(self):
        self.assertEqual(music_expression({"fps":30,"sections":[]}),"1")
        self.assertIn("clip",music_expression({"fps":30,"sections":[{"from":0,"to":30,"musicGain":1},{"from":30,"to":60,"musicGain":0}]}))
if __name__=="__main__":unittest.main()
