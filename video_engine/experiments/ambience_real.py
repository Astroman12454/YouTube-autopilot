"""Ambiente sobre escenas REALES de storyboards (sin personajes): antes | después t=1,5 | después t=2,7.

Uso: python -m video_engine.experiments.ambience_real <salida_dir> [episodio:escena ...]
"""
from __future__ import annotations

import json
import os
import subprocess
import sys
from pathlib import Path

from ..providers.base import VideoJob
from ..providers.render3d import RENDER_DIR, build_props

REPO = Path(__file__).resolve().parents[2]
DEFAULT = ["2026-11-18-gardner-museum-1990-01-en:s08", "2026-11-18-lindbergh-ransom-1932-02-en:s03",
           "2026-11-19-baby-face-nelson-1934-01-en:s08", "2026-11-19-al-capone-1931-01-en:s09"]


def main(out: Path, specs: list[str]) -> int:
    out.mkdir(parents=True, exist_ok=True)
    browser = os.environ.get("REMOTION_BROWSER_EXECUTABLE")
    rows = []
    for spec in specs:
        ep, sid = spec.split(":")
        sb = json.loads((REPO / "storyboards" / f"{ep}.json").read_text(encoding="utf-8"))
        sc = next(s for s in sb["scenes"] if s["scene_id"] == sid)
        sc["_text"] = " ".join(g["text"] for g in sb["narration"]["segments"] if g["scene_id"] == sid)
        sc["staging"] = dict(sc.get("staging") or {}, figures=[])
        sc["animation"] = {"version": 1, "camera": [{"t": 0, "zoom": 1.03, "x": 0, "y": 0}], "actions": [], "ambient": [], "sfx": []}
        comp, p = build_props(VideoJob(scene_id=sid, prompt="", duration_s=4.0, extra={"scene": sc, "cast": [], "mood": "dread", "render_style": "illustrated_2d"}))
        print(spec, [f["type"] for f in p["ambience"]])
        frames = []
        for tag, props, fr in (("a", dict(p, ambience=[]), 45), ("b", p, 45), ("c", p, 80)):
            j = out / f"{ep[11:24]}_{sid}_{tag}.json"
            j.write_text(json.dumps(props), encoding="utf-8")
            png = j.with_suffix(".png")
            cmd = ["npx", "remotion", "still", "src/index.ts", comp, str(png), f"--props={j}", f"--frame={fr}", "--log=error", "--scale=0.3"]
            if browser:
                cmd.append(f"--browser-executable={browser}")
            subprocess.run(cmd, cwd=RENDER_DIR, check=True)
            frames.append(png)
        row = out / f"row_{len(rows)}.png"
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", *sum((["-i", str(x)] for x in frames), []),
                        "-filter_complex", "[0]pad=iw+10:ih:0:0:red[a];[a][1][2]hstack=3", str(row)], check=True)
        rows.append(row)
    if len(rows) % 2:
        rows.append(rows[-1])
    pairs = []
    for i in range(0, len(rows), 2):
        q = out / f"_pair{i}.png"
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(rows[i]), "-i", str(rows[i + 1]), "-filter_complex", "hstack=2", str(q)], check=True)
        pairs.append(q)
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", *sum((["-i", str(q)] for q in pairs), []), "-filter_complex", f"vstack=inputs={len(pairs)}", str(out / "real.png")], check=True)
    print(out / "real.png")
    return 0


if __name__ == "__main__":
    sys.exit(main(Path(sys.argv[1]), sys.argv[2:] or DEFAULT))
