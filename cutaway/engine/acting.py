"""Voz que actúa (26-11-2026): pausas antes de las revelaciones y ritmo por escena, aplicados sobre la voz ya alineada.

En el episodio:
- escena `pause_before` (0–0,8 s): silencio antes de la primera palabra de la escena (la revelación respira).
- escena `pace`: "fast" (×1,12: tensión, cuenta atrás) o "slow" (×0,9: desenlace, cifra final).
- escena `reveal: true`: atajo = pause_before 0,45 + pace slow.
- beat de infografía `pause` (0–0,8 s): silencio justo antes de la palabra `on` de ese beat.
Los tiempos de cada palabra se recalculan, así subtítulos, titulares y efectos siguen sincronizados.
"""
from __future__ import annotations

import subprocess
import tempfile
import wave
from pathlib import Path

import numpy as np

from .validate import beat_word_indices, words

PACE = {"fast": 1.12, "slow": 0.9}
MAX_PAUSE = 0.8


def plan(ep: dict) -> list[tuple[int, float, float]]:
    """(índice de palabra global donde empieza el tramo, pausa antes, tempo del tramo)."""
    out: list[tuple[int, float, float]] = []
    idx = 0
    for s in ep["scenes"]:
        n = len(words(s["narration"]))
        reveal = bool(s.get("reveal"))
        pause = min(MAX_PAUSE, float(s.get("pause_before", 0.45 if reveal else 0.0)))
        tempo = PACE.get(s.get("pace") or ("slow" if reveal else ""), 1.0)
        out.append((idx, pause, tempo))
        v = s.get("visual") or {}
        if v.get("kind") in ("info", "inv"):
            for b, j in zip(v.get("beats") or [], beat_word_indices(s["narration"], v.get("beats") or [])):
                if b.get("pause") and j:
                    out.append((idx + j, min(MAX_PAUSE, float(b["pause"])), tempo))
        idx += n
    out.sort()
    return out


def needed(ep: dict) -> bool:
    return any(p > 0 or abs(t - 1) > 1e-3 for _, p, t in plan(ep))


def _read(path: Path) -> tuple[np.ndarray, int, int]:
    with wave.open(str(path)) as w:
        sr, ch, sw = w.getframerate(), w.getnchannels(), w.getsampwidth()
        data = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16 if sw == 2 else np.int32).reshape(-1, ch)
    return data, sr, ch


def _write(path: Path, data: np.ndarray, sr: int) -> None:
    with wave.open(str(path), "wb") as w:
        w.setnchannels(data.shape[1]); w.setsampwidth(2); w.setframerate(sr)
        w.writeframes(data.astype(np.int16).tobytes())


def _tempo(seg: np.ndarray, sr: int, tempo: float) -> np.ndarray:
    if abs(tempo - 1) < 1e-3 or len(seg) < sr // 10:
        return seg
    with tempfile.TemporaryDirectory() as td:
        a, b = Path(td) / "a.wav", Path(td) / "b.wav"
        _write(a, seg, sr)
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(a), "-af", f"atempo={tempo:.3f}", str(b)], check=True)
        out, _, _ = _read(b)
    return out


def perform(ep: dict, voice_wav: Path, timed: list, dest: Path) -> tuple[Path, list]:
    """Devuelve (wav nuevo, tiempos nuevos). Si el episodio no pide nada, devuelve lo mismo."""
    pl = [p for p in plan(ep) if p[0] < len(timed)]
    if not pl or not needed(ep):
        return voice_wav, timed
    data, sr, ch = _read(voice_wav)
    total = len(data) / sr
    # tramos [inicio, fin) en segundos del audio original; el corte cae 40 ms antes de la palabra (entre palabras)
    cuts = [0.0] + [max(0.0, timed[i][0] - 0.04) for i, _, _ in pl[1:]] + [total]
    if pl[0][0] > 0:
        pl = [(0, 0.0, 1.0)] + pl
        cuts = [0.0] + [max(0.0, timed[i][0] - 0.04) for i, _, _ in pl[1:]] + [total]
    pieces, maps, t_out = [], [], 0.0
    for k, (_, pause, tempo) in enumerate(pl):
        a, b = cuts[k], max(cuts[k], cuts[k + 1])
        if pause > 0 and k > 0:
            pieces.append(np.zeros((int(pause * sr), ch), dtype=data.dtype)); t_out += pause
        seg = _tempo(data[int(a * sr):int(b * sr)], sr, tempo)
        maps.append((a, b, t_out, tempo))
        pieces.append(seg); t_out += len(seg) / sr
    _write(dest, np.concatenate(pieces), sr)

    def remap(t: float) -> float:
        for a, b, o, tp in maps:
            if a <= t < b or (b == total and t >= a):
                return o + (t - a) / tp
        return maps[-1][2] + (t - maps[-1][0]) / maps[-1][3]

    return dest, [(remap(s), remap(e), w) for s, e, w in timed]
