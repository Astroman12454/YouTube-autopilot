"""Verificación por píxeles del ambiente animado: cada efecto con región debe
  1) cambiar la imagen SOLO dentro de su región (más un margen para halos/brillos), no como filtro de pantalla;
  2) moverse: dos instantes distintos difieren dentro de la región;
  3) verse: el cambio frente al plano sin ambiente supera un umbral mínimo.
Uso: python -m video_engine.experiments.ambience_check <dir>   (imprime un JSON y sale con 1 si algo falla)
"""
from __future__ import annotations

import json
import os
import subprocess
import sys
from pathlib import Path

import numpy as np
from PIL import Image

from ..providers.base import VideoJob
from ..providers.render3d import RENDER_DIR, build_props

SCALE = 0.25
CASES = [   # (nombre, decorado, frase, mood, spec, margen permitido fuera de la región (fracción del encuadre))
    ("ventana_lluvia", "lib:detective_office", "It was raining that night.", "noir", None, 0.02),
    ("lampara", "lib:interrogation_room", "He was questioned for hours while the lamp buzzed.", "tense", None, 0.06),
    ("haz_polvo", "lib:warehouse", "The crates sat untouched for years in 1950.", "mystery", None, 0.02),
    ("tv", "generated", "Live TV dissolved into interference, 1987.", "mystery",
     {"kind": "interior", "time": "night", "items": [{"type": "tv_crt", "layer": "mid", "x": 0.5}]}, 0.3),
    ("cortina", "lib:living_room", "That night a cold wind blew through the open window.", "dread", None, 0.04),
    ("agua", "lib:harbor_dock", "A boat left the harbor in the fog.", "dread", None, 0.02),
]


def _still(comp: str, props: dict, png: Path, t: float, browser: str | None) -> np.ndarray:
    pp = png.with_suffix(".json")
    pp.write_text(json.dumps(props), encoding="utf-8")
    cmd = ["npx", "remotion", "still", "src/index.ts", comp, str(png), f"--props={pp}", f"--frame={int(t * 30)}", "--log=error", f"--scale={SCALE}"]
    if browser:
        cmd.append(f"--browser-executable={browser}")
    subprocess.run(cmd, cwd=RENDER_DIR, check=True)
    return np.asarray(Image.open(png).convert("L"), dtype=np.int16)


def _union(regions):
    xs = [r[0] for r in regions] + [r[0] + r[2] for r in regions]
    ys = [r[1] for r in regions] + [r[1] + r[3] for r in regions]
    return min(xs), min(ys), max(xs), max(ys)


def check(out: Path) -> dict:
    out.mkdir(parents=True, exist_ok=True)
    browser = os.environ.get("REMOTION_BROWSER_EXECUTABLE")
    res = {}
    for name, setting, text, mood, spec, margin in CASES:
        sc = {"scene_id": name, "shot_type": "reconstruction_3d", "_text": text,
              "staging": {"setting": setting, "props": [], "figures": [], **({"spec": spec} if spec else {})},
              "animation": {"version": 1, "camera": [{"t": 0, "zoom": 1.02, "x": 0, "y": 0}], "actions": [], "ambient": [], "sfx": []}}
        comp, after = build_props(VideoJob(scene_id=name, prompt="", duration_s=4.0, extra={"scene": sc, "cast": [], "mood": mood, "render_style": "illustrated_2d"}))
        regs = [f["region"] for f in after["ambience"] if f.get("region")]
        if not regs or len(regs) < len(after["ambience"]):
            res[name] = {"skip": "efecto sin región (exterior a pantalla completa)", "fx": [f["type"] for f in after["ambience"]]}
            continue
        base = _still(comp, dict(after, ambience=[]), out / f"{name}_0.png", 1.5, browser)
        a1 = _still(comp, after, out / f"{name}_1.png", 1.5, browser)
        a2 = _still(comp, after, out / f"{name}_2.png", 2.7, browser)
        h, w = base.shape
        x0, y0, x1, y1 = _union(regs)
        # la cámara (zoom 1,02) desplaza un poco: margen + borde de ese zoom
        mx, my = margin + 0.02, margin + 0.02
        inside = np.zeros_like(base, dtype=bool)
        inside[max(0, int((y0 - my) * h)):int((y1 + my) * h), max(0, int((x0 - mx) * w)):int((x1 + mx) * w)] = True
        d = np.abs(a1 - base) > 6
        dt = np.abs(a2 - a1) > 6
        leak = float(d[~inside].mean()) if (~inside).any() else 0.0
        res[name] = {"fx": [f["type"] for f in after["ambience"]], "changed_in_region_pct": round(100 * float(d[inside].mean()), 2),
                     "leak_outside_pct": round(100 * leak, 3), "moves_pct": round(100 * float(dt[inside].mean()), 2)}
        r = res[name]
        r["ok"] = r["leak_outside_pct"] < 0.5 and r["changed_in_region_pct"] > 0.3 and r["moves_pct"] > 0.1
    return res


if __name__ == "__main__":
    rep = check(Path(sys.argv[1]))
    print(json.dumps(rep, indent=1))
    sys.exit(0 if all(v.get("ok", True) for v in rep.values()) else 1)
