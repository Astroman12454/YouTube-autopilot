import unittest
from buffer_preview import build_preview

class PreviewTest(unittest.TestCase):
    def test_preview_never_authorizes(self):
        x={"status":"DRAFT_NOT_AUTHORIZED","editorial_approved":False,
           "video_url":"","channels":{p:{"text":"test"} for p in ("youtube","tiktok","instagram")}}
        r=build_preview(x)
        self.assertTrue(all(not i["ready"] for i in r.values()))
        self.assertTrue(all(i["missing"] == ["public MP4 URL"] for i in r.values()))
    def test_query_is_offline(self):
        x={"status":"DRAFT_NOT_AUTHORIZED","editorial_approved":False,
           "video_url":"https://example.com/final.mp4",
           "channels":{p:{"title":"Sample documentary","text":"Line \"1\""} for p in ("youtube","tiktok","instagram")}}
        r=build_preview(x,{p:"test-channel" for p in x["channels"]})
        self.assertTrue(all(v["operation"]=="OFFLINE_PREVIEW_ONLY" and not v["ready"] for v in r.values()))
        self.assertIn('\\\"',r["youtube"]["graphql"])
    def test_refuses_approved_package(self):
        x={"status":"DRAFT_NOT_AUTHORIZED","editorial_approved":True,"channels":{}}
        with self.assertRaises(ValueError):
            build_preview(x)
