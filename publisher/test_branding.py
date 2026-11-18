import tempfile
import unittest
from pathlib import Path
try:
 from branding import artwork,make_assets
except ImportError:
 artwork=None
class BrandingTests(unittest.TestCase):
 @unittest.skipIf(artwork is None,"Pillow not installed in local runner")
 def test_original_art_dimensions(self):
  im=artwork("A Real Case Title","Historical documentary","2026-11-18-story-en")
  self.assertEqual(im.size,(1080,1920))
 @unittest.skipIf(artwork is None,"Pillow not installed in local runner")
 def test_assets_include_cover_story_and_logo(self):
  with tempfile.TemporaryDirectory() as td:
   d={"episode_id":"2026-11-18-story-en","brand":"ORYNAX","hooks":{"youtube":"A Case","instagram":"An Investigation"},"case_name":"Case study"}
   a=make_assets("2026-11-18-story-en",d,td)
   self.assertEqual(len(a["assets"]),3)
   for item in a["assets"]: self.assertTrue((Path(td)/item).exists())
 @unittest.skipIf(artwork is None,"Pillow not installed in local runner")
 def test_bad_episode_refused(self):
  with self.assertRaises(ValueError):artwork("Title","Subtitle","../bad")
if __name__=="__main__":unittest.main()
