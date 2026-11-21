"""Render 2 real Remotion frames per evidence family for editorial inspection.

No provider charges, no fake archival imagery and no publishing.
Usage: python -m video_engine.experiments.evidence_audit /tmp/evidence
"""
from __future__ import annotations

import json
import os
import subprocess
import sys
from pathlib import Path

from .. import evidence_scenes
from ..providers.base import VideoJob
from ..providers.render3d import RENDER_DIR, build_props

DURATION = 4.6

CASES = {
    "case_file": {"scene_id": "case", "shot_type": "document",
                  "board": {"title": "LOUVRE — 1911", "lines": [
                      "Paris, France", "Louvre Museum", "August 21, 1911"]}},
    "evidence_board": {"scene_id": "board", "shot_type": "evidence_board",
                       "board": {"title": "WHAT WAS FOUND", "items": [
                           {"type": "note", "text": "Equipment recovered"},
                           {"type": "photo_placeholder", "text": "San Francisco Bay"},
                           {"type": "note", "text": "Fate never established"},
                           {"type": "stamp", "text": "UNSOLVED"}],
                           "links": [[0, 1], [1, 2]]}},
    "timeline": {"scene_id": "timeline", "shot_type": "timeline",
                 "board": {"title": "KEY DATES", "events": [
                     {"date": "1911", "text": "Painting stolen"},
                     {"date": "1913", "text": "Painting recovered"}]}},
}


def main(out: Path) -> int:
    out.mkdir(parents=True, exist_ok=True)
    browser = os.environ.get("REMOTION_BROWSER_EXECUTABLE")
    images = []
    for family, src in CASES.items():
        scene = json.loads(json.dumps(src))
        sb = {"case": {"title": "Museum theft 1911"}, "scenes": [scene]}
        evidence_scenes.direct_evidence(sb)
        comp, props = build_props(VideoJob(scene_id=scene["scene_id"], prompt="",
                                           duration_s=DURATION, extra={"scene": scene}))
        if comp != "Board2D" or props.get("evidence_family") != family:
            raise AssertionError(f"Wrong evidence family for {family}: {props}")
        pp = out / f"{family}.json"
        pp.write_text(json.dumps(props), encoding="utf-8")
        for name, time in (("intro", .5), ("final", 3.6)):
            img = out / f"{family}_{name}.png"
            cmd = ["npx", "remotion", "still", "src/index.ts", comp, str(img),
                   f"--props={pp}", f"--frame={int(time * 30)}", "--log=error", "--scale=0.25"]
            if browser:
                cmd.append(f"--browser-executable={browser}")
            subprocess.run(cmd, cwd=RENDER_DIR, check=True)
            images.append(img)
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error",
                    *sum((["-i", str(x)] for x in images), []),
                    "-filter_complex", "[0:v][1:v]hstack=inputs=2[r0];[2:v][3:v]hstack=inputs=2[r1];[4:v][5:v]hstack=inputs=2[r2];[r0][r1][r2]vstack=inputs=3", str(out / "comparison.png")], check=True)
    print(out)
    return 0


if __name__ == "__main__":
    sys.exit(main(Path(sys.argv[1])))
