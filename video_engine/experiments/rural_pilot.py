"""Four-shot offline rural mystery pilot: actual Remotion stills, no TTS or publishing.

This is intentionally NOT an approved historical recreation. Every shot is a
non-graphic illustration with no imagined perpetrator or invented forensic fact.
"""
from __future__ import annotations

import json
import os
import subprocess
import sys
from pathlib import Path

from .. import rural_crime
from ..providers.base import VideoJob
from ..providers.render3d import RENDER_DIR, build_props

EPISODE = "rural-pilot-1922"


def shots():
    cases = [
        ("farm_exterior", "isolated farmhouse", "Period farmhouse exterior under moonlight, rural dirt path"),
        ("barn_interior", "barn hayloft", "Old barn with wooden roof beams and hay bales"),
        ("rustic_room", "farm kitchen", "Rustic 1920s kitchen, wooden table and shutter window"),
        ("historical_evidence", "barn hayloft", "Historic farm mattock shown as archival reconstruction, no implied attack"),
    ]
    return cases


def main(output: Path) -> int:
    output.mkdir(parents=True, exist_ok=True)
    sample = {"case": {"case_id": "hinterkaifeck-murders-1922", "event_date": "1922-03-31"}}
    report = []
    frames = []
    browser = os.environ.get("REMOTION_BROWSER_EXECUTABLE", "")
    for sid, place, prompt in shots():
        scene = {"scene_id": sid, "shot_type": "reconstruction_3d",
                 "visual_prompt": prompt,
                 "environment": {"location": place, "time": "night"},
                 "staging": {"camera": "dolly_in", "figures": [], "props": []}}
        chosen = rural_crime.apply(sample, scene)
        assert chosen, f"No rural set selected: {sid}"
        assert scene["staging"]["spec"].get("items"), f"Empty set: {sid}"
        assert scene["staging"]["spec_locked"] is True
        comp, props = build_props(VideoJob(
            scene_id=sid, prompt=prompt, duration_s=4.0,
            extra={"scene": scene, "cast": [], "mood": "dread", "render_style": "illustrated_2d"}))
        data = output / (sid + ".json")
        data.write_text(json.dumps(props, indent=2))
        checks = []
        for second in (0.4, 2.6):
            png = output / f"{sid}_{second}.png"
            command = ["npx", "remotion", "still", "src/index.ts", comp, str(png),
                       f"--props={data}", f"--frame={int(second * 30)}",
                       "--log=error", "--scale=0.4"]
            if browser:
                command.append(f"--browser-executable={browser}")
            subprocess.run(command, cwd=RENDER_DIR, check=True)
            assert png.stat().st_size > 10000, f"Invalid frame: {png}"
            frames.append(png)
            checks.append(str(png))
        report.append({"scene_id": sid, "rural_set": chosen,
                       "rendered": checks, "item_types": [x["type"] for x in scene["staging"]["spec"]["items"]],
                       "locked": True})
    # Assemble a contact sheet to inspect chronological and spatial continuity.
    args = ["ffmpeg", "-y", "-loglevel", "error"]
    for frame in frames:
        args.extend(["-i", str(frame)])
    args.extend(["-filter_complex", f"xstack=inputs={len(frames)}:layout=0_0|432_0|0_768|432_768|0_1536|432_1536|0_2304|432_2304",
                 str(output / "contact_sheet.png")])
    subprocess.run(args, check=True)
    (output / "report.json").write_text(json.dumps({"pilot": EPISODE, "shots": report}, indent=2))
    print("Rural pilot frames:", len(frames), "contact_sheet:", output / "contact_sheet.png")
    return 0


if __name__ == "__main__":
    sys.exit(main(Path(sys.argv[1])))
