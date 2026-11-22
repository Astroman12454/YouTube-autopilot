import unittest
from retention_experiment import prepare,measure

class DurationExperimentTests(unittest.TestCase):
 def test_exactly_16_unique_originals_balance_topic_day_slot_and_arm(self):
  trial=prepare()
  a=trial["slots"]
  self.assertEqual(len(a),16)
  self.assertEqual(len({r["case_id"] for r in a}),16)
  self.assertEqual(sum(x["arm"]=="A" for x in a),8)
  self.assertEqual(sum(x["arm"]=="B" for x in a),8)
  self.assertTrue(all(x["approval_status"]=="PENDING_PER_CLAIM_VERIFICATION" for x in a))
  self.assertTrue(all(x["publish_automatically"] is False for x in a))
  self.assertTrue(all(x["publish_same_mp4_to"]==["youtube","tiktok","instagram"] for x in a))
  for day in range(1,5):
   x=[r for r in a if r["day_index"]==day]
   self.assertEqual(len(x),4)
   self.assertEqual(sum(r["arm"]=="A" for r in x),2)
  for slot in range(1,5):
   x=[r for r in a if r["slot_index"]==slot]
   self.assertEqual(len(x),4)
   self.assertEqual(sum(r["arm"]=="A" for r in x),2)
  for pair in {x["pair_id"] for x in a}:
   self.assertEqual({r["arm"] for r in a if r["pair_id"]==pair},{"A","B"})

 def test_measure_refuses_significant_claim_from_small_sample(self):
  posts=[]
  for i in range(3):
   for arm in ("A","B"):
    posts.append({"episode_id":f"{arm}{i}","platform":"tiktok","status":"sent",
                  "narrative_variant":arm,"watch_ratio_milestones":{"24h":.17+(i*.01)}})
  res=measure(posts)
  self.assertEqual(res["tiktok"]["state"],"INSUFFICIENT_OBSERVED_RETENTION")
  self.assertIsNone(res["tiktok"]["delta_B_minus_A"])
  self.assertEqual(res["youtube"]["originals_with_watched_ratio"],{"A":0,"B":0})

 def test_both_arms_require_8_distinct_originals_on_same_platform(self):
  posts=[]
  for i in range(8):
   for arm in ("A","B"):
    posts.append({"episode_id":f"{arm}{i}","platform":"instagram","status":"sent",
                  "narrative_variant":arm,"watch_ratio_milestones":{"24h":.24 if arm=="A" else .31}})
  out=measure(posts)["instagram"]
  self.assertEqual(out["state"],"EXPLORATORY_ASSOCIATION_ONLY")
  self.assertEqual(out["delta_B_minus_A"],.07)
  self.assertIn("not proof",out["limitations"][3])

if __name__=="__main__":unittest.main()
