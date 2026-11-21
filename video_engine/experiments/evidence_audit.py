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
    "map_pins": {"scene_id": "map", "shot_type": "map",
                 "board": {"title": "ALCATRAZ ROUTE (ILLUSTRATIVE)", "points": [
                     {"label": "Alcatraz", "x": .22, "y": .36},
                     {"label": "Bay Shore", "x": .76, "y": .77}], "route": [0, 1]}},
    "archive_newspaper": {"scene_id": "newspaper", "shot_type": "document",
                 "visual_prompt": "Newspaper-styled retrospective case summary (not actual 1911 press)",
                 "board": {"title": "THE 1911 THEFT", "lines": [
                     "A painting disappears from the Louvre", "Recovered in Florence in 1913"]}},
    "person_sheet": {"scene_id": "person", "shot_type": "document",
                 "board": {"title": "WITNESS FILE", "person": {
                     "name": "Jane Doe", "role": "Fictional test witness"},
                     "lines": ["Editorial layout demonstration"]}},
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
                    "-filter_complex", ";".join(f"[{i*2}:v][{i*2+1}:v]hstack=inputs=2[r{i}]" for i in range(len(CASES))) + ";" + "".join(f"[r{i}]" for i in range(len(CASES))) + f"vstack=inputs={len(CASES)}", str(out / "comparison.png")], check=True)
    # Real phone-size previews: legibility should survive a 270px-wide export.
    # Reuse the already-rendered frames; no additional provider calls.
    for family in ("case_file", "person_sheet"):
        original = out / f"{family}_final.png"
        mobile = out / f"{family}_phone.png"
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error",
                        "-i", str(original), "-vf", "scale=270:480:flags=lanczos",
                        "-frames:v", "1", str(mobile)], check=True)
    print(out)
    return 0


if __name__ == "__main__":
    sys.exit(main(Path(sys.argv[1])))
