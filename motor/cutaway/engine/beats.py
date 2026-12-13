"""Ritmo del audio con librosa (Luis, 12-12-2026: añadir librosa al motor).

Tres usos:
1. `sync(cuts, voice.wav)`: en cada render mide cuántos cortes de plano caen en un golpe de la voz (inicio de palabra
   acentuada). Se guarda en manifest.json → "audio_sync". Informativo: no bloquea el QA (una norma nueva la decide Luis).
2. `snap(cuts, onsets)`: mueve cada corte al golpe más cercano dentro de ±tol sin romper el ritmo (planos de 0,6–2,2 s).
   Para quien planifique cortes (shots.py, humor) cuando quiera que caigan justo en la voz.
3. CLI para estudiar un Short viral de referencia (vídeo o audio):
       python -m cutaway.engine.beats analyze referencia.mp4
   → tempo de la música, golpes por segundo, cada cuánto hay un golpe fuerte y en qué segundos.

librosa es opcional en la nube: si no está instalada, `sync` devuelve None y el render sigue igual.
"""
from __future__ import annotations

import json
import subprocess
import sys
import tempfile
from pathlib import Path

SR = 22050
HOP = 256            # ~11,6 ms por paso: precisión de sobra para cortes a 30 fps (33 ms)
ON_BEAT_S = 0.08     # un corte «cae en el golpe» si está a ≤80 ms de un inicio de sonido (2–3 fotogramas)


def _load(path: str | Path):
    import librosa

    p = Path(path)
    if p.suffix.lower() in {".mp4", ".mov", ".webm", ".mkv", ".m4a"}:   # vídeo → wav con ffmpeg (librosa no abre mp4 fiable)
        tmp = Path(tempfile.mkdtemp()) / "a.wav"
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(p), "-vn", "-ac", "1", "-ar", str(SR), str(tmp)], check=True)
        p = tmp
    y, sr = librosa.load(str(p), sr=SR, mono=True)
    return y, sr


def onsets(path: str | Path) -> list[float]:
    """Segundos de cada golpe (inicio de sonido fuerte) del audio."""
    import librosa

    y, sr = _load(path)
    env = librosa.onset.onset_strength(y=y, sr=sr, hop_length=HOP)
    fr = librosa.onset.onset_detect(onset_envelope=env, sr=sr, hop_length=HOP, backtrack=True, units="frames")
    return [round(float(t), 3) for t in librosa.frames_to_time(fr, sr=sr, hop_length=HOP)]


def snap(cuts: list[float], marks: list[float], tol: float = 0.12, min_gap: float = 0.6, max_gap: float = 2.2) -> list[float]:
    """Cada corte va al golpe más cercano si está a ≤tol y el plano sigue entre min_gap y max_gap; si no, se queda."""
    out: list[float] = []
    ms = sorted(marks)
    for i, c in enumerate(cuts):
        best = min(ms, key=lambda m: abs(m - c)) if ms else c
        cand = best if abs(best - c) <= tol else c
        prev = out[-1] if out else 0.0
        nxt = cuts[i + 1] if i + 1 < len(cuts) else None
        ok = cand - prev >= min_gap if out else True
        if nxt is not None:
            ok = ok and min_gap <= nxt - cand <= max_gap + tol
        if out:
            ok = ok and cand - prev <= max_gap
        out.append(round(cand if ok else c, 3))
    return out


def on_beat(cuts: list[float], marks: list[float], tol: float = ON_BEAT_S) -> dict:
    if not cuts:
        return {"cuts": 0, "on_beat_pct": None, "median_offset_ms": None}
    ms = sorted(marks)
    offs = sorted(min((abs(m - c) for m in ms), default=9.9) for c in cuts)
    hit = sum(1 for o in offs if o <= tol)
    return {"cuts": len(cuts), "on_beat_pct": round(100 * hit / len(cuts), 1), "median_offset_ms": round(1000 * offs[len(offs) // 2])}


def sync(cuts: list[float], voice_wav: str | Path) -> dict | None:
    """Para manifest.json: % de cortes que caen en un golpe de la voz. None si no hay librosa."""
    try:
        import librosa  # noqa: F401
    except ImportError:
        return None
    return on_beat(cuts, onsets(voice_wav))


def analyze(path: str | Path) -> dict:
    import librosa
    import numpy as np

    y, sr = _load(path)
    dur = len(y) / sr
    env = librosa.onset.onset_strength(y=y, sr=sr, hop_length=HOP)
    tempo, beats = librosa.beat.beat_track(onset_envelope=env, sr=sr, hop_length=HOP)
    bt = librosa.frames_to_time(beats, sr=sr, hop_length=HOP)
    on = onsets(path)
    # golpes fuertes: los inicios con más energía (cuartil superior); dan el «cada cuánto pasa algo» del Short
    fr = librosa.time_to_frames(on, sr=sr, hop_length=HOP)
    strength = env[np.clip(fr, 0, len(env) - 1)] if len(on) else np.array([])
    strong = [t for t, s in zip(on, strength) if len(strength) and s >= np.quantile(strength, 0.75)]
    gaps = np.diff(strong) if len(strong) > 1 else np.array([])
    return {
        "duration_s": round(dur, 2),
        "tempo_bpm": round(float(np.atleast_1d(tempo)[0]), 1),
        "beat_interval_s": round(float(np.median(np.diff(bt))), 3) if len(bt) > 1 else None,
        "onsets_per_s": round(len(on) / dur, 2) if dur else 0,
        "strong_hits": len(strong),
        "strong_hit_every_s": round(float(np.median(gaps)), 2) if len(gaps) else None,
        "strong_hits_s": [round(t, 2) for t in strong[:60]],
    }


def main(argv: list[str] | None = None) -> int:
    a = sys.argv[1:] if argv is None else argv
    if len(a) != 2 or a[0] != "analyze":
        print("uso: python -m cutaway.engine.beats analyze <vídeo o audio>")
        return 2
    print(json.dumps(analyze(a[1]), ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
