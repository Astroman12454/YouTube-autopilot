"""Chequeo previo OBLIGATORIO antes de lanzar un render en Actions (norma de Luis, 2-12-2026: «antes de que empiece la
producción, asegúrate de que está dentro del motor todo lo posible para que no falle»).

Hace en local, con el mismo código que el render de Actions:
1. validación del episodio + vista previa anotada + revisión (errores bloquean);
2. vídeo proxy de 270x480 del episodio entero (tiempos proporcionales: sin voz);
3. el MISMO control de movimiento que el QA final (tramo quieto, cortes secos, cambio de composición, movimiento),
   y dice DÓNDE falla: segundo, escena, plano y sitio (escenario 3D) para arreglarlo antes de gastar el render.
Un fotograma suelto corrupto del render local (mosaico) se ignora: en Actions no aparece.

Uso: python -m cutaway.engine.preflight episodes/<id>.json      → código 0 si se puede renderizar
"""
from __future__ import annotations

import argparse
import json
import os
import subprocess
from pathlib import Path

import numpy as np

from .run import RENDER, ROOT, needs_webgl
from . import motion_qa as Q

MARGIN = ("cambio de composición", "fotogramas muertos", "fotogramas con movimiento")
BLOCK = ("tramo quieto", "cambio de composición", "cortes secos", "fotogramas con movimiento", "movimiento propio", "fotogramas muertos")   # todo menos «pantalla en movimiento %» (aviso)


def _proxy(props: Path, out: Path) -> None:
    cmd = ["npx", "remotion", "render", "src/index.ts", "Episode", str(out), f"--props={props}", "--scale=0.25", "--log=error",
           f"--concurrency={os.environ.get('CUTAWAY_CONCURRENCY', '100%')}"]
    if needs_webgl(props):
        cmd.append("--gl=swangle")
    if os.environ.get("REMOTION_BROWSER_EXECUTABLE"):
        cmd.append(f"--browser-executable={os.environ['REMOTION_BROWSER_EXECUTABLE']}")
    subprocess.run(cmd, cwd=RENDER, check=True, timeout=5400)


def _where(props: dict, t: float) -> str:
    for s in props["scenes"]:
        a, b = s["start"] / 30, (s["start"] + s["frames"]) / 30
        if a <= t < b:
            shots = (s["visual"] or {}).get("shots") or []
            loc = ""
            for sh in shots:
                if a + sh["at"] <= t:
                    loc = (sh.get("loc") or {}).get("id", "")
            return f"{s['id']}" + (f" · sitio {loc}" if loc else "")
    return "?"


def locate(path: str) -> dict:
    """Tramos quietos y cortes secos con su segundo (misma medida que motion_qa.measure)."""
    import cv2
    W, H = 180, 320
    ys, xs = np.mgrid[4:H - 4:6, 4:W - 4:6]
    pts = np.stack([xs.ravel(), ys.ravel()], 1).astype(np.float32)
    cap = np.zeros((H, W), bool); cap[int(0.57 * H):int(0.77 * H)] = True
    keep = ~cap[ys, xs].ravel(); gx0 = np.arange(W)[None, :]; gy0 = np.arange(H)[:, None]
    cam, loc, prev = [], [], None
    for f in Q._frames(path, W, H, "gray", 1):
        if prev is None:
            prev = f; continue
        flow = cv2.calcOpticalFlowFarneback(prev, f, None, 0.5, 3, 15, 3, 5, 1.2, 0); fv = flow[ys, xs].reshape(-1, 2)
        A, _ = cv2.estimateAffinePartial2D(pts[keep], pts[keep] + fv[keep], method=cv2.RANSAC, ransacReprojThreshold=0.8)
        if A is None:
            A = np.array([[1, 0, 0], [0, 1, 0]], np.float32)
        sc = float(np.hypot(A[0, 0], A[1, 0])); gx = A[0, 0] * gx0 + A[0, 1] * gy0 + A[0, 2] - gx0; gy = A[1, 0] * gx0 + A[1, 1] * gy0 + A[1, 2] - gy0
        res = np.hypot(flow[..., 0] - gx, flow[..., 1] - gy)
        cam.append(max(float(np.mean(np.hypot(gx, gy))), abs(sc - 1) * 90)); loc.append(float(((res > 0.5) & ~cap).sum() / (~cap).sum())); prev = f
    dead = (np.array(cam) <= 0.08) & (np.array(loc) <= 0.01)
    still, r, st = [], 0, 0
    for i, x in enumerate(list(dead) + [False]):
        if x:
            st = i if r == 0 else st; r += 1
        else:
            if r / Q.FPS > 0.7:
                still.append((st / Q.FPS, r / Q.FPS))
            r = 0
    V = np.array([f for f in Q._frames(path, 36, 64, "rgb24", 3)], np.float32)
    Hh = np.array([np.concatenate([np.histogram(f[..., c], 16, (0, 256))[0] for c in range(3)]) / f[..., 0].size for f in V])
    d1 = np.abs(Hh[1:] - Hh[:-1]).sum(1); d8 = np.abs(Hh[8:] - Hh[:-8]).sum(1)
    glitch = {i for i in range(1, len(Hh) - 1) if np.abs(Hh[i - 1] - Hh[i + 1]).sum() < 0.3 and min(d1[i - 1], d1[i]) > 0.6}   # fotograma suelto corrupto
    cuts, i = [], 0
    while i < len(d8):
        if d8[i] > 0.9:
            j = i
            while j < len(d8) and d8[j] > 0.9:
                j += 1
            seg = d1[i:j + 8]; k = i + int(seg.argmax())
            if seg.max() / max(seg.sum(), 1e-6) > 0.5 and not ({k, k + 1} & glitch):
                cuts.append(k / Q.FPS)
            i = j + 8
        else:
            i += 1
    return {"still": still, "cuts": cuts, "glitches": sorted(g / Q.FPS for g in glitch)}


def main(argv=None) -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("episode")
    ap.add_argument("--out", default=None)
    a = ap.parse_args(argv)
    from . import preview
    ep_path = Path(a.episode); out = Path(a.out or ROOT / "out" / "preflight" / ep_path.stem).resolve()
    if preview.main([str(ep_path), "--out", str(out)]) != 0:
        print("PREFLIGHT: la vista previa tiene errores → no se renderiza"); return 1
    ep = json.loads(ep_path.read_text(encoding="utf-8")); style = "humor" if ep.get("format") == "humor" else ep.get("style", "cutaway")
    _proxy(out / "props.json", out / "proxy.mp4")
    m = Q.measure(str(out / "proxy.mp4")); props = json.loads((out / "props.json").read_text(encoding="utf-8"))
    where = locate(str(out / "proxy.mp4"))
    m["hard_cuts"] = len(where["cuts"])   # sin los fotogramas corruptos del render local
    bad = []
    for name, v, op, tgt, ok in Q.verdict(m, style):
        # margen de seguridad (Apolo 13, 3-12-2026): el proxy dio 2,04 s y 4,4 % y el render real 2,29 s y 4,6 % → suspendió.
        # El proxy tiene que pasar con un 10 % de holgura sobre el objetivo del QA real.
        if style == "humor" and "cambio de composición" in name:
            tgt = round(tgt * 1.1, 2)
            ok = v <= tgt
        elif style != "humor" and ok and any(b in name for b in MARGIN):
            ok = (v <= tgt * 0.9) if op == "<=" else (v >= min(100.0, tgt * 1.02))
        print(f"{'OK ' if ok else 'MAL'} {name}: {v} (objetivo {op} {tgt})")
        if not ok and any(b in name for b in BLOCK):
            bad.append(name)
    for t, d in where["still"]:
        print(f"  tramo quieto {d:.2f} s en {t:.2f} s → {_where(props, t)}")
    for t in where["cuts"]:
        print(f"  corte seco en {t:.2f} s → {_where(props, t)}")
    if where["glitches"]:
        print(f"  (ignorados {len(where['glitches'])} fotogramas corruptos del render local)")
    (out / "preflight.json").write_text(json.dumps({"motion": m, **where, "blocking": bad}, indent=1), encoding="utf-8")
    if bad:
        print("PREFLIGHT: NO se renderiza en Actions. Arregla:", ", ".join(bad)); return 1
    print("PREFLIGHT: OK → se puede lanzar el render"); return 0


if __name__ == "__main__":
    raise SystemExit(main())
