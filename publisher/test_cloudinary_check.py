import unittest
from unittest.mock import patch, MagicMock
from cloudinary_check import verify

class CloudinaryTest(unittest.TestCase):
    def test_missing_api_key(self):
        with self.assertRaises(ValueError):
            verify("samplecloud", "", "secret")
    def test_cloud_name_injection(self):
        with self.assertRaises(ValueError):
            verify("../bad", "123", "secret")
    @patch("cloudinary_check.urllib.request.urlopen")
    def test_ping_success(self, urlopen):
        result=MagicMock()
        result.__enter__.return_value = result
        with patch("cloudinary_check.json.load",return_value={"status":"ok"}):
            urlopen.return_value=result
            self.assertTrue(verify("samplecloud","123","xyz"))
            request=urlopen.call_args.args[0]
            self.assertEqual(request.get_method(),"GET")
            self.assertEqual(request.full_url,"https://api.cloudinary.com/v1_1/samplecloud/ping")
    @patch("cloudinary_check.urllib.request.urlopen")
    def test_ping_bad_response(self, urlopen):
        result=MagicMock()
        result.__enter__.return_value=result
        with patch("cloudinary_check.json.load",return_value={"status":"failed"}):
            urlopen.return_value=result
            with self.assertRaises(RuntimeError):
                verify("samplecloud","123","xyz")

if __name__=="__main__":
    unittest.main()
