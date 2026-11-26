import tempfile, unittest, wave
from pathlib import Path
from array import array
from video_engine.illustrated2d.soundscape import render_soundscape, music_expression, RATE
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
    def test_music(self):
        self.assertEqual(music_expression({"fps":30,"sections":[]}),"1")
        self.assertIn("clip",music_expression({"fps":30,"sections":[{"from":0,"to":30,"musicGain":1},{"from":30,"to":60,"musicGain":0}]}))
if __name__=="__main__":unittest.main()
