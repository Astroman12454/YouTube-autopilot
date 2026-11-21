"""Prueba visual por acción del Actor 2D: cada acción en 3 instantes (inicio, mitad, final) sobre un decorado real.

Uso: python -m video_engine.experiments.action_sheet <salida_dir> [accion ...]
Genera <salida>/<accion>.png (3 fotogramas lado a lado) y <salida>/actions.png (todas). Sin red ni voz.
Una acción solo se usa en producción después de revisar su hoja (ver ACTOR2D.md, «Acciones verificadas»).
"""
from __future__ import annotations

import json
import os
import subprocess
import sys
from pathlib import Path

from ..providers.base import VideoJob
from ..providers.render3d import RENDER_DIR, build_props

LOOK = {"skin": "#e3c0a4", "hair": "#3d2a1d", "top": "#5c4a3a", "topShade": "#46372b", "legs": "#33302c", "shoes": "#2a1e16",
        "shirt": "#ece6da", "tie": "#4a2a1a", "hairStyle": "short", "glasses": True}
DUR = 4.0
# acción → (decorado de la biblioteca, parámetros, instantes)
CASES = {
    "actor_run": ("street_rain_night", {"x": 0.18, "x2": 0.8, "y": 0.8, "scale": 0.9, "at": 0.1}, (0.3, 1.0, 3.6)),
    "actor_look": ("control_room_1970s", {"x": 0.38, "y": 0.724, "ox": 0.75, "oy": 0.55, "at": 1.0, "asset_file": "props/tech/crt_monitor.svg",
                                          "asset_w": 200, "asset_h": 170}, (0.5, 1.15, 3.0)),
    "actor_sit": ("control_room_1970s", {"x": 0.4, "y": 0.724, "at": 0.6, "dur": 1.4, "kind": "sit_down"}, (0.4, 1.2, 3.0)),
    "actor_door": ("living_room", {"x": 0.3, "y": 0.724, "ox": 0.62, "at": 0.4}, (0.6, 1.4, 3.4)),
    "actor_window": ("control_room_1970s", {"x": 0.5, "y": 0.724, "ox": 0.72, "oy": 0.4, "at": 0.5, "reveal": 2.4}, (0.3, 1.6, 3.2)),
    "actor_examine": ("kitchen", {"x": 0.42, "y": 0.724, "at": 0.3, "mark": "6EQUJ5", "reveal": 2.4, "kind": "printout"}, (0.4, 1.8, 3.2)),
    "insert_printout": ("kitchen", {"x": 0.5, "y": 0.48, "at": 0.4, "mark": "6EQUJ5", "text": "Wow!", "reveal": 1.8, "scale": 3.1}, (0.6, 1.6, 3.4)),
    "fx_signal": ("radio_observatory_night", {"x": 0.62, "y": 0.6, "ox": 0.78, "oy": 0.14, "at": 1.2, "dur": 2.0}, (0.0, 1.5, 3.6)),
}


def props_for(action: str) -> tuple[str, dict]:
    bg, params, _ = CASES[action]
    a = {"type": action, "look": LOOK, "seed": 4, **params}
    scene = {"scene_id": action, "shot_type": "reconstruction_3d", "staging": {"setting": f"lib:{bg}", "props": [], "figures": []},
             "animation": {"version": 1, "camera": [{"t": 0, "zoom": 1.04, "x": 0, "y": 0}, {"t": DUR, "zoom": 1.1, "x": 0, "y": -10}],
                           "actions": [a], "ambient": [], "sfx": [], "replace_figures": True}}
    comp, props = build_props(VideoJob(scene_id=action, prompt="", duration_s=DUR,
                                       extra={"scene": scene, "cast": [], "mood": "tense", "render_style": "illustrated_2d"}))
    # build_props puede sanear: la acción de prueba se pasa tal cual (parámetros completos)
    if isinstance(props.get("animation"), dict):
        props["animation"]["actions"] = [a]
    return comp, props


def main(out: Path, actions: list[str]) -> int:
    out.mkdir(parents=True, exist_ok=True)
    browser = os.environ.get("REMOTION_BROWSER_EXECUTABLE")
    rows = []
    for act in actions:
        comp, props = props_for(act)
        pp = out / f"{act}.json"
        pp.write_text(json.dumps(props), encoding="utf-8")
        frames = []
        for t in CASES[act][2]:
            png = out / f"{act}_{t}.png"
            cmd = ["npx", "remotion", "still", "src/index.ts", comp, str(png), f"--props={pp}", f"--frame={int(t * 30)}", "--log=error", "--scale=0.4"]
            if browser:
                cmd.append(f"--browser-executable={browser}")
            subprocess.run(cmd, cwd=RENDER_DIR, check=True)
            frames.append(png)
        row = out / f"{act}.png"
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", *sum((["-i", str(f)] for f in frames), []),
                        "-filter_complex", f"hstack=inputs={len(frames)}", str(row)], check=True)
        rows.append(row)
    if len(rows) > 1:
        # rejilla de 2 columnas (cada fila de la hoja = 2 acciones)
        if len(rows) % 2:
            rows.append(rows[-1])
        pairs = []
        for i in range(0, len(rows), 2):
            p = out / f"_pair{i}.png"
            subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(rows[i]), "-i", str(rows[i + 1]), "-filter_complex", "hstack=inputs=2", str(p)], check=True)
            pairs.append(p)
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", *sum((["-i", str(p)] for p in pairs), []),
                        "-filter_complex", f"vstack=inputs={len(pairs)},scale=iw/2:-1", str(out / "actions.png")], check=True)
    print(out / "actions.png")
    return 0


if __name__ == "__main__":
    sys.exit(main(Path(sys.argv[1]), sys.argv[2:] or list(CASES)))
