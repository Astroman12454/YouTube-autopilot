"""Pausas naturales en la voz del humor (Luis, 12-12-2026: «lo que más me preocupa son los silencios después de los puntos… después de
las comas… tiene que quedar lo más natural y una voz de humor lo más realista posible»).

La voz de Gemini se para demasiado en cada punto y en cada coma. En vez de recortar los silencios en seco (silenceremove), cada hueco
se ACORTA conservando su principio y su final (la cola de la palabra y la toma de aire de la siguiente) y se une con un fundido de
potencia constante de 15 ms: suena a la misma persona hablando más seguido, no a trozos pegados.
Hueco que queda = mín(MAX, KEEP + (hueco − KEEP) × RATIO): las comas quedan casi en nada, los puntos en una respiración corta.
Referencia (Short de @elrizoloco): 96 % del tiempo hablando, una sola pausa de 0,28 s en 22,6 s.
"""
from __future__ import annotations

import wave
from pathlib import Path

import numpy as np

KEEP = 0.06      # lo que queda de cualquier hueco (s)
RATIO = 0.25     # de lo que sobra, cuánto se conserva
MAX = 0.22       # ningún hueco más largo que esto
XFADE = 0.015    # fundido de potencia constante en cada unión
FRAME = 0.01     # resolución del detector (s)
FLOOR_DB = -40.0 # silencio = por debajo de pico − 40 dB


def read(path: Path) -> tuple[np.ndarray, int]:
    with wave.open(str(path)) as w:
        sr, ch, n = w.getframerate(), w.getnchannels(), w.getnframes()
        if w.getsampwidth() != 2:
            raise ValueError("La voz de humor debe ser PCM de 16 bits")
        y = np.frombuffer(w.readframes(n), dtype=np.int16).astype(np.float32) / 32768.0
    return (y.reshape(-1, ch).mean(axis=1) if ch > 1 else y), sr


def write(path: Path, y: np.ndarray, sr: int) -> None:
    with wave.open(str(path), "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr)
        w.writeframes((np.clip(y, -1, 1) * 32767).astype(np.int16).tobytes())


def gaps(y: np.ndarray, sr: int) -> list[tuple[int, int]]:
    """Huecos (inicio, fin) en muestras, sin contar el principio ni el final del audio."""
    f = max(1, int(FRAME * sr)); n = len(y) // f
    if n < 3:
        return []
    rms = np.sqrt((y[: n * f].reshape(n, f) ** 2).mean(axis=1) + 1e-12)
    db = 20 * np.log10(rms / (np.max(np.abs(y)) + 1e-12))
    quiet = db < FLOOR_DB
    out, i = [], 0
    while i < n:
        if quiet[i]:
            j = i
            while j < n and quiet[j]:
                j += 1
            if i > 0 and j < n:
                out.append((i * f, j * f))
            i = j
        else:
            i += 1
    return out


def target(g: float) -> float:
    return g if g <= KEEP else min(MAX, KEEP + (g - KEEP) * RATIO)


def compress(src: Path, dest: Path) -> dict:
    y, sr = read(src)
    xf = round(XFADE * sr)
    pieces, last = [], 0
    for a, b in gaps(y, sr):
        keep = int(target((b - a) / sr) * sr)
        removed = b - a - keep
        if removed <= 0 or keep < xf:
            continue
        left_end = a + (keep + xf) // 2
        right_start = left_end + removed - xf
        phase = np.linspace(0, np.pi / 2, xf, dtype=np.float32)
        seam = y[left_end - xf:left_end] * np.cos(phase) + y[right_start:right_start + xf] * np.sin(phase)
        pieces.extend((y[last:left_end - xf], seam))
        last = right_start + xf
    pieces.append(y[last:])
    out = np.concatenate(pieces)
    write(dest, out, sr)
    return {"before_s": len(y) / sr, "after_s": len(out) / sr,
            "removed_s": (len(y) - len(out)) / sr, "longest_gap_s": longest_gap(dest)}


def longest_gap(path: Path) -> float:
    y, sr = read(path)
    return max([(b - a) / sr for a, b in gaps(y, sr)] or [0.0])


def check_voice(path: Path, punch: float | None = None) -> None:
    audio, rate = read(path)
    if not len(audio) or np.max(np.abs(audio)) < 0.01:
        raise ValueError("Falta la voz de humor")
    for start, end in gaps(audio, rate):
        seconds = (end - start) / rate
        if seconds <= MAX + 1e-6:
            continue
        if punch is not None and start / rate <= punch <= end / rate and abs(seconds - 0.30) <= FRAME + 1e-6:
            punch = None
            continue
        raise ValueError(f"Hueco de voz {seconds:.3f} s en {start / rate:.3f} s")
    if punch is not None:
        raise ValueError("No se detectó la pausa de remate de 0,30 s en la marca declarada")
