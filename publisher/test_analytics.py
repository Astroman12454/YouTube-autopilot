import unittest
from analytics_engine import analyze,normalize_metrics,classify,hashtags
from analytics_collect import ledger_posts,collect

EP="2026-11-18-db-cooper-flight-305-01-en"
def row(network,views,likes,comments,at="2026-11-18T20:00:00+00:00",day="2026-11-17T12:00:00Z"):
 return {"episode_id":EP,"platform":network,"post_id":network+"post","status":"sent",
         "observed_at":at,"sent_at":day,"text":"A case #DBCooper #History",
         "metrics":{"views":views,"reactions":likes,"comments":comments},
         "metrics_updated_at":at}

class AnalyticsTests(unittest.TestCase):
 def test_no_zero_for_missing_metrics(self):
  d=analyze([row("youtube",200,10,5),{**row("instagram",0,0,0),"metrics":None}])
  ig=next(x for x in d["posts"] if x["platform"]=="instagram")
  self.assertTrue(ig["metrics_missing"])
  self.assertIsNone(ig["rates"]["like_per_view"])
 def test_scheduled_zero_metrics_do_not_become_published_results(self):
  old={**row("youtube",0,0,0),"status":"scheduled","sent_at":None}
  new={**old,"observed_at":"2026-11-19T08:00:00+00:00","metrics":None}
  d=analyze([old,new])
  self.assertEqual(d["posts"][0]["metrics"],{})
  self.assertTrue(d["posts"][0]["metrics_missing"])
  self.assertIsNone(d["posts"][0]["rates"]["like_per_view"])
 def test_platform_data_never_mixed(self):
  d=analyze([row("youtube",100,10,5),row("tiktok",500,50,25)])
  self.assertEqual(d["platforms"]["youtube"]["total_observed_views"],100)
  self.assertEqual(d["platforms"]["tiktok"]["total_observed_views"],500)
  self.assertEqual(d["platforms"]["instagram"]["total_observed_views"],0)
 def test_observational_hashtag_rate(self):
  d=analyze([row("youtube",100,10,4)],{EP:{"case_name":"D B Cooper","topic_tags":["unsolved_mystery"]}})
  self.assertEqual(d["hashtags"]["youtube"][0]["posts"],1)
  self.assertEqual(d["hashtags"]["youtube"][0]["evidence"],"insufficient")
  self.assertEqual(d["posts"][0]["rates"]["comment_per_view"],4.0)
 def test_history_preserves_progress(self):
  prev=row("youtube",100,2,1,"2026-11-18T12:00:00+00:00")
  next=row("youtube",200,5,2,"2026-11-19T12:00:00+00:00")
  d=analyze([next,prev])
  self.assertEqual(d["posts"][0]["view_growth_since_first_snapshot"],100)
  self.assertEqual(d["posts"][0]["sample_count"],2)
 def test_ledger_claim_is_not_enough_without_post_id(self):
  h="ORYNAX-PUBLISH-CLAIM:"+EP+":youtube:"+"a"*64
  self.assertEqual(ledger_posts([h]),[])
  self.assertEqual(len(ledger_posts([h+" / BUFFER_POST_ID:abc123"])),1)
 def test_ledger_conflict_rejected(self):
  prefix="ORYNAX-PUBLISH-CLAIM:"+EP+":youtube:"+"a"*64+" / BUFFER_POST_ID:"
  with self.assertRaises(ValueError):ledger_posts([prefix+"id1",prefix+"id2"])
 def test_read_only_network_adapter(self):
  lid=[{"episode_id":EP,"platform":"youtube","post_id":"abc"}]
  result=collect(lid,lambda pid:{"id":pid,"channelService":"youtube","status":"sent",
             "sentAt":"2026-11-17T12:00:00Z","metrics":[{"type":"views","value":300},
             {"type":"reactions","value":15},{"type":"comments","value":0}],
             "metricsUpdatedAt":"2026-11-18T20:00:00Z"})
  self.assertEqual(result["snapshots"][0]["metrics"]["comments"],0)
  self.assertEqual(result["snapshots"][0]["metrics"]["views"],300)
 def test_missing_metric_not_zero(self):
  x=collect([{"episode_id":EP,"platform":"youtube","post_id":"a"}],
            lambda pid:{"id":pid,"status":"sent","metrics":None})
  self.assertIsNone(x["snapshots"][0]["metrics"])
 def test_category_tags_override(self):
  self.assertEqual(classify("anything",["kidnapping"]),["kidnapping"])
  self.assertIn("#history",hashtags("Hello #History #history #TrueCrime"))
 def test_bad_network_flagged(self):
  x=collect([{"episode_id":EP,"platform":"youtube","post_id":"id1"}],
            lambda pid:{"id":pid,"channelService":"instagram","metrics":[]})
  self.assertEqual(len(x["errors"]),1)



class WatchRatioTests(unittest.TestCase):
    def test_watch_ratio(self):
        from analytics_engine import watch_ratio
        self.assertEqual(watch_ratio({"averageTimeWatched":5.9},42.8),0.138)
        self.assertIsNone(watch_ratio({"averageTimeWatched":None},42.8))
        self.assertIsNone(watch_ratio({"averageTimeWatched":5.9},None))

if __name__=="__main__":unittest.main()
