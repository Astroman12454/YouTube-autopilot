import unittest
from prepare_release import prepare, EPISODE, counted_length

class ReleaseTest(unittest.TestCase):
    def setUp(self):
        self.manifest={"episode_id":EPISODE,"status":"succeeded",
          "video":{"width":1080,"height":1920,"duration_s":48.03},
          "disclosure":{"synthetic_media":True},
          "qa":{"checks":[{"name":n,"passed":True} for n in ("resolution","duration","audio_stream","codec_h264")]}}
        self.editorial={"episode_id":EPISODE,"brand":"ORYNAX","language":"en","editorial_approved":False,
          "case_name":"Test Case","verified_summary":"This is a factual summary supplied in a vetted editorial brief.",
          "sources":["https://example.org/source"],
          "hooks":{"youtube":"A documented crime from 1958","tiktok":"A mysterious clue 🔎","instagram":"Evidence revealed: one case"},
          "hashtags":{"youtube":["#TrueCrime","#Shorts"],"tiktok":["#TrueCrimeTok","#Orynax"],
            "instagram":["#CrimeHistory","#Orynax"]}}
    def run_release(self, episode=None):
        return prepare(self.manifest,episode or EPISODE,self.editorial)
    def test_release_is_draft(self):
        r=self.run_release()
        self.assertEqual(set(r["channels"]),{"youtube","instagram","tiktok"})
        self.assertFalse(r["editorial_approved"])
        self.assertEqual(r["status"],"DRAFT_NOT_AUTHORIZED")
        self.assertEqual(len({x["title"] for x in r["channels"].values()}),3)
        self.assertTrue(all("Illustrated reconstruction based on public sources" in x["text"] for x in r["channels"].values()))
        self.assertTrue(all("https://example.org/source" in x["text"] for x in r["channels"].values()))
        self.assertTrue(all("\n" in x["text"] for x in r["channels"].values()))
    def test_bad_audio_fails(self):
        self.manifest["qa"]["checks"][2]["passed"]=False
        with self.assertRaises(ValueError):self.run_release()
    def test_spanish_disallowed(self):
        with self.assertRaises(ValueError):self.run_release("2026-11-18-jarabo-tintoreria-01")
    def test_wrong_resolution_disallowed(self):
        self.manifest["video"]["width"]=720
        with self.assertRaises(ValueError):self.run_release()
    def test_arbitrary_episode(self):
        ep="2026-12-01-another-case-en"
        self.editorial["episode_id"]=ep
        self.manifest["episode_id"]=ep
        self.assertEqual(self.run_release(ep)["episode_id"],ep)
    def test_missing_brief_fails(self):
        with self.assertRaises(ValueError):prepare(self.manifest,EPISODE)
    def test_missing_sources_fails(self):
        self.editorial["sources"]=[]
        with self.assertRaises(ValueError):self.run_release()
    def test_duplicate_hooks_fails(self):
        self.editorial["hooks"]["tiktok"]=self.editorial["hooks"]["youtube"]
        with self.assertRaises(ValueError):self.run_release()
    def test_wrong_brand_fails(self):
        self.editorial["brand"]="RINAX"
        with self.assertRaises(ValueError):self.run_release()
    def test_invalid_video_url_fails(self):
        with self.assertRaises(ValueError):
            prepare(self.manifest,EPISODE,self.editorial,"https://example.org/test.mp4?exp=1234")
    def test_unicode_length(self):
        self.assertEqual(counted_length("instagram","A\nB"),4)
        self.assertEqual(counted_length("tiktok","🔎"),2)

if __name__=="__main__":
    unittest.main()
