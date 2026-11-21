"""Prueba visual del guardián de escena (stage_guard.py): mismo plano antes y después, en dos instantes.

Uso: python -m video_engine.experiments.stage_guard_demo <salida_dir>
Casos: plano real de Gardner con dos vigilantes superpuestos; caminata con los pies en el techo (y=0,25) y figura AV3
caminando por la pared; dos personas que se cruzan a la vez. Genera <salida>/stage_guard.png (fila = caso;
columnas = antes t1, antes t2 | después t1, después t2).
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

LOOK_A = {"skin": "#e3c0a4", "hair": "#3d2a1d", "top": "#1f2a44", "topShade": "#151d30", "legs": "#1a2136", "shoes": "#2a1e16",
          "hat": "police", "hatColor": "#141c30", "badge": True, "hairStyle": "short"}
LOOK_B = dict(LOOK_A, skin="#8d5b3c", hair="#1b1715")
SYNTH = {
    "techo": ("lib:warehouse", [{"type": "actor_walk", "at": 0.1, "x": 0.25, "x2": 0.7, "y": 0.25, "dur": 4, "scale": 0.95, "period": 1.0, "look": LOOK_A, "seed": 3},
                                {"type": "figure_walk", "at": 0.1, "x": 0.8, "x2": 0.3, "y": 0.45, "dur": 4, "scale": 0.8}]),
    "cruce": ("lib:street_rain_night", [{"type": "actor_walk", "at": 0.1, "x": 0.2, "x2": 0.8, "y": 0.8, "dur": 4, "scale": 0.95, "period": 1.0, "look": LOOK_A, "seed": 3},
                                        {"type": "actor_walk", "at": 0.1, "x": 0.8, "x2": 0.2, "y": 0.8, "dur": 4, "scale": 0.95, "period": 1.0, "look": LOOK_B, "seed": 7}]),
}


def _render(comp: str, props: dict, png: Path, t: float, browser: str | None) -> Path:
    pp = png.with_suffix(".json")
    pp.write_text(json.dumps(props), encoding="utf-8")
    cmd = ["npx", "remotion", "still", "src/index.ts", comp, str(png), f"--props={pp}", f"--frame={int(t * 30)}", "--log=error", "--scale=0.35"]
    if browser:
        cmd.append(f"--browser-executable={browser}")
    subprocess.run(cmd, cwd=RENDER_DIR, check=True)
    return png


def main(out: Path) -> int:
    out.mkdir(parents=True, exist_ok=True)
    browser = os.environ.get("REMOTION_BROWSER_EXECUTABLE")
    cases = []
    sb, mood = plan("2026-11-20-gardner-museum-heist-1990-01-en")
    sc = next(s for s in sb["scenes"] if s["scene_id"] == "s02")
    cases.append(("gardner_s02", sc, sb["cast"], mood))
    for name, (setting, acts) in SYNTH.items():
        sc = {"scene_id": name, "shot_type": "reconstruction_3d", "staging": {"setting": setting, "props": [], "figures": []},
              "animation": {"version": 1, "camera": [{"t": 0, "zoom": 1.04, "x": 0, "y": 0}], "actions": acts, "ambient": [], "sfx": [], "replace_figures": True}}
        cases.append((name, sc, [], "tense"))
    rows = []
    for name, sc, cast, mood in cases:
        comp, after = build_props(VideoJob(scene_id=name, prompt="", duration_s=4.0, extra={"scene": sc, "cast": cast, "mood": mood, "render_style": "illustrated_2d"}))
        before = dict(after, animation=sc["animation"])          # sin guardián: tal como llegaba antes
        print(name, after.get("stage_notes"))
        frames = [_render(comp, p, out / f"{name}_{tag}_{t}.png", t, browser) for tag, p in (("antes", before), ("despues", after)) for t in (0.6, 2.6)]
        row = out / f"{name}.png"
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", *sum((["-i", str(f)] for f in frames), []),
                        "-filter_complex", "[0][1]hstack=2[a];[2][3]hstack=2[b];[a]pad=iw+16:ih:0:0:red[a2];[a2][b]hstack=2", str(row)], check=True)
        rows.append(row)
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", *sum((["-i", str(r)] for r in rows), []),
                    "-filter_complex", f"vstack=inputs={len(rows)}", str(out / "stage_guard.png")], check=True)
    print(out / "stage_guard.png")
    return 0


if __name__ == "__main__":
    sys.exit(main(Path(sys.argv[1])))
