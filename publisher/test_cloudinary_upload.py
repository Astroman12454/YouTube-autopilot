import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch, MagicMock
from cloudinary_upload import (
    deterministic_id, signed_params, validate_episode, validate_local_video,
    multipart, upload, check_hosted_video
)

class CloudinaryUploadTests(unittest.TestCase):
    def setUp(self):
        self.dir = tempfile.TemporaryDirectory()
        self.file = Path(self.dir.name) / "final.mp4"
        self.file.write_bytes(b"0" * 160_000)
    def tearDown(self):
        self.dir.cleanup()
    def test_deterministic_id(self):
        a = deterministic_id("2026-11-18-demo-en", "a" * 64)
        self.assertEqual(a, "orynax/episodes/2026-11-18-demo-en/" + "a" * 20)
    def test_episode_rejects_bad_path(self):
        with self.assertRaises(ValueError):
            validate_episode("../bad/episode")
    def test_hash_matches_file(self):
        file, size, digest = validate_local_video(self.file)
        self.assertEqual(size, 160_000)
        self.assertEqual(len(digest), 64)
    def test_dryrun_uses_no_network(self):
        with patch("cloudinary_upload.urllib.request.urlopen") as u:
            result = upload(self.file, "2026-11-18-demo-en", "", "", "", execute=False)
            self.assertFalse(result["uploaded"])
            self.assertNotIn("secure_url", result)
            u.assert_not_called()
    def test_rejects_too_small(self):
        self.file.write_bytes(b"x")
        with self.assertRaises(ValueError):
            validate_local_video(self.file)
    def test_sign_sorted(self):
        self.assertEqual(signed_params({"b": "2", "a": "1"}, "secret"),
                         signed_params({"a": "1", "b": "2"}, "secret"))
    def test_multipart_contains_file(self):
        body, content_type = multipart({"api_key": "123"}, "file", "final.mp4", b"FAKE")
        self.assertIn(b"FAKE", body)
        self.assertIn("multipart/form-data", content_type)
    def test_invalid_host(self):
        with self.assertRaises(ValueError):
            check_hosted_video("https://evil.test/videofile.mp4", "demo")
    def test_rejects_signed_delivery_url(self):
        with self.assertRaises(ValueError):
            check_hosted_video("https://res.cloudinary.com/demo/video/upload/v1/asset.mp4?expire=1", "demo")
    @patch("cloudinary_upload.urllib.request.urlopen")
    def test_upload_and_verify_response(self, urlopen):
        import hashlib
        sha = hashlib.sha256(self.file.read_bytes()).hexdigest()
        asset = {"secure_url":f"https://res.cloudinary.com/demo/video/upload/v10/orynax/episodes/2026-11-18-demo-en/{sha[:20]}.mp4",
                 "resource_type":"video","public_id":f"orynax/episodes/2026-11-18-demo-en/{sha[:20]}",
                 "bytes":160_000,"version":10}
        mock = MagicMock()
        mock.__enter__.return_value=mock
        urlopen.return_value=mock
        with patch("cloudinary_upload.json.load",return_value=asset):
            data=upload(self.file,"2026-11-18-demo-en","demo","key","secret",execute=True,verify_url=False)
        self.assertTrue(data["uploaded"])
        self.assertEqual(data["secure_url"], asset["secure_url"])
    @patch("cloudinary_upload.urllib.request.urlopen")
    def test_upload_inconsistent_response(self, urlopen):
        mock = MagicMock()
        mock.__enter__.return_value=mock
        urlopen.return_value=mock
        with patch("cloudinary_upload.json.load",return_value={"bytes":10}):
            with self.assertRaises(RuntimeError):
                upload(self.file,"2026-11-18-demo-en","demo","key","secret",execute=True,verify_url=False)

if __name__ == "__main__":
    unittest.main()
