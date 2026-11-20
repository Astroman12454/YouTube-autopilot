"""Control de calidad de las escenas vivas y del audio final.

- Movimiento: compara cada fotograma con el de 1 s antes (gris, desenfocado y reducido a 36×64, 6 fps, para que el
  grano de película no cuente como movimiento) y mide, por plano, el tramo más largo sin evolución perceptible. Un plano completamente quieto más de STATIC_MAX_S se marca (aviso, no bloquea: un plano
  quieto puede estar justificado; tampoco "mucho movimiento" significa calidad).
- Repetición: cuántas veces se usa cada acción en el vídeo.
- Audio: pico verdadero (dBTP) y sonoridad integrada; por encima de −0,5 dBTP se considera saturación (bloquea).
"""
from __future__ import annotations

import subprocess
from pathlib import Path

import numpy as np

FPS = 6
WW, HH = 36, 64
LAG = FPS              # se compara con el fotograma de 1 s antes
STATIC_MAX_S = 2.0
DIFF_MIN = 2.0         # diferencia media (0–255) en 1 s por debajo de la cual el plano "no evoluciona"
TP_MAX = -0.5


def _frames(video: Path) -> np.ndarray:
    raw = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", str(video), "-vf", f"fps={FPS},gblur=sigma=6,scale={WW}:{HH},format=gray",
                          "-f", "rawvideo", "-"], capture_output=True, timeout=300, check=True).stdout
    return np.frombuffer(raw, dtype=np.uint8).reshape(-1, HH, WW).astype(np.float32)


def motion_report(video: Path, scene_spans: list[tuple[str, float, float]]) -> dict:
    f = _frames(video)
    if len(f) < 2:
        return {"error": "sin fotogramas"}
    out, flagged = {}, []
    for sid, start, dur in scene_spans:
        a, b = int(start * FPS) + LAG, min(int((start + dur) * FPS), len(f))   # dentro del plano (sin el corte)
        d = np.array([np.abs(f[i] - f[i - LAG]).mean() for i in range(a, b)]) if b > a else np.zeros(0)
        run = best = 0
        for v in d:
            run = run + 1 if v < DIFF_MIN else 0
            best = max(best, run)
        longest = round(best / FPS, 2)
        out[sid] = {"mean_change": round(float(d.mean()) if len(d) else 0.0, 2), "longest_static_s": longest}
        if longest > STATIC_MAX_S:
            flagged.append(sid)
    return {"scenes": out, "static_scenes": flagged, "fps": FPS, "threshold": DIFF_MIN, "static_max_s": STATIC_MAX_S}


def audio_report(video: Path) -> dict:
    r = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(video), "-af", "ebur128=peak=true:framelog=quiet",
                        "-f", "null", "-"], capture_output=True, text=True, timeout=300)
    lines = [ln.strip() for ln in r.stderr.splitlines()]
    def grab(prefix):
        vals = [ln.split(":", 1)[1].split()[0] for ln in lines if ln.startswith(prefix)]
        try:
            return float(vals[-1])
        except (IndexError, ValueError):
            return None
    tp, lufs = grab("Peak:"), grab("I:")
    return {"true_peak_dbtp": tp, "integrated_lufs": lufs, "clipping": tp is not None and tp > TP_MAX}


def repetition_report(scenes: list[dict]) -> dict:
    count: dict[str, int] = {}
    for sc in scenes:
        for a in (sc.get("animation") or {}).get("actions", []):
            count[a["type"]] = count.get(a["type"], 0) + 1
    return {"actions": count, "overused": [k for k, v in count.items() if v > 3]}
