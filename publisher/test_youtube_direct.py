import unittest, tempfile, pathlib,hashlib
from unittest.mock import patch
import youtube_direct as y

class DirectYouTubeTests(unittest.TestCase):
 def test_requires_video_approval(self):
  with tempfile.TemporaryDirectory() as d:
   p=pathlib.Path(d)/"v.mp4";p.write_bytes(b'x'*100001)
   with self.assertRaises(Exception):
    y.validate_video("2026-11-19-brinks-robbery-1950-01-en",{}, {}, {},p)
 def test_bad_id(self):
  with self.assertRaises(ValueError):
   y.validate_video("BAD",{}, {}, {}, "missing.mp4")
 def test_verify_public_is_not_same_as_uploaded(self):
  with patch.object(y,"http_json",return_value={"items":[{"status":{"privacyStatus":"private","uploadStatus":"processed"}}]}):
   self.assertFalse(y.verify_uploaded("dummy","12345678901")["public_confirmed"])
 def test_verify_public(self):
  with patch.object(y,"http_json",return_value={"items":[{"status":{"privacyStatus":"public","uploadStatus":"processed"}}]}):
   self.assertTrue(y.verify_uploaded("dummy","12345678901")["public_confirmed"])
 def test_channel_rejects_other_account(self):
  with patch.object(y,"http_json",return_value={"items":[{"id":"UC123","snippet":{"title":"Not ORYNAX","customUrl":"@other"}}]}):
   with self.assertRaises(RuntimeError):y.verify_channel("dummy")
 def test_channel_accepts_orynax(self):
  with patch.object(y,"http_json",return_value={"items":[{"id":"UC123","snippet":{"title":"ORYNAX","customUrl":"@orynax"}}]}):
   self.assertEqual(y.verify_channel("dummy")["id"],"UC123")
 def test_reupload_post_id_validation(self):
  with patch.object(y,"http_json",return_value={"items":[]}):
   self.assertFalse(y.verify_uploaded("dummy","12345678901")["public_confirmed"])
if __name__=="__main__":unittest.main()
