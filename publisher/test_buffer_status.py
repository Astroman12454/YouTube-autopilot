import unittest
from unittest.mock import patch,MagicMock
from buffer_status import post_status,verify_posts

class PostStatusTests(unittest.TestCase):
 @patch("buffer_status.urllib.request.urlopen")
 def test_exact_status(self,urlopen):
  resp=MagicMock()
  resp.__enter__.return_value=resp
  urlopen.return_value=resp
  with patch("buffer_status.json.load",return_value={"data":{"post":{"id":"p123","status":"scheduled","channelId":"yt","dueAt":"2026-11-19T10:00:00Z","schedulingType":"automatic","externalLink":None}}}):
   self.assertEqual(post_status("p123","key")["status"],"scheduled")
 @patch("buffer_status.urllib.request.urlopen")
 def test_missing_post_fails(self,urlopen):
  resp=MagicMock();resp.__enter__.return_value=resp;urlopen.return_value=resp
  with patch("buffer_status.json.load",return_value={"data":{"post":None}}):
   with self.assertRaises(RuntimeError):post_status("p123","key")
 def test_no_key_fails(self):
  with self.assertRaises(ValueError):post_status("p123","")
 def test_unknown_platform_fails(self):
  with self.assertRaises(ValueError):verify_posts({"fake":"p123"},"key")
if __name__=="__main__":unittest.main()
