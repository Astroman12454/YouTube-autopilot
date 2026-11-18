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
 def test_unvetted_case_blocked(self):
  with self.assertRaises(ValueError):create_storyboard({"case_id":"unknown"},[],"2026-11-18")
if __name__=="__main__":unittest.main()
