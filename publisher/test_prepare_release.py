import unittest
from prepare_release import prepare, EPISODE

class ReleaseTest(unittest.TestCase):
    def setUp(self):
        self.manifest = {
            "status": "succeeded",
            "video": {"width": 1080, "height": 1920, "duration_s": 48.03},
            "qa": {"checks": [{"name": n, "passed": True}
                              for n in ("resolution", "duration", "audio_stream", "codec_h264")]},
        }
    def test_release_is_draft(self):
        result = prepare(self.manifest, EPISODE)
        self.assertEqual(set(result["channels"]), {"youtube", "instagram", "tiktok"})
        self.assertFalse(result["editorial_approved"])
        self.assertEqual(result["status"], "DRAFT_NOT_AUTHORIZED")
        self.assertTrue(all("Dramatized" in x["text"] for x in result["channels"].values()))
    def test_bad_audio_fails(self):
        self.manifest["qa"]["checks"][2]["passed"] = False
        with self.assertRaises(ValueError):
            prepare(self.manifest, EPISODE)
    def test_spanish_disallowed(self):
        with self.assertRaises(ValueError):
            prepare(self.manifest, "2026-11-18-jarabo-tintoreria-01")
    def test_wrong_resolution_disallowed(self):
        self.manifest["video"]["width"] = 720
        with self.assertRaises(ValueError):
            prepare(self.manifest, EPISODE)

if __name__ == "__main__":
    unittest.main()
