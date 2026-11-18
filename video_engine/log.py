"""Registro en JSON por líneas, sin secretos, más resumen para GitHub Actions."""
from __future__ import annotations

import json
import os
import time
from pathlib import Path

_SECRET_VARS = ("GEMINI_API_KEY", "MINIMAX_API_KEY", "BYTEPLUS_API_KEY", "XAI_API_KEY")


def _scrub(text: str) -> str:
    for var in _SECRET_VARS:
        val = os.environ.get(var)
        if val:
            text = text.replace(val, "[OCULTO]")
    return text


class RunLogger:
    def __init__(self, run_dir: Path):
        self.path = Path(run_dir) / "run.log.jsonl"
        self.path.parent.mkdir(parents=True, exist_ok=True)

    def log(self, event: str, **data) -> None:
        record = {"ts": time.strftime("%Y-%m-%dT%H:%M:%S"), "event": event, **data}
        line = _scrub(json.dumps(record, ensure_ascii=False, default=str))
        with open(self.path, "a", encoding="utf-8") as fh:
            fh.write(line + "\n")
        print(line, flush=True)


def write_job_summary(markdown: str) -> None:
    target = os.environ.get("GITHUB_STEP_SUMMARY")
    if target:
        with open(target, "a", encoding="utf-8") as fh:
            fh.write(_scrub(markdown) + "\n")
