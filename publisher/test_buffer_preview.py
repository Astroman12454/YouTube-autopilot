import unittest
from buffer_preview import build_preview,video_post_query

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
    def test_exact_utc_custom_schedule(self):
        from datetime import datetime,timezone,timedelta
        due=(datetime.now(timezone.utc)+timedelta(days=2)).isoformat().replace("+00:00","Z")
        q=video_post_query("tiktok",{"title":"Test","text":"Caption"},"https://example.com/x.mp4","channel1",save_to_draft=False,due_at=due)
        self.assertIn("mode: customScheduled dueAt:",q)
        self.assertIn(due,q)
        self.assertNotIn("mode: addToQueue",q)
    def test_past_schedule_blocked(self):
        with self.assertRaises(ValueError):
            video_post_query("tiktok",{"title":"Test","text":"Caption"},"https://example.com/x.mp4","channel1",due_at="2020-01-01T00:00:00Z")
    def test_refuses_approved_package(self):
        x={"status":"DRAFT_NOT_AUTHORIZED","editorial_approved":True,"channels":{}}
        with self.assertRaises(ValueError):
            build_preview(x)
