import json,tempfile,unittest
from pathlib import Path
from research_scout import SOURCE_REGISTRY,create_research_inbox,fetch_primary
class ScoutTests(unittest.TestCase):
 def test_registry_contains_only_fbi_history(self):
  self.assertTrue(all(c["url"].startswith("https://www.fbi.gov/history/cases-and-criminals/") for c in SOURCE_REGISTRY))
 def test_fail_closed_if_fetch_broken(self):
  with tempfile.TemporaryDirectory() as td:
   r=create_research_inbox(td,fetch=lambda url: (_ for _ in ()).throw(RuntimeError("No connection")))
   self.assertEqual(r["candidates"],[])
   self.assertEqual(len(r["failed"]),len(SOURCE_REGISTRY))
 def test_packets_do_not_claim_approval(self):
  with tempfile.TemporaryDirectory() as td:
   r=create_research_inbox(td,fetch=lambda url:"Primary source excerpt "*50)
   self.assertEqual(len(r["candidates"]),len(SOURCE_REGISTRY))
   d=json.loads((Path(td)/(SOURCE_REGISTRY[0]["case_id"]+".json")).read_text())
   self.assertFalse(d["video_generation_allowed"])
   self.assertFalse(d["publication_allowed"])
   self.assertEqual(d["fact_check_status"],"NOT_REVIEWED")
   self.assertIn("visual_preproduction",d)
   self.assertFalse(d["visual_preproduction"]["ready_for_video"])
   self.assertTrue(d["visual_preproduction"]["required_next"])
 def test_only_approved_domain(self):
  with self.assertRaises(ValueError):fetch_primary("https://example.com")
if __name__=="__main__":unittest.main()
