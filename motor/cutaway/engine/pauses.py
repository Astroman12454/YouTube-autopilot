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
    db = 20 * np.log10(rms / (rms.max() + 1e-12))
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


# Final de frase (Luis, 20-12-2026 19:36: «los vídeos van demasiado rápido»): medido en la voz del Earl de las 19:00, los huecos de
# punto son de 0,5–0,7 s y los de coma de 0,2–0,4 s, pero todos se quedaban en ~0,2 s: un punto sonaba igual que una coma y el chiste
# no tenía tiempo de caer. Los huecos de frase (≥ SENTENCE) se quedan en una respiración de 0,36–0,46 s; las comas, como antes.
SENTENCE = 0.45
SENTENCE_KEEP = 0.36
SENTENCE_MAX = 0.46


def target(g: float) -> float:
    if g >= SENTENCE:
        return min(SENTENCE_MAX, SENTENCE_KEEP + (g - SENTENCE) * 0.4)
    return g if g <= KEEP else min(MAX, KEEP + (g - KEEP) * RATIO)


def compress(src: Path, dest: Path) -> dict:
    y, sr = read(src)
    xf = int(XFADE * sr)
    pieces, last, removed, longest = [], 0, 0, 0.0
    for a, b in gaps(y, sr):
        g = (b - a) / sr; keep = target(g)
        cut = round((g - keep) * sr)
        if cut <= 2 * xf:
            longest = max(longest, g); continue
        # La unión también ocupa tiempo. Reservar sus muestras dentro del hueco final
        # evita sumar 15 ms tras cada pausa y conserva los dos bordes de la voz.
        sides = b - a - cut - xf
        left_end, right_start = a + sides // 2, b - (sides - sides // 2)
        head, tail = y[last:left_end + xf], y[right_start - xf:right_start]
        t = np.linspace(0, np.pi / 2, xf, dtype=np.float32)
        seam = head[-xf:] * np.cos(t) + tail * np.sin(t)   # potencia constante
        pieces += [head[:-xf], seam]
        last = right_start; longest = max(longest, keep)
    pieces.append(y[last:])
    out = np.concatenate(pieces) if pieces else y
    write(dest, out, sr)
    removed = len(y) - len(out)
    return {"before_s": round(len(y) / sr, 2), "after_s": round(len(out) / sr, 2), "removed_s": round(removed / sr, 2), "longest_gap_s": round(longest, 2)}


def shifts(src: Path) -> list[tuple[float, float]]:
    """Lo que `compress` quita de cada hueco: (segundo donde acaba el hueco, segundos quitados). Para saber dónde cae cada palabra después de acortar (27-12-2026)."""
    y, sr = read(src); out = []
    for a, b in gaps(y, sr):
        g = (b - a) / sr; cut = round((g - target(g)) * sr)
        if cut > 2 * int(XFADE * sr):
            out.append((b / sr, cut / sr))
    return out


def longest_gap(path: Path) -> float:
    y, sr = read(path)
    return max([(b - a) / sr for a, b in gaps(y, sr)] or [0.0])


BREATH_GAP = 0.28    # solo los huecos de punto (las comas se quedan cortas)
BREATH_ADD = 0.45    # lo más que se alarga cada uno


def breathe(src: Path, dest: Path, target_s: float) -> dict:
    """Al revés que `compress` (24-12-2026): si la voz va muy seguida, alarga los huecos de final de frase hasta acercarse a `target_s`.
    El silencio se mete en el centro del hueco, donde ya no hay voz: no se corta ni se estira ninguna palabra."""
    y, sr = read(src)
    spots = [(a, b) for a, b in gaps(y, sr) if (b - a) / sr >= BREATH_GAP]
    need = target_s - len(y) / sr
    if not spots or need <= 0:
        write(dest, y, sr); return {"added_s": 0.0, "gaps": len(spots)}
    add = min(BREATH_ADD, need / len(spots)); pad = np.zeros(int(add * sr), dtype=np.float32)
    n = int(XFADE * sr); out, last = [], 0
    for a, b in spots:
        m = (a + b) // 2; seg = y[last:m].copy(); k = min(n, len(seg))
        seg[len(seg) - k:] *= np.linspace(1, 0, k, dtype=np.float32)
        out += [seg, pad]; last = m
        k = min(n, len(y) - m); y = y.copy(); y[m:m + k] *= np.linspace(0, 1, k, dtype=np.float32)
    out.append(y[last:]); write(dest, np.concatenate(out), sr)
    return {"added_s": round(add * len(spots), 2), "gaps": len(spots), "each_s": round(add, 2)}
