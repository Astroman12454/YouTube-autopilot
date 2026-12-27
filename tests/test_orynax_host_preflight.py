"""Offline tests for the portable host preflight. No video, cloud or API access."""
import contextlib
import importlib.util
import io
import json
from pathlib import Path
import subprocess
import sys
import unittest
from unittest.mock import patch

SCRIPT = Path(__file__).resolve().parents[1] / "scripts" / "orynax_host_preflight.py"
spec = importlib.util.spec_from_file_location("orynax_host_preflight", SCRIPT)
preflight = importlib.util.module_from_spec(spec)
spec.loader.exec_module(preflight)


class VersionCheckTests(unittest.TestCase):
    @patch.object(preflight.shutil, "which", return_value=None)
    def test_absent_binary_is_missing(self, _):
        self.assertIsNone(preflight.version(["ffmpeg", "-version"]))

    @patch.object(preflight.shutil, "which", return_value="/usr/bin/ffmpeg")
    @patch.object(preflight.subprocess, "run")
    def test_broken_binary_is_missing(self, run, _):
        run.return_value = subprocess.CompletedProcess(["ffmpeg"], 127, "", "broken")
        self.assertIsNone(preflight.version(["ffmpeg", "-version"]))

    @patch.object(preflight.shutil, "which", return_value="/usr/bin/ffmpeg")
    @patch.object(preflight.subprocess, "run")
    def test_success_returns_version(self, run, _):
        run.return_value = subprocess.CompletedProcess(["ffmpeg"], 0, "ffmpeg version 7.0\n", "")
        self.assertEqual(preflight.version(["ffmpeg", "-version"]), "ffmpeg version 7.0")

    @patch.object(preflight.shutil, "which", return_value="/usr/bin/ffmpeg")
    @patch.object(preflight.subprocess, "run")
    def test_empty_version_is_missing(self, run, _):
        run.return_value = subprocess.CompletedProcess(["ffmpeg"], 0, "", "")
        self.assertIsNone(preflight.version(["ffmpeg", "-version"]))


class ReportTests(unittest.TestCase):
    def test_json_report_without_strict_is_read_only(self):
        with patch.object(preflight, "version", return_value=None), \
             patch.object(preflight, "memory_gib", return_value=4.0), \
             patch.object(sys, "argv", ["preflight"]), \
             contextlib.redirect_stdout(io.StringIO()) as output:
            exit_code = preflight.main()
        report = json.loads(output.getvalue())
        self.assertEqual(exit_code, 0)
        self.assertIn("ffmpeg", report["missing"])
        self.assertEqual(report["memory_gib"], 4.0)

    def test_strict_rejects_missing_tools(self):
        with patch.object(preflight, "version", return_value=None), \
             patch.object(sys, "argv", ["preflight", "--strict"]), \
             contextlib.redirect_stdout(io.StringIO()) as output:
            exit_code = preflight.main()
        self.assertEqual(exit_code, 2)
        self.assertTrue(json.loads(output.getvalue())["missing"])


if __name__ == "__main__":
    unittest.main()
