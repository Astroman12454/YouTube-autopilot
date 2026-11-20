"""QA visual con OpenCV (opcional): flujo óptico para separar el movimiento de cámara del movimiento DENTRO de la escena.

`motion_qa.py` mide si el plano evoluciona (diferencia de fotogramas). Esto añade lo que esa métrica no distingue:
- **local_motion_pct**: % de píxeles que se mueven distinto que la cámara (personajes, agua, objetos, luz). Un plano
  que solo tiene zoom/paneo da valores bajos aunque "cambie" mucho.
  La cámara se estima por fotograma como una transformación global (traslación + zoom + giro, RANSAC sobre el flujo)
  y se resta: el zoom no cuenta como "movimiento en la escena".
- **camera_px_s**: velocidad media de la cámara (desplazamiento medio que explica la transformación global).
- **judder**: irregularidad del movimiento de cámara (desviación de la aceleración entre fotogramas; alto = tirones).
- **jumps**: saltos de imagen dentro de un plano (diferencia > 6× la mediana del plano), excluidos los cortes y el
  golpe/destello de entrada intencionado de cada plano (ENTRY_S).
- **static_s**: tramo más largo sin movimiento perceptible (flujo < 0,15 px/fotograma).
- **sharpness / contrast / luma**: varianza del laplaciano, desviación y media de luminancia (detecta planos
  lavados, negros o desenfocados).

Si `cv2` no está instalado, `available()` devuelve False y el motor sigue con `motion_qa` (no es una dependencia dura).
Uso: python -m video_engine.cv_qa <video.mp4> [--spans '[["s07",0,3.73],...]']
"""
from __future__ import annotations

import json
import subprocess
import sys
from pathlib import Path

import numpy as np

FPS = 15
ENTRY_S = 0.35   # golpe de zoom + destello blanco de entrada (intencionados): no cuentan como salto
SIZE = (270, 480)


def available() -> bool:
    try:
        import cv2  # noqa: F401
        return True
    except ImportError:
        return False


def _frames(video: Path) -> np.ndarray:
    w, h = SIZE
    raw = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", str(video), "-vf", f"fps={FPS},scale={w}:{h},format=gray",
                          "-f", "rawvideo", "-"], capture_output=True, timeout=600, check=True).stdout
    return np.frombuffer(raw, dtype=np.uint8).reshape(-1, h, w)


def scene_metrics(frames: np.ndarray) -> dict:
    import cv2
    cam, local, mags, diffs, sharp = [], [], [], [], []
    for i in range(1, len(frames)):
        a, b = frames[i - 1], frames[i]
        flow = cv2.calcOpticalFlowFarneback(a, b, None, 0.5, 3, 15, 3, 5, 1.2, 0)
        gy, gx = np.mgrid[4:a.shape[0]:8, 4:a.shape[1]:8]
        p0 = np.stack([gx.ravel(), gy.ravel()], 1).astype(np.float32)
        p1 = p0 + flow[gy.ravel(), gx.ravel()]
        M, _ = cv2.estimateAffinePartial2D(p0, p1, method=cv2.RANSAC, ransacReprojThreshold=1.0)
        if M is None:
            M = np.array([[1, 0, 0], [0, 1, 0]], np.float32)
        yy, xx = np.mgrid[0:a.shape[0], 0:a.shape[1]].astype(np.float32)
        camf = np.stack([M[0, 0] * xx + M[0, 1] * yy + M[0, 2] - xx, M[1, 0] * xx + M[1, 1] * yy + M[1, 2] - yy], 2)
        med = camf.reshape(-1, 2).mean(0)
        resid = np.linalg.norm(flow - camf, axis=2)
        textured = cv2.Laplacian(a, cv2.CV_32F).__abs__() > 2      # el flujo solo es fiable donde hay textura
        local.append(float((resid[textured] > 0.6).mean()) if textured.any() else 0.0)
        cam.append(med)
        mags.append(float(np.linalg.norm(flow, axis=2).mean()))
        diffs.append(float(np.abs(a.astype(np.int16) - b).mean()))
        sharp.append(float(cv2.Laplacian(b, cv2.CV_64F).var()))
    cam = np.array(cam)
    acc = np.diff(cam, axis=0) if len(cam) > 2 else np.zeros((1, 2))
    med_d = np.median(diffs) if diffs else 0
    jumps = [round(i / FPS, 2) for i, d in enumerate(diffs) if med_d > 0 and d > 6 * med_d and d > 8]
    run = best = 0
    for m in mags:
        run = run + 1 if m < 0.15 else 0
        best = max(best, run)
    f = frames.astype(np.float32)
    return {
        "local_motion_pct": round(100 * float(np.mean(local)), 2) if local else 0.0,
        "camera_px_s": round(float(np.linalg.norm(cam, axis=1).mean()) * FPS * (1080 / SIZE[0]), 1) if len(cam) else 0.0,
        "judder": round(float(np.linalg.norm(acc, axis=1).std()), 3),
        "jumps_s": jumps,
        "static_s": round(best / FPS, 2),
        "sharpness": round(float(np.mean(sharp)), 1) if sharp else 0.0,
        "contrast": round(float(f.std(axis=(1, 2)).mean()), 1),
        "luma": round(float(f.mean()), 1),
    }


def report(video: Path, spans: list[tuple[str, float, float]] | None = None) -> dict:
    if not available():
        return {"available": False}
    fr = _frames(video)
    spans = spans or [("all", 0.0, len(fr) / FPS)]
    out = {"available": True, "fps": FPS, "scenes": {}}
    for sid, start, dur in spans:
        a, b = int(round((start + ENTRY_S) * FPS)), int((start + dur) * FPS) - 1    # sin la entrada ni el corte
        if b - a > 3:
            out["scenes"][sid] = scene_metrics(fr[a:b])
    vals = list(out["scenes"].values())
    if vals:
        out["mean"] = {k: round(float(np.mean([v[k] for v in vals])), 2) for k in vals[0] if not isinstance(vals[0][k], list)}
        out["jumps_total"] = sum(len(v["jumps_s"]) for v in vals)
    return out


if __name__ == "__main__":
    v = Path(sys.argv[1])
    sp = json.loads(sys.argv[sys.argv.index("--spans") + 1]) if "--spans" in sys.argv else None
    print(json.dumps(report(v, sp), indent=1))
