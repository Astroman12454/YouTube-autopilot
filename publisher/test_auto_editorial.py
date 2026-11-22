import unittest
from auto_editorial import build,hashtag
EP="2026-11-18-test-case-01-en"
class AutoEditorialTests(unittest.TestCase):
 def setUp(self):
  self.sb={"episode_id":EP,"language":"en-US","content_profile":"true_crime",
   "case":{"title":"Test Museum Heist"},
   "sources":[{"source_id":"fbi","primary":True,"independence_group":"fbi",
               "url":"https://www.fbi.gov/history/cases-and-criminals/isabella-stewart-gardner-museum-heist"}],
   "claims":[{"claim_id":"c1","status":"verified_fact","impact":"high","source_ids":["fbi"],
              "text":"In 1990, two men entered a museum while dressed as police officers"},
             {"claim_id":"c2","status":"verified_fact","impact":"medium","source_ids":["fbi"],
              "text":"Thirteen works of art were taken from the museum"},
             {"claim_id":"c3","status":"verified_fact","impact":"high","source_ids":["fbi"],
              "text":"The FBI continues to investigate the theft of these paintings"}]}
 def test_generates_three_platform_metadata(self):
  r=build(self.sb)
  self.assertFalse(r["editorial_approved"])
  self.assertEqual(set(r["hooks"]),{"youtube","tiktok","instagram"})
  self.assertEqual(len(set(r["hooks"].values())),3)
  self.assertTrue(r["verified_summary"].startswith("In 1990"))
  self.assertTrue(r["hooks"]["youtube"].startswith("In 1990, two men entered"))
  self.assertTrue(r["hooks"]["tiktok"].startswith("Thirteen works of art"))
  self.assertTrue(r["hooks"]["instagram"].startswith("The FBI continues"))
  self.assertNotIn("The Documented Case",str(r["hooks"]))
 def test_weak_high_impact_source_rejected(self):
  self.sb["sources"][0]["primary"]=False
  with self.assertRaises(ValueError):build(self.sb)
 def test_non_english_rejected(self):
  self.sb["language"]="es-ES"
  with self.assertRaises(ValueError):build(self.sb)
 def test_missing_claim_sources_rejected(self):
  self.sb["claims"][0]["source_ids"]=["missing"]
  with self.assertRaises(ValueError):build(self.sb)
if __name__=="__main__":unittest.main()
