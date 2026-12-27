"""Control de calidad de MOVIMIENTO (adaptado de tools/study/qa_motion.py y motion.py del Ricks Clips Style Kit, MIT,
© 2026 @caesarscales). Umbrales = lo que consigue el 75% de 19 Shorts virales medidos fotograma a fotograma.

Mide en un vídeo (vale una versión de baja resolución): % de fotogramas con movimiento, fotogramas muertos, tramo quieto
más largo, % de pantalla en movimiento y cada cuántos segundos cambia la composición. La franja de subtítulos se ignora.
Uso: python -m cutaway.engine.motion_qa video.mp4
"""
from __future__ import annotations

import subprocess
import sys

import numpy as np

FPS = 30
TARGETS = [  # (clave, nombre, operador, objetivo)
    ("any_moving_pct", "fotogramas con movimiento %", ">=", 95),
    ("local_moving_pct", "movimiento propio (no cámara) %", ">=", 91),
    ("dead_pct", "fotogramas muertos %", "<=", 4.5),
    ("longest_dead_s", "tramo quieto más largo s", "<=", 0.7),
    ("moving_area_pct", "pantalla en movimiento %", ">=", 30),
    ("composition_change_s", "cambio de composición cada s", "<=", 2.2),
    ("hard_cuts", "cortes secos", "<=", 2),
]
# Infografía (25-11-2026): medido en los Shorts virales de referencia de este estilo (mapas y titulares sobre fondo fijo):
# ~42 % de fotogramas con movimiento local, tramos quietos de hasta 4,5 s y composición nueva cada ~4 s. Objetivo: igualarlos o mejorarlos.
TARGETS_INFO = [
    ("any_moving_pct", "fotogramas con movimiento %", ">=", 45),
    ("local_moving_pct", "movimiento propio (no cámara) %", ">=", 42),
    ("dead_pct", "fotogramas muertos %", "<=", 55),
    ("longest_dead_s", "tramo quieto más largo s", "<=", 3.0),
    ("composition_change_s", "cambio de composición cada s", "<=", 4.5),
    ("hard_cuts", "cortes secos", "<=", 2),
]


def _frames(path: str, w: int, h: int, fmt: str, ch: int):
    p = subprocess.Popen(["ffmpeg", "-v", "error", "-i", path, "-vf", f"scale={w}:{h}:flags=area", "-pix_fmt", fmt, "-f", "rawvideo", "-"],
                         stdout=subprocess.PIPE)
    n = w * h * ch
    while True:
        b = p.stdout.read(n)
        if len(b) < n:
            break
        yield np.frombuffer(b, np.uint8).reshape(h, w, ch) if ch > 1 else np.frombuffer(b, np.uint8).reshape(h, w)
    p.wait()


def _struct_cuts(path: str, thr: float = 18.0, ratio: float = 5.0) -> list[int]:
    """Fotogramas donde cambia de golpe la composición (bordes y masas), aunque los colores sigan iguales."""
    import cv2
    B = np.array([cv2.resize(cv2.GaussianBlur(f, (5, 5), 0), (9, 16), interpolation=cv2.INTER_AREA).astype(np.float32)
                  for f in _frames(path, 36, 64, "gray", 1)])
    if len(B) < 2:
        return []
    d = np.abs(B[1:] - B[:-1]).mean((1, 2))
    out, i = [], 0
    while i < len(d):
        med = float(np.median(d[max(0, i - 15):i + 16]))
        if d[i] > thr and d[i] > ratio * max(med, 0.5):
            out.append(i); i += 8
        else:
            i += 1
    return out


STILL_KEYS = ("photo", "freeze", "tbc")   # lo que congela la imagen a propósito


def still_windows(tl: dict, fps: int = 30) -> list[tuple[float, float]]:
    """Segundos (inicio, fin) de los planos que son una imagen quieta a propósito: la foto que sale con destello, el congelado y el «TO BE CONTINUED».
    27-12-2026: la foto de familia de «La barbacoa» se mira 1,03 s y el control (0,9 s) tiró el vídeo."""
    out = []
    for s in tl.get("scenes") or []:
        beats = (s.get("visual") or {}).get("beats") or []; t0 = s["start"] / fps; end = t0 + s["frames"] / fps
        for i, b in enumerate(beats):
            if any(b.get(k) for k in STILL_KEYS):
                out.append((round(t0 + float(b.get("at") or 0), 2), round(t0 + float(beats[i + 1].get("at") or 0) if i + 1 < len(beats) else end, 2)))
    return out


def measure(path: str, still: list | None = None) -> dict:
    import cv2
    W, H = 180, 320
    ys, xs = np.mgrid[4:H - 4:6, 4:W - 4:6]
    pts = np.stack([xs.ravel(), ys.ravel()], 1).astype(np.float32)
    cap = np.zeros((H, W), bool); cap[int(0.57 * H):int(0.77 * H)] = True   # franja de subtítulos
    keep = ~cap[ys, xs].ravel()
    gx0 = np.arange(W)[None, :]; gy0 = np.arange(H)[:, None]
    cam, loc, prev = [], [], None
    for f in _frames(path, W, H, "gray", 1):
        if prev is None:
            prev = f; continue
        flow = cv2.calcOpticalFlowFarneback(prev, f, None, 0.5, 3, 15, 3, 5, 1.2, 0)
        fv = flow[ys, xs].reshape(-1, 2)
        A, _ = cv2.estimateAffinePartial2D(pts[keep], pts[keep] + fv[keep], method=cv2.RANSAC, ransacReprojThreshold=0.8)
        if A is None:
            A = np.array([[1, 0, 0], [0, 1, 0]], np.float32)
        sc = float(np.hypot(A[0, 0], A[1, 0]))
        gx = A[0, 0] * gx0 + A[0, 1] * gy0 + A[0, 2] - gx0
        gy = A[1, 0] * gx0 + A[1, 1] * gy0 + A[1, 2] - gy0
        res = np.hypot(flow[..., 0] - gx, flow[..., 1] - gy)
        mov = (res > 0.5) & ~cap
        cam.append(max(float(np.mean(np.hypot(gx, gy))), abs(sc - 1) * 90))
        loc.append(float(mov.sum() / (~cap).sum()))
        prev = f
    cam, loc = np.array(cam), np.array(loc)
    N = len(cam)
    if N == 0:
        return {}
    dead = (cam <= 0.08) & (loc <= 0.01)
    runs, r = [0], 0
    for i, x in enumerate(dead):
        x = x and not any(a <= (i + 1) / FPS <= b for a, b in still or [])
        r = r + 1 if x else 0; runs.append(r)
    # cambios de composición (cortes + fundidos + barridos) por histograma de color
    V = np.array([f for f in _frames(path, 36, 64, "rgb24", 3)], np.float32)
    Hh = np.array([np.concatenate([np.histogram(f[..., c], 16, (0, 256))[0] for c in range(3)]) / f[..., 0].size for f in V])
    d1 = np.abs(Hh[1:] - Hh[:-1]).sum(1); d8 = np.abs(Hh[8:] - Hh[:-8]).sum(1); ev = []; at = []; i = 0
    while i < len(d8):
        if d8[i] > 0.9:
            j = i
            while j < len(d8) and d8[j] > 0.9:
                j += 1
            seg = d1[i:j + 8]; ev.append("cut" if seg.max() / max(seg.sum(), 1e-6) > 0.5 else "soft"); at.append(i); i = j + 8
        else:
            i += 1
    # + cortes dentro del MISMO escenario (otro ángulo, otra pared): el histograma de color apenas cambia, la ESTRUCTURA sí
    # (19-12-2026: con `places: few` el QA veía 3 cambios en vez de 9 y tiraba vídeos buenos). Pico de diferencia entre
    # fotogramas seguidos en miniatura 9×16 (>18 y >5× la mediana de su entorno): un corte; un movimiento suave de cámara no.
    for k in _struct_cuts(path):
        if all(abs(k - a) > 8 for a in at):
            ev.append("angle"); at.append(k)
    dur = N / FPS
    return {"any_moving_pct": round(100 * float(np.mean((cam > 0.08) | (loc > 0.01))), 1),
            "local_moving_pct": round(100 * float(np.mean(loc > 0.01)), 1),
            "dead_pct": round(100 * float(np.mean(dead)), 1),
            "longest_dead_s": round(max(runs) / FPS, 2),
            "moving_area_pct": round(100 * float(loc.mean()), 1),
            "composition_change_s": round(dur / max(len(ev), 1), 2),
            "hard_cuts": ev.count("cut")}


# Humor de Earl (11-12-2026): medido en el Short de referencia de @elrizoloco que pidió Luis (cortes secos entre pasos):
# 60 % con movimiento, tramo quieto máx. 0,9 s, composición nueva cada 4,51 s y 4 cortes secos en 22,6 s (≈ 1 cada 5,6 s).
# Objetivo: igualarlo o mejorarlo; los cortes secos son el estilo (uno por escena), no un fallo.
TARGETS_HUMOR = [
    ("any_moving_pct", "fotogramas con movimiento %", ">=", 60),
    ("dead_pct", "fotogramas muertos %", "<=", 40),
    ("longest_dead_s", "tramo quieto más largo s", "<=", 0.9),
    ("composition_change_s", "cambio de composición cada s", "<=", 4.95),
    ("hard_cuts", "cortes secos", "<=", 12),
]


def verdict(m: dict, style: str = "cutaway") -> list[tuple[str, float, str, float, bool]]:
    out = []
    for k, name, op, tgt in (TARGETS_HUMOR if style == "humor" else TARGETS_INFO if style == "infographic" else TARGETS):
        v = m.get(k)
        if v is None:
            continue
        out.append((name, v, op, tgt, v >= tgt if op == ">=" else v <= tgt))
    return out


def main(argv=None) -> int:
    args = argv or sys.argv[1:]
    path = args[0]
    style = args[1] if len(args) > 1 else "cutaway"   # «infographic» usa los umbrales de su propio estilo
    m = measure(path)
    fails = 0
    for name, v, op, tgt, ok in verdict(m, style):
        fails += not ok
        print(f"{'PASA' if ok else 'FALLA'}  {name:34s} {v:7.2f}  (objetivo {op} {tgt})")
    print("RESULTADO:", "PASA" if not fails else f"{fails} fallo(s)")
    return 0 if not fails else 1


if __name__ == "__main__":
    raise SystemExit(main())
