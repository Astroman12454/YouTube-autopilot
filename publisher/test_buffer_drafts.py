import unittest
from unittest.mock import patch
from buffer_drafts import identify_accounts, create_drafts, validate_release

class BufferDraftTests(unittest.TestCase):
    def setUp(self):
        self.channels=[{"service":"youtube","name":"Orynax","id":"yt"},
                       {"service":"instagram","name":"orynaxx","id":"ig"},
                       {"service":"tiktok","name":"orynaxx","id":"tt"}]
        self.release={"episode_id":"2026-11-18-jarabo-drycleaner-01-en",
                      "status":"DRAFT_NOT_AUTHORIZED","editorial_approved":False,
                      "technical_qa_passed":True,"synthetic_media":True,
                      "video_url":"https://res.cloudinary.com/demo/video/upload/v5/example.mp4",
                      "channels":{
                          "youtube":{"title":"Test case","text":"Case summary. #TrueCrime"},
                          "instagram":{"title":"Instagram case","text":"Case summary #Orynax"},
                          "tiktok":{"title":"TikTok case","text":"Case summary #Crime"}
                      }}
    def test_resolves_verified_accounts(self):
        self.assertEqual(identify_accounts(self.channels),{"youtube":"yt","instagram":"ig","tiktok":"tt"})
    def test_refuses_lookalike_account(self):
        self.channels[0]["name"]="Orynax_2"
        with self.assertRaises(ValueError):identify_accounts(self.channels)
    def test_refuses_duplicate_channel(self):
        self.channels.append(self.channels[0])
        with self.assertRaises(ValueError):identify_accounts(self.channels)
    def test_refuses_missing_media(self):
        self.release["video_url"]=""
        with self.assertRaises(ValueError):validate_release(self.release)
    def test_refuses_missing_qa(self):
        self.release["technical_qa_passed"]=False
        with self.assertRaises(ValueError):validate_release(self.release)
    def test_dryrun_cannot_call_buffer(self):
        with patch("buffer_drafts.graphql") as graphql:
            out=create_drafts(self.release,{"youtube":"yt","instagram":"ig","tiktok":"tt"},"",False)
            self.assertFalse(out["executed"])
            self.assertEqual(len(out["posts"]),3)
            graphql.assert_not_called()
    @patch("buffer_drafts.graphql",return_value="draft123")
    def test_explicit_draft_creation(self,graphql):
        out=create_drafts(self.release,{"youtube":"yt","instagram":"ig","tiktok":"tt"},"secret",True)
        self.assertEqual(graphql.call_count,3)
        self.assertTrue(all(x["status"]=="created_draft" for x in out["posts"].values()))
        for call in graphql.call_args_list:
            self.assertIn("saveToDraft: true",call.args[0])

if __name__=="__main__":
    unittest.main()
