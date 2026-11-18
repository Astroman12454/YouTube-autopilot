import tempfile
import unittest
from pathlib import Path
from batch_drafts import collect_candidates, generate_batch

EP="2026-11-18-example-crime-01-en"

class BatchDraftTests(unittest.TestCase):
    def test_collects_only_english_manifests(self):
        self.assertEqual(collect_candidates([
            "renders_out/"+EP+"/manifest.json",
            "renders_out/"+EP+"/final.mp4",
            "renders_out/old-case-es/manifest.json",
            "random/manifest.json",
            "renders_out/"+EP+"/manifest.json"]),[EP])
    def test_skips_missing_editorials(self):
        with tempfile.TemporaryDirectory() as td:
            out=generate_batch([EP],td,lambda eid:{},Path(td)/"out")
            self.assertEqual(out["prepared"],[])
            self.assertEqual(out["skipped"][EP],"no local/sourced storyboard for editorial derivation")
    def test_skips_engine_not_ready(self):
        with tempfile.TemporaryDirectory() as td:
            editor=Path(td)/"editor";editor.mkdir()
            (editor/(EP+".json")).write_text("{}")
            out=generate_batch([EP],editor,lambda eid:{"ready_for_publish":False},Path(td)/"out")
            self.assertEqual(out["skipped"][EP],"engine has not marked render technically ready")
    def test_does_not_call_editorials_when_no_candidates(self):
        with tempfile.TemporaryDirectory() as td:
            out=generate_batch([],td,lambda eid: (_ for _ in ()).throw(Exception("must not call")),Path(td)/"out")
            self.assertEqual(out["prepared"],[])
            self.assertTrue((Path(td)/"out"/"batch-report.json").exists())

if __name__=="__main__":
    unittest.main()
