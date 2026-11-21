"""Auditoría física sobre escenas REALES de storyboards (pipeline completo y guardián): 5 instantes por plano.

Uso: python -m video_engine.experiments.scene_audit <salida_dir> episodio:escena [...]
"""
from __future__ import annotations

import json
import os
import subprocess
import sys
from pathlib import Path

from ..providers.base import VideoJob
from ..providers.render3d import RENDER_DIR, build_props
from .actor_gallery import plan

TIMES = (0.3, 1.3, 2.3, 3.3, 4.3)


def main(out: Path, specs: list[str]) -> int:
    out.mkdir(parents=True, exist_ok=True)
    browser = os.environ.get("REMOTION_BROWSER_EXECUTABLE")
    rows, cache, notes = [], {}, {}
    for spec in specs:
        name, sid = spec.split(":")
        if name not in cache:
            cache[name] = plan(name)
        sb, mood = cache[name]
        sc = next(s for s in sb["scenes"] if s["scene_id"] == sid)
        sc.pop("_image", None)
        comp, props = build_props(VideoJob(scene_id=sid, prompt="", duration_s=4.6,
                                           extra={"scene": sc, "cast": sb["cast"], "mood": mood, "render_style": "illustrated_2d"}))
        props.update(ambience=[], hook=False)
        notes[spec] = {"notes": props.get("stage_notes"), "actions": [{k: v for k, v in a.items() if k not in ("look", "looks")} for a in (props.get("animation") or {}).get("actions", [])]}
        tag = f"{name[11:22]}_{sid}"
        pp = out / f"{tag}.json"
        pp.write_text(json.dumps(props), encoding="utf-8")
        frames = []
        for t in TIMES:
            png = out / f"{tag}_{t}.png"
            cmd = ["npx", "remotion", "still", "src/index.ts", comp, str(png), f"--props={pp}", f"--frame={int(t * 30)}", "--log=error", "--scale=0.25"]
            if browser:
                cmd.append(f"--browser-executable={browser}")
            subprocess.run(cmd, cwd=RENDER_DIR, check=True)
            frames.append(png)
        row = out / f"{tag}.png"
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", *sum((["-i", str(f)] for f in frames), []), "-filter_complex", f"hstack=inputs={len(frames)}", str(row)], check=True)
        rows.append(row)
    (out / "notes.json").write_text(json.dumps(notes, indent=1, default=str), encoding="utf-8")
    print(out)
    return 0


if __name__ == "__main__":
    sys.exit(main(Path(sys.argv[1]), sys.argv[2:]))
