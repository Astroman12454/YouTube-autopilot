import hashlib,tempfile,unittest
from pathlib import Path
from unittest.mock import patch
from autopilot_publish import run_episode,ready_to_stage
EP="2026-11-18-example-case-01-en"
class PipelineTests(unittest.TestCase):
 def test_missing_approval_blocks_all_platforms_and_network(self):
  manifest={"episode_id":EP,"status":"succeeded","ready_for_publish":True,"disclosure":{"synthetic_media":True},
    "video":{"width":1080,"height":1920,"duration_s":45},
    "qa":{"checks":[{"name":n,"passed":True} for n in ("resolution","duration","audio_stream","codec_h264")]}}
  editorial={"episode_id":EP,"brand":"ORYNAX","language":"en","editorial_approved":False,
   "case_name":"An important true crime investigation",
   "verified_summary":"A well documented case with publicly accessible source information.",
   "sources":["https://www.fbi.gov/history/cases-and-criminals/db-cooper-hijacking"],
   "hooks":{"youtube":"Case: Why This Mystery Endures","tiktok":"The mystery that lasted decades","instagram":"A documented history mystery"},
   "hashtags":{"youtube":["#Crime","#Shorts"],"tiktok":["#Crime","#History"],"instagram":["#Crime","#CaseHistory"]}}
  with tempfile.TemporaryDirectory() as t:
   f=Path(t)/"final.mp4";f.write_bytes(b"x"*120000)
   with patch("autopilot_publish.upload") as cloud,patch("autopilot_publish.graphql") as buffer:
    result=run_episode(EP,manifest,editorial,f,{},execute=True)
    self.assertEqual(result["status"],"BLOCKED")
    self.assertEqual(len(result["reasons"]),3)
    cloud.assert_not_called()
    buffer.assert_not_called()
 def test_missing_engine_ready_blocked(self):
  with self.assertRaises(Exception):ready_to_stage({"ready_for_publish":False},EP,{})
if __name__=="__main__":unittest.main()
