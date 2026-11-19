import unittest
from publication_gate import GateError, approve_gate, claim, complete
EP="2026-11-18-example-case-01-en"
SHA="a"*64
MANIFEST={"episode_id":EP,"status":"succeeded","ready_for_publish":True,"subtitles":{"burned":False},"disclosure":{"synthetic_media":True}}
APPROVAL={"episode_id":EP,"editorial_approved":True,"visual_approved":True,"video_sha256":SHA,"approved_channels":["youtube","tiktok","instagram"],"authorization":"ORYNAX_APPROVE_LIVE"}
class PublicationGateTests(unittest.TestCase):
 def test_valid_explicit_approval(self):self.assertTrue(approve_gate(EP,MANIFEST,APPROVAL,SHA,"youtube",{}))
 def test_missing_editorial_approval(self):
  with self.assertRaises(GateError):approve_gate(EP,MANIFEST,{**APPROVAL,"editorial_approved":False},SHA,"youtube",{})
 def test_hash_drift(self):
  with self.assertRaises(GateError):approve_gate(EP,MANIFEST,APPROVAL,"b"*64,"youtube",{})
 def test_ready_false(self):
  with self.assertRaises(GateError):approve_gate(EP,{**MANIFEST,"ready_for_publish":False},APPROVAL,SHA,"youtube",{})
 def test_old_burned_subtitles_blocked(self):
  with self.assertRaises(GateError):approve_gate(EP,{**MANIFEST,"subtitles":{"burned":True}},APPROVAL,SHA,"youtube",{})
 def test_missing_subtitle_status_blocked(self):
  with self.assertRaises(GateError):approve_gate(EP,{k:v for k,v in MANIFEST.items() if k!="subtitles"},APPROVAL,SHA,"youtube",{})
 def test_disclosure_missing(self):
  with self.assertRaises(GateError):approve_gate(EP,{**MANIFEST,"disclosure":{}},APPROVAL,SHA,"youtube",{})
 def test_authorization_missing(self):
  with self.assertRaises(GateError):approve_gate(EP,MANIFEST,{**APPROVAL,"authorization":"PENDING"},SHA,"youtube",{})
 def test_channel_unapproved(self):
  with self.assertRaises(GateError):approve_gate(EP,MANIFEST,{**APPROVAL,"approved_channels":["youtube"]},SHA,"tiktok",{})
 def test_claim_blocks_retries(self):
  state=claim({},EP,"youtube",SHA)
  with self.assertRaises(GateError):approve_gate(EP,MANIFEST,APPROVAL,SHA,"youtube",state)
  complete(state,EP,"youtube","post987")
  self.assertEqual(state[EP]["youtube"]["buffer_post_id"],"post987")
 def test_claim_collision(self):
  state=claim({},EP,"tiktok",SHA)
  with self.assertRaises(GateError):claim(state,EP,"tiktok",SHA)
if __name__=="__main__":unittest.main()
