"""Coste del render 3D por partes: cuánto tarda cada pase de un fotograma y cuánto la captura de Remotion.

python -m cutaway.engine.pass_cost props.json [--frames 150-169,620-639,1150-1169]

No toca `cutaway/render/src`: copia el código a `src_perf/`, le pone cronómetros (con una lectura de 1 píxel tras cada pase, que es
lo único que obliga a Chrome a terminar el trabajo de la GPU: `gl.finish()` no espera), renderiza los tramos y borra la copia.
Si `Toon3D.tsx` cambia y falta un ancla, dice cuál para actualizarla aquí. Medido el 21-12-2026 en `mejoras/bloques.md` (B6).
"""
from __future__ import annotations

import argparse
import json
import os
import shutil
import statistics
import subprocess
import time
from pathlib import Path
from tempfile import TemporaryDirectory

from .run import RENDER

PASSES = ["color", "sombras", "resplandor", "normales", "pase_final"]
_SYNC = ('const __gl = r.getContext(); const __P: Record<string, number> = ((globalThis as any).__P = {}); let __t = performance.now();\n'
         '  const __m = (k: string) => { const f = __gl.getParameter(__gl.IMPLEMENTATION_COLOR_READ_FORMAT), y = __gl.getParameter(__gl.IMPLEMENTATION_COLOR_READ_TYPE);\n'
         '    __gl.readPixels(0, 0, 1, 1, f, y, y === __gl.FLOAT ? new Float32Array(4) : y === 0x140B ? new Uint16Array(4) : new Uint8Array(4));\n'
         '    const n = performance.now(); __P[k] = n - __t; __t = n; };\n')
# (ancla en Toon3D.tsx, sustituto). El color se dibuja dos veces (sin y con sombras) para separar el coste de las sombras.
ANCHORS = [
    ("  r.setRenderTarget(p.rtC); r.render(s, c);\n",
     "  " + _SYNC + '  r.shadowMap.enabled = false; r.setRenderTarget(p.rtC); r.render(s, c); __m("color"); r.shadowMap.enabled = true;\n'
     '  r.setRenderTarget(p.rtC); r.render(s, c); __m("color_y_sombras"); __P.triangulos = r.info.render.triangles; __P.llamadas = r.info.render.calls;\n'),
    ("r.setRenderTarget(rt); r.render(p.scene, p.cam); } p.quad.material = p.mat;\n", 'r.setRenderTarget(rt); r.render(p.scene, p.cam); } p.quad.material = p.mat; __m("resplandor");\n'),
    ("    r.setRenderTarget(p.rtN); r.render(s, c);\n", '    r.setRenderTarget(p.rtN); r.render(s, c); __m("normales");\n'),
    # tinta, luz y color + el suavizado de bordes sobre la imagen terminada (24-12-2026)
    ("r.setRenderTarget(null); r.render(p.scene, p.cam); p.quad.material = p.mat;\n  // signos y estrella", 'r.setRenderTarget(null); r.render(p.scene, p.cam); p.quad.material = p.mat; __m("pase_final");\n  // signos y estrella'),
    ("    if (rRef.current && key === last.current) return;\n",
     '    if (rRef.current && key === last.current) { console.log("PERF " + JSON.stringify({ rep: 1, now: Date.now() })); return; }\n'),
    ("      renderCavity(rRef.current, p, b.s, c);\n",
     '      renderCavity(rRef.current, p, b.s, c); console.log("PERF " + JSON.stringify({ now: Date.now(), ...(globalThis as any).__P }));\n'),
]


def instrument(code: str) -> str:
    for old, new in ANCHORS:
        if code.count(old) != 1:
            raise ValueError(f"ancla que ya no está (o está repetida) en Toon3D.tsx, actualiza pass_cost.ANCHORS: {old.strip()!r}")
        code = code.replace(old, new)
    return code


def parse(log: str) -> list[dict]:
    out = []
    for line in log.splitlines():
        i = line.find("PERF {")
        if i >= 0:
            try:
                out.append(json.loads(line[i + 5:line.index("}", i) + 1]))
            except ValueError:
                pass
    return out


def summary(events: list[dict]) -> dict:
    """Medianas en ms. `captura` = lo que pasa entre fotogramas cuando el 3D no se redibuja (pedir fotograma, pantallazo y JPEG)."""
    draws = [e for e in events if "rep" not in e]
    if not draws:
        raise ValueError("ningún fotograma 3D medido")
    med = lambda k: statistics.median(e.get(k, 0.0) for e in draws)
    r = {"color": med("color"), "sombras": max(0.0, med("color_y_sombras") - med("color")), "resplandor": med("resplandor"),
         "normales": med("normales"), "pase_final": med("pase_final")}
    after_draw = [b["now"] - a["now"] for a, b in zip(events, events[1:]) if "rep" not in a and "rep" in b]
    after_rep = [b["now"] - a["now"] for a, b in zip(events, events[1:]) if "rep" in a and "rep" in b]
    gaps = after_rep or after_draw
    r["captura"] = statistics.median(gaps) if gaps else 0.0
    r = {k: round(v) for k, v in r.items()}
    r["total_dibujado"] = sum(r.values())
    r["dibujados"], r["repetidos"] = len(draws), len(events) - len(draws)
    r["triangulos"] = round(med("triangulos"))
    return r


def measure(props: Path, ranges: list[str], browser: str | None) -> dict:
    perf = RENDER / "src_perf"
    shutil.rmtree(perf, ignore_errors=True)
    try:
        shutil.copytree(RENDER / "src", perf)
        toon = perf / "Toon3D.tsx"
        toon.write_text(instrument(toon.read_text(encoding="utf-8")), encoding="utf-8")
        with TemporaryDirectory() as tmp:
            bundle = Path(tmp) / "bundle"
            subprocess.run(["npx", "remotion", "bundle", "src_perf/index.ts", f"--out-dir={bundle}", "--log=error"], cwd=RENDER, check=True, timeout=900)
            res = {}
            for rg in ranges:
                cmd = ["npx", "remotion", "render", str(bundle), "Episode", str(Path(tmp) / f"f_{rg}"), "--sequence", f"--frames={rg}",
                       f"--props={props.resolve()}", "--gl=swangle", "--concurrency=1", "--log=verbose", "--image-format=jpeg", "--jpeg-quality=92"]
                if browser:
                    cmd.append(f"--browser-executable={browser}")
                tic = time.perf_counter()
                p = subprocess.run(cmd, cwd=RENDER, capture_output=True, text=True, timeout=1800)
                if p.returncode:
                    raise RuntimeError(p.stdout[-800:] + p.stderr[-800:])
                res[rg] = {**summary(parse(p.stdout + p.stderr)), "segundos": round(time.perf_counter() - tic, 1)}
            return res
    finally:
        shutil.rmtree(perf, ignore_errors=True)


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("props")
    ap.add_argument("--frames", default="150-169,620-639,1150-1169")
    a = ap.parse_args()
    res = measure(Path(a.props), a.frames.split(","), os.environ.get("REMOTION_BROWSER_EXECUTABLE"))
    print(json.dumps(res, indent=1, ensure_ascii=False))
    keys = PASSES + ["captura", "total_dibujado"]
    print("media de los tramos (ms por fotograma dibujado):", {k: round(statistics.mean(v[k] for v in res.values())) for k in keys})


if __name__ == "__main__":
    main()
