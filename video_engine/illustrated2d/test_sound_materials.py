import math, unittest
from video_engine.illustrated2d.soundscape import SOUNDS, effect
class SoundMaterialTests(unittest.TestCase):
    def test_catalog_samples(self):
        for name in SOUNDS:
            values=list(effect(name, 1))
            self.assertTrue(values and all(math.isfinite(v) for v in values),name)
            self.assertGreater(max(map(abs,values)),0,name)
    def test_surface_difference(self):
        self.assertNotEqual(list(effect("step",1,"carpet")),list(effect("step",1,"metal")))
if __name__=="__main__":unittest.main()
