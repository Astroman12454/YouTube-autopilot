import unittest
from storyboard_candidates import quote_proves_claim,create_storyboard,SOURCE_CASES
class AutoStoryboardTests(unittest.TestCase):
 def test_requires_verbatim_primary_quote(self):
  source="On March 18, 1990, two men posed as police officers to enter a Boston museum and steal works of art."
  claim="Two men posed as police officers to enter a museum."
  self.assertTrue(quote_proves_claim(claim,source,source))
  self.assertFalse(quote_proves_claim(claim,"This quote is not present in the source at all and contains filler words.",source))
 def test_produces_candidate_with_no_identifiable_reenactment(self):
  from video_engine.validate import validate_storyboard
  packet={"case_id":"gardner-museum-1990","title":"Gardner Museum",
          "url":"https://www.fbi.gov/history/cases-and-criminals/isabella-stewart-gardner-museum-heist",
          "jurisdiction":"Massachusetts, USA"}
  text="Investigators followed the historical documentary evidence from official FBI archives carefully"
  facts=[{"statement":text,"quote":"Investigators followed the historical documentary evidence from official FBI archives carefully during this inquiry."} for i in range(10)]
  sb=create_storyboard(packet,facts,"2026-11-18")
  self.assertEqual(len(sb["scenes"]),10)
  self.assertEqual(sb["style"]["render_style"],"illustrated_2d")
  self.assertEqual(sb["timing"],"audio_led")
  self.assertEqual(sb["persons"],[])
  self.assertEqual(sb["cast"],[])
  validate_storyboard(sb)
 def test_v2_mix_hook_and_no_cut_text(self):
  """Auditoría 19/11: la v1 generaba solo tarjetas, con texto recortado a 27 caracteres y una tarjeta negra al inicio."""
  from video_engine.visual_gate import blocking,lint_storyboard
  packet={"case_id":"gardner-museum-1990","title":"Gardner Museum","url":"https://www.fbi.gov/x","jurisdiction":"Massachusetts, USA"}
  st=["Thirteen artworks were seized from a Boston museum in 1990.","Two men dressed as police officers rang the night bell.",
      "The intruders tied up security guards in the museum basement.","The thieves spent eighty-one minutes seizing thirteen works of art.",
      "The stolen art was valued at over five hundred million dollars.","Isabella Stewart Gardner opened the museum in nineteen hundred three.",
      "The museum displayed empty frames starting in nineteen ninety four.","The FBI Boston Field Office continues to investigate the case.",
      "Stolen items are listed in the National Stolen Art File.","The museum offers a ten million dollar reward for the art."]
  sb=create_storyboard(packet,[{"statement":x,"quote":x} for x in st],"2026-11-20")
  shots=[s["shot_type"] for s in sb["scenes"]]
  self.assertEqual(shots[0],"reconstruction_3d")
  self.assertGreaterEqual(shots.count("reconstruction_3d"),6)
  self.assertEqual(blocking(lint_storyboard(sb)),[])
  for s in sb["scenes"]:
   for ln in (s.get("board") or {}).get("lines",[]):
    self.assertTrue(all(w in " ".join(st) for w in ln.split()))
 def test_fbi_autodirector_selects_semantic_animated_evidence(self):
  from video_engine.evidence_scenes import direct_evidence
  packet={"case_id":"gardner-museum-1990","title":"Gardner Museum",
          "url":"https://www.fbi.gov/history/cases-and-criminals/isabella-stewart-gardner-museum-heist"}
  steps=[
   "In 1990 the museum opened its doors to Boston visitors.",
   "Later that year the museum reported multiple works of art stolen.",
   "Investigators documented a subsequent inquiry into the property.",
   "The federal agency released a series of public appeals.",
   "A record mentioned more than five hundred inquiries about the loss.",
   "The investigators continued the investigation for decades.",
   "An archival statement described the empty display frames.",
   "The archive listed more than thirteen missing works in its records.",
   "Officers continued reviewing information received from the public.",
   "The museum later reminded readers of the unresolved mystery."
  ]
  sb=create_storyboard(packet,[{"statement":x,"quote":x} for x in steps],"2026-11-22")
  timeline=sb["scenes"][1]
  self.assertEqual(timeline["shot_type"],"calendar")
  self.assertEqual(timeline["narrative_evidence"]["preferred_module"],"timeline_build")
  self.assertEqual(timeline["evidence_basis"]["claim_ids"],["c01","c02"])
  doc=sb["scenes"][4]
  self.assertEqual(doc["shot_type"],"document")
  self.assertEqual(doc["narrative_evidence"]["preferred_module"],"document_reveal")
  direct_evidence(sb)
  self.assertEqual(timeline["board"]["narrative_v2"]["module"],"timeline_build")
  self.assertEqual(doc["board"]["narrative_v2"]["module"],"document_reveal")
  self.assertNotIn("RELATED",str(timeline["board"]["narrative_v2"]))

 def test_unvetted_case_blocked(self):
  with self.assertRaises(ValueError):create_storyboard({"case_id":"unknown"},[],"2026-11-18")
if __name__=="__main__":unittest.main()
