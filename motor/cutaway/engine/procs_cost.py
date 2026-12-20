"""Cuánto tarda el render 3D con 1, 2 o 3 Chrome a la vez EN EL RUNNER (Luis, 20-12-2026: «el render está tardando demasiado»).

Toma props.json de un vídeo ya renderizado, dibuja los mismos N fotogramas repartidos entre k procesos (uno por Chrome, una pestaña
cada uno, como `run.render_split`) y mide el tiempo y los fotogramas rotos. No gasta voz, no publica y no toca episodios.
Uso: python -m cutaway.engine.procs_cost props.json --frames 240 --procs 1,2,3
"""
from __future__ import annotations

import argparse
import json
import os
import shutil
import subprocess
import tempfile
import time
from pathlib import Path

from .run import RENDER


def bundle(out: Path) -> Path:
    b = out / "bundle"
    subprocess.run(["npx", "remotion", "bundle", "src/index.ts", f"--out-dir={b}", "--log=error"], cwd=RENDER, check=True, timeout=900)
    return b


def measure(b: Path, props: Path, frames: int, procs: int, tmp: Path, start: int = 0) -> dict:
    cuts = [start + round(frames * i / procs) for i in range(procs + 1)]
    parts, jobs = [], []
    t0 = time.time()
    for i in range(procs):
        part = tmp / f"k{procs}_p{i}.mp4"; parts.append(part)
        cmd = ["npx", "remotion", "render", str(b), "Episode", str(part), f"--props={props}", "--log=error", "--concurrency=1",
               f"--frames={cuts[i]}-{cuts[i + 1] - 1}", "--gl=swangle", "--muted"]
        if os.environ.get("REMOTION_BROWSER_EXECUTABLE"):
            cmd.append(f"--browser-executable={os.environ['REMOTION_BROWSER_EXECUTABLE']}")
        jobs.append(subprocess.Popen(cmd, cwd=RENDER))
    ok = all(j.wait(timeout=5400) == 0 for j in jobs)
    secs = time.time() - t0
    out = tmp / f"k{procs}.mp4"
    lst = tmp / f"k{procs}.txt"; lst.write_text("".join(f"file '{p}'\n" for p in parts), encoding="utf-8")
    ok = ok and subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", str(lst), "-c", "copy", str(out)]).returncode == 0
    from .qa import broken_frames
    bad = broken_frames(out) if ok else []
    return {"procs": procs, "ok": ok, "seconds": round(secs, 1), "s_per_frame": round(secs / frames, 3), "broken": len(bad)}


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("props")
    ap.add_argument("--frames", type=int, default=240)
    ap.add_argument("--start", type=int, default=0)
    ap.add_argument("--procs", default="1,2,3")
    a = ap.parse_args()
    tmp = Path(tempfile.mkdtemp(prefix="procs_"))
    try:
        b = bundle(tmp)
        res = [measure(b, Path(a.props).resolve(), a.frames, int(k), tmp, a.start) for k in a.procs.split(",")]
        base = res[0]["seconds"]
        for r in res:
            r["vs_first"] = round(r["seconds"] / base, 2) if base else None
        print(json.dumps({"cpus": os.cpu_count(), "frames": a.frames, "results": res}))
    finally:
        shutil.rmtree(tmp, ignore_errors=True)


if __name__ == "__main__":
    main()
