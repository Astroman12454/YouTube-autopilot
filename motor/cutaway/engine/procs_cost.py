"""Cuánto tarda en dibujarse un vídeo 3D con 1, 2, 3 o 4 Chrome a la vez EN LA MÁQUINA DE GITHUB (Luis, 20-12-2026: «el render está tardando demasiado»).

Toma props.json de un vídeo ya hecho y dibuja los mismos N fotogramas repartidos entre k Chrome, con las mismas piezas que un vídeo de verdad (`takes.lanes` y `takes.photos`, 29-12-2026).
No gasta voz, no publica y no toca episodios. Uso: python -m cutaway.engine.procs_cost props.json --frames 96 --start 300 --procs 1,2,4 --q 1.5
"""
from __future__ import annotations

import argparse
import json
import os
import shutil
import statistics
import tempfile
import time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from . import takes


def measure(b: Path, props: Path, frames: int, procs: int, tmp: Path, start: int = 0, q: str = takes.Q) -> dict:
    d = tmp / f"k{procs}_{q}"; L = takes.lanes([{"a": start, "b": start + frames - 1}], procs); t0 = time.time()
    with ThreadPoolExecutor(len(L)) as ex:
        T = list(ex.map(lambda v: takes.photos(props, v[1], d / str(v[0]), q=q, bundle=b), enumerate(L)))
    secs = time.time() - t0; ms = sorted(v for t in T for v in list(t.values())[1:]); shutil.rmtree(d, ignore_errors=True)
    return {"procs": len(L), "q": q, "seconds": round(secs, 1), "s_per_frame": round(secs / frames, 2), "median_ms": round(statistics.median(ms)) if ms else 0, "drawing_s_per_frame": round(statistics.median(ms) / 1000 / len(L), 2) if ms else 0}


def main() -> None:
    ap = argparse.ArgumentParser(); ap.add_argument("props"); ap.add_argument("--frames", type=int, default=96); ap.add_argument("--start", type=int, default=0); ap.add_argument("--procs", default="1,2,4"); ap.add_argument("--q", default=takes.Q); a = ap.parse_args()
    tmp = Path(tempfile.mkdtemp(prefix="procs_"))
    try:
        b = takes.bundled(tmp / "paquete"); res = [measure(b, Path(a.props).resolve(), a.frames, int(k), tmp, a.start, q) for q in a.q.split(",") for k in a.procs.split(",")]
        print(json.dumps({"cpus": os.cpu_count(), "frames": a.frames, "results": res}))
    finally:
        shutil.rmtree(tmp, ignore_errors=True)


if __name__ == "__main__":
    main()
