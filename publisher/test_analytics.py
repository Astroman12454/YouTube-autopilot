import unittest
from analytics_engine import analyze,normalize_metrics,classify,hashtags
from analytics_collect import ledger_posts,collect,production_posts,merge_ledgers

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
 def test_production_episodes_are_tracked(self):
  import json,tempfile,pathlib
  with tempfile.TemporaryDirectory() as d:
   ep=pathlib.Path(d)/"hold-to-open";ep.mkdir()
   (ep/"publicacion.json").write_text(json.dumps({"title":"T","buffer_post_ids":{"tiktok":"abc123","instagram":"bad id!"}}))
   (pathlib.Path(d)/"draft").mkdir();(pathlib.Path(d)/"draft"/"publicacion.json").write_text("{}")
   got=production_posts(d)
  self.assertEqual(got,[{"episode_id":"hold-to-open","platform":"tiktok","post_id":"abc123"}])
  merged=merge_ledgers([{"episode_id":"x-en","platform":"youtube","post_id":"p1"}],got)
  self.assertEqual(len(merged),2)
  with self.assertRaises(ValueError):merge_ledgers(got,[{"episode_id":"hold-to-open","platform":"tiktok","post_id":"other"}])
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




class MetricFreshnessAndNativeTests(unittest.TestCase):
 def observation(self,source,views,updated,observed="2026-11-22T12:00:00Z",status="sent"):
  return {"episode_id":EP,"platform":"youtube","post_id":"youtube-buffer-1",
          "status":status,"sent_at":"2026-11-21T12:00:00Z",
          "observed_at":observed,"metrics_updated_at":updated,
          "source":source,"text":"A sourced #Orynax case",
          "metrics":{"views":views,"reactions":0,"comments":0}}

 def test_old_buffer_zero_is_delayed_not_real_zero(self):
  from analytics_quality import reconcile
  old=self.observation("buffer_graphql_personal_key",0,"2026-11-21T12:05:00Z")
  latest=reconcile([old],"2026-11-22T12:00:00Z")
  self.assertIsNone(latest["metrics"]["views"])
  self.assertEqual(latest["metric_status"]["views"],"delayed")
  row=analyze([old],asof="2026-11-22T12:00:00Z")["posts"][0]
  self.assertIsNone(row["metrics"]["views"])
  self.assertEqual(row["metrics_quality_status"],"delayed")
  self.assertTrue(row["metrics_missing"])

 def test_fresh_confirmed_zero_is_preserved(self):
  from analytics_quality import reconcile
  row=self.observation("buffer_graphql_personal_key",0,"2026-11-22T11:50:00Z")
  observed=reconcile([row],"2026-11-22T12:00:00Z")
  self.assertEqual(observed["metrics"]["views"],0)
  self.assertEqual(observed["metric_status"]["views"],"confirmed")

 def test_native_metric_wins_and_preserves_buffer_post_link(self):
  native=self.observation("youtube_studio_export",241,"2026-11-22T11:45:00Z")
  native["native_post_id"]="YouTube-video-876"
  native["metrics"].update({"averageTimeWatched":12.3,"completionRate":38.0})
  buffer=self.observation("buffer_graphql_personal_key",0,"2026-11-21T12:05:00Z")
  result=analyze([buffer,native],asof="2026-11-22T12:00:00Z",
                 manifest_meta={EP:{"engine_commit":"abc456","engine_version":"orynax-v2",
                                    "narrative_variant":"B","visual_variant":"cinematic"}})
  row=result["posts"][0]
  self.assertEqual(len(result["posts"]),1)
  self.assertEqual(row["post_id"],"youtube-buffer-1")
  self.assertEqual(row["metrics"]["views"],241)
  self.assertEqual(row["metrics"]["averageTimeWatched"],12.3)
  self.assertEqual(row["metric_sources"]["views"],"youtube_studio_export")
  self.assertEqual(row["engine_commit"],"abc456")
  self.assertEqual(row["narrative_variant"],"B")

 def test_prepublication_timestamp_never_counts_as_live_views(self):
  raw=self.observation("buffer_graphql_personal_key",0,"2026-11-21T11:59:00Z")
  from analytics_quality import reconcile
  x=reconcile([raw],"2026-11-22T12:00:00Z")
  self.assertIsNone(x["metrics"]["views"])
  self.assertEqual(x["metric_status"]["views"],"delayed")

 def test_matched_age_windows_have_no_invented_1h_or_6h(self):
  from analytics_quality import milestones
  rows=[self.observation("buffer_graphql_personal_key",100,
                         "2026-11-22T12:30:00Z")]
  out=milestones(rows,"2026-11-22T13:00:00Z")
  self.assertEqual(out["24h"],100)
  self.assertIsNone(out["1h"])
  self.assertIsNone(out["6h"])
  self.assertIsNone(out["72h"])

 def test_native_import_rejects_wrong_platform_and_timestamp(self):
  from native_metrics import validate
  obj=self.observation("youtube_studio_export",200,"2026-11-22T10:00:00Z")
  obj["native_post_id"]="native123"
  ok=validate(obj)
  self.assertEqual(ok["metrics"]["views"],200)
  bad={**obj,"platform":"tiktok"}
  with self.assertRaises(ValueError):validate(bad)
  bad={**obj,"metrics_updated_at":"2026-11-21T11:00:00Z"}
  with self.assertRaises(ValueError):validate(bad)

 def test_positive_historical_count_remains_observed_but_tagged_delayed(self):
  raw=self.observation("buffer_graphql_personal_key",75,"2026-11-21T12:05:00Z")
  row=analyze([raw],asof="2026-11-22T12:00:00Z")["posts"][0]
  self.assertEqual(row["metrics"]["views"],75)
  self.assertEqual(row["metrics_quality_status"],"delayed")




class LearningAdvisorTests(unittest.TestCase):
 def test_weak_and_cross_platform_groups_do_not_trigger_automated_edits(self):
  from learning_advisor import advise
  rows=[{"episode_id":"ep1","platform":"tiktok","status":"sent",
         "topics":["historical_homicide"],"hook_type":"factual_conflict",
         "narrative_modules":[{"module":"timeline_build"}],"scene_types":["reconstruction_3d"],
         "video_duration_s":30,"view_milestones":{"24h":230},
         "watch_ratio_milestones":{"24h":.23}}]
  out=advise(rows)
  self.assertEqual(out["tiktok"]["retention_24h_observed"],1)
  self.assertEqual(out["tiktok"]["experiment_questions"],[])
  self.assertEqual(out["youtube"]["retention_24h_observed"],0)
  self.assertTrue(all(row["status"]=="INSUFFICIENT_SAMPLE"
                      for row in out["tiktok"]["feature_cohorts"]))

 def test_measured_age_windows_feed_ratio_24h_without_guessing_missing_1h(self):
  base=row("tiktok",140,4,1,at="2026-11-18T12:02:00Z",
           day="2026-11-17T12:00:00Z")
  base["metrics_updated_at"]="2026-11-18T12:02:00Z"
  base["metrics"]["averageTimeWatched"]=8.0
  result=analyze([base],durations={EP:40},
                 asof="2026-11-18T12:30:00Z")
  p=result["posts"][0]
  self.assertEqual(p["watch_ratio_milestones"]["24h"],.2)
  self.assertIsNone(p["watch_ratio_milestones"]["1h"])
  self.assertIsNone(p["watch_ratio_milestones"]["6h"])
  self.assertIn("learning",result)
if __name__=="__main__":unittest.main()
