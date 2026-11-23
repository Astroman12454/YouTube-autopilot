"""Separate, age-matched engagement analysis without invented likes."""
import unittest
from analytics_engine import like_ratio_age_milestones, analyze
from learning_advisor import advise

def sample(ep, views=100, likes=10, source="youtube_studio_export"):
    return {"episode_id":ep,"post_id":"id_"+ep,"platform":"youtube",
            "status":"sent","source":source,"text":"True crime",
            "sent_at":"2026-11-20T12:00:00Z",
            "metrics_updated_at":"2026-11-21T12:00:00Z",
            "observed_at":"2026-11-21T12:05:00Z",
            "metrics":{"views":views,"reactions":likes}}

class VisualEngagementTests(unittest.TestCase):
    def test_like_ratio_requires_same_snapshot(self):
        rows=[sample("one",200,20)]
        self.assertEqual(like_ratio_age_milestones(rows,"2026-11-22T10:00:00Z")["24h"],10.0)
        rows[0]["metrics"]["reactions"]=None
        self.assertIsNone(like_ratio_age_milestones(rows,"2026-11-22T10:00:00Z")["24h"])

    def test_delayed_buffer_zero_does_not_become_evidence(self):
        row=sample("one",110,0,source="buffer")
        self.assertIsNone(like_ratio_age_milestones([row],"2026-11-23T10:00:00Z")["24h"])

    def test_five_originals_allow_exploration_but_not_auto_edit(self):
        rows=[sample("ep"+str(i),100+i*10,9+i) for i in range(5)]
        meta={r["episode_id"]:{"visual_progression_features":{
            "actor_action_mix":"action_led"}} for r in rows}
        result=analyze(rows,asof="2026-11-22T10:00:00Z",manifest_meta=meta)
        self.assertEqual(len(result["posts"]),5)
        summary=result["learning"]["youtube"]
        self.assertEqual(summary["likes_24h_observed"],5)
        self.assertEqual(summary["retention_24h_observed"],0)
        candidate=next(x for x in summary["feature_cohorts"]
                       if x["feature"]=="story_visual:actor_action_mix:action_led")
        self.assertEqual(candidate["originals_with_like_ratio_24h"],5)
        self.assertEqual(candidate["originals"],0)
        self.assertEqual(candidate["status"],"EXPLORATORY_ASSOCIATION_ONLY")
        self.assertEqual(summary["experiment_questions"],[])

    def test_repeated_polls_of_one_video_are_not_new_samples(self):
        post={"episode_id":"one","platform":"tiktok","status":"sent",
              "view_milestones":{"24h":100},
              "like_per_view_milestones":{"24h":8},
              "visual_progression_features":{"camera_mix":"varied"}}
        report=advise([post]*5)
        item=next(x for x in report["tiktok"]["feature_cohorts"]
                  if x["feature"]=="story_visual:camera_mix:varied")
        self.assertEqual(item["originals_with_like_ratio_24h"],1)
        self.assertEqual(item["status"],"INSUFFICIENT_SAMPLE")

if __name__=="__main__":
    unittest.main()
