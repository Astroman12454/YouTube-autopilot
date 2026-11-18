import datetime,unittest
from director_queue import choose_case,pending_cases
class QueueTests(unittest.TestCase):
 def setUp(self):
  self.cases=[{"case_id":"one"},{"case_id":"two"},{"case_id":"three"}]
 def test_skip_already_done(self):
  self.assertEqual([x["case_id"] for x in pending_cases(self.cases,"storyboards/one-01-en.json")],["two","three"])
 def test_rotate_on_consecutive_days(self):
  x=choose_case(self.cases,"",datetime.date(2026,11,18))["case_id"]
  y=choose_case(self.cases,"",datetime.date(2026,11,19))["case_id"]
  self.assertNotEqual(x,y)
 def test_empty_queue(self):
  self.assertIsNone(choose_case(self.cases,"one two three",datetime.date(2026,11,18)))
if __name__=="__main__":unittest.main()
