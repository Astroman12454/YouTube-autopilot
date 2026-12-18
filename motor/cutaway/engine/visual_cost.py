"""Cronometra en local los mismos 60 fotogramas con y sin una mejora visual.

python -m cutaway.engine.visual_cost out/preview/episodio/direccion/props.json
"""
from __future__ import annotations

import argparse
import hashlib
import json
import os
from pathlib import Path
import shutil
import statistics
import subprocess
from tempfile import TemporaryDirectory
import time

from PIL import Image

from . import lookbook, qa, review
from .run import RENDER
from .validate import SPEC


def measure(props: dict, browser: str) -> float:
    """Incluye el arranque de Remotion. Comprueba los JPEG fuera del cronómetro."""
    with TemporaryDirectory() as tmp:
        spec, out = Path(tmp) / "props.json", Path(tmp) / "frames"
        spec.write_text(json.dumps(props), encoding="utf-8")
        cmd = ["node", "node_modules/@remotion/cli/remotion-cli.js", "render", "src/index.ts",
               "Episode", str(out), "--sequence", "--frames=0-59", f"--props={spec}",
               "--gl=swangle", "--concurrency=1", f"--browser-executable={browser}",
               "--log=error", "--image-format=jpeg", "--jpeg-quality=92"]
        tic = time.perf_counter()
        subprocess.run(cmd, check=True, cwd=RENDER, timeout=900)
        elapsed = time.perf_counter() - tic
        images = list(out.glob("*.jpeg"))
        if len(images) != 60:
            raise ValueError(f"se esperaban 60 fotogramas y hay {len(images)}")
        for path in images:
            with Image.open(path) as frame:
                if frame.size != (1080, 1920) or qa.is_tiled(frame.convert("L").resize((108, 192))) or review.dark_3d(frame):
                    raise ValueError(f"muestra no válida en {path.name}, revisa dimensiones, bandas y negros")
        return elapsed


def compare(props: dict, browser: str, upgrade: str, pairs: int) -> dict:
    if (props.get("width"), props.get("height"), props.get("fps")) != (1080, 1920, 30) or props["total_frames"] <= 60:
        raise ValueError("usa una toma vertical de 1080 × 1920 y 30 FPS con más de 60 fotogramas")
    lookbook.direction_frames(props, [])
    base, changed = lookbook.variants(props, upgrade)
    flags = {"smooth_30", "hook_30", "hook_freeze"}
    if upgrade in flags and flags.intersection(base["upgrades"]):
        raise ValueError("elige una toma sin otro perfil de movimiento para aislar su coste")
    runs = []
    for n in range(pairs):
        order = [("base", base), (upgrade, changed)]
        for label, variant in (order if n % 2 == 0 else reversed(order)):
            seconds = measure(variant, browser)
            runs.append({"perfil": label, "segundos": round(seconds, 3)})
    medians = {k: statistics.median(r["segundos"] for r in runs if r["perfil"] == k) for k in ("base", upgrade)}
    return {"muestra": "60 fotogramas locales con arranque, 1080 × 1920, 30 FPS, WebGL por software",
            "mediciones": runs, "medianas_s": medians,
            "aviso": "Mide sin otras cargas. Una pasada no demuestra una mejora ni garantiza diez minutos en Actions."}


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("props", type=Path)
    ap.add_argument("--upgrade", choices=[u for u in SPEC["upgrades"] if u != "cam_sfx"], default="clay_depth")
    ap.add_argument("--pares", choices=[1, 2, 3], type=int, default=1, help="repeticiones con orden alterno")
    args = ap.parse_args(argv)
    browser = shutil.which(os.environ.get("REMOTION_BROWSER_EXECUTABLE") or "chromium")
    if not browser:
        ap.error("indica la ruta local de Chrome en REMOTION_BROWSER_EXECUTABLE")
    raw = args.props.read_bytes()
    try:
        result = compare(json.loads(raw), browser, args.upgrade, args.pares)
    except ValueError as exc:
        ap.error(str(exc))
    result["huella_props"] = hashlib.sha256(raw).hexdigest()
    print(json.dumps(result, indent=2, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
