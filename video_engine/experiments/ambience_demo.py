"""Prueba visual del ambiente animado (ambience.py + Ambience2D.tsx): mismo escenario sin y con ambiente.

Uso: python -m video_engine.experiments.ambience_demo <salida_dir>
Cada fila: ANTES (t=1,5 s) | DESPUÉS t=1,5 s | DESPUÉS t=2,6 s (se ve que se mueve). Escenarios sin personajes.
"""
from __future__ import annotations

import json
import os
import subprocess
import sys
from pathlib import Path

from ..providers.base import VideoJob
from ..providers.render3d import RENDER_DIR, build_props

CASES = [   # (nombre, decorado, frase narrada, mood, spec)
    ("calle_lluvia", "lib:street_rain_night", "He vanished into the rain that night.", "dread", None),
    ("puerto_niebla", "lib:harbor_dock", "A boat left the harbor in the fog.", "dread", None),
    ("bosque_viento", "lib:forest_clearing", "The search party crossed the woods in the wind.", "tense", None),
    ("carretera_noche", "lib:highway_night", "A car drove north on the highway, 1971.", "dread", None),
    ("despacho_ventana", "lib:detective_office", "It was raining when the detective reopened the file.", "noir", None),
    ("salon_cortina", "lib:living_room", "That night a cold wind blew through the open window.", "dread", None),
    ("interrogatorio", "lib:interrogation_room", "He was questioned for hours under the lamp.", "tense", None),
    ("almacen_polvo", "lib:warehouse", "The crates sat untouched for years in 1950.", "mystery", None),
    ("tv_interferencia", "generated", "Live TV dissolved into interference, 1987.", "mystery",
     {"kind": "interior", "time": "night", "items": [{"type": "tv_crt", "layer": "mid", "x": 0.5}, {"type": "sofa", "layer": "back", "x": 0.25}]}),
    ("nieve_observatorio", "lib:radio_observatory_night", "Snow fell over the telescope that winter.", "mystery", None),
]


def main(out: Path) -> int:
    out.mkdir(parents=True, exist_ok=True)
    browser = os.environ.get("REMOTION_BROWSER_EXECUTABLE")
    rows, report = [], {}
    for name, setting, text, mood, spec in CASES:
        sc = {"scene_id": name, "shot_type": "reconstruction_3d", "_text": text,
              "staging": {"setting": setting, "props": [], "figures": [], **({"spec": spec} if spec else {})},
              "animation": {"version": 1, "camera": [{"t": 0, "zoom": 1.04, "x": 0, "y": 0}, {"t": 4, "zoom": 1.08, "x": 0, "y": -10}],
                            "actions": [], "ambient": [], "sfx": []}}
        comp, after = build_props(VideoJob(scene_id=name, prompt="", duration_s=4.0, extra={"scene": sc, "cast": [], "mood": mood, "render_style": "illustrated_2d"}))
        before = dict(after, ambience=[])
        report[name] = [f"{f['type']}({f['depth']})" for f in after["ambience"]]
        frames = []
        for tag, props, t in (("antes", before, 1.5), ("despues", after, 1.5), ("despues", after, 2.6)):
            pp = out / f"{name}_{tag}.json"
            pp.write_text(json.dumps(props), encoding="utf-8")
            png = out / f"{name}_{tag}_{t}.png"
            cmd = ["npx", "remotion", "still", "src/index.ts", comp, str(png), f"--props={pp}", f"--frame={int(t * 30)}", "--log=error", "--scale=0.3"]
            if browser:
                cmd.append(f"--browser-executable={browser}")
            subprocess.run(cmd, cwd=RENDER_DIR, check=True)
            frames.append(png)
        row = out / f"{name}.png"
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", *sum((["-i", str(f)] for f in frames), []),
                        "-filter_complex", "[0]pad=iw+12:ih:0:0:red[a];[a][1][2]hstack=3", str(row)], check=True)
        rows.append(row)
    half = (len(rows) + 1) // 2
    cols = []
    for k, chunk in enumerate((rows[:half], rows[half:])):
        if len(chunk) < half:
            chunk = chunk + [chunk[-1]]
        c = out / f"_col{k}.png"
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", *sum((["-i", str(r)] for r in chunk), []), "-filter_complex", f"vstack=inputs={len(chunk)}", str(c)], check=True)
        cols.append(c)
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(cols[0]), "-i", str(cols[1]), "-filter_complex", "[0]pad=iw+30:ih:0:0:white[a];[a][1]hstack=2", str(out / "ambience.png")], check=True)
    (out / "ambience.json").write_text(json.dumps(report, indent=1), encoding="utf-8")
    print(json.dumps(report, indent=1))
    return 0


if __name__ == "__main__":
    sys.exit(main(Path(sys.argv[1])))
