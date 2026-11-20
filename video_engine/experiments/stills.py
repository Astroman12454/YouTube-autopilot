"""Fotogramas sueltos de un plano (iteración rápida): python -m video_engine.experiments.stills <props.json> <comp> <out_prefix> <seg1> [seg2...]"""
import os
import subprocess
import sys

from ..providers.render3d import RENDER_DIR

props, comp, prefix, *times = sys.argv[1:]
for s in times:
    f = int(float(s) * 30)
    cmd = ["npx", "remotion", "still", "src/index.ts", comp, f"{prefix}_{s}.png", f"--props={props}", f"--frame={f}", "--log=error", "--gl=swangle"]
    if os.environ.get("REMOTION_BROWSER_EXECUTABLE"):
        cmd.append(f"--browser-executable={os.environ['REMOTION_BROWSER_EXECUTABLE']}")
    subprocess.run(cmd, cwd=RENDER_DIR, check=True)
