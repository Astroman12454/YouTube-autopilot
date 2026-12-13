"""Pitidos de censura (Luis, 10-12-2026: humor «malhablado» con Earl).

En la narración, una palabra marcada con «^» (p. ej. «^damn») la dice la voz y después se tapa con un pitido de 1 kHz;
el subtítulo la cambia por «#$%!». Así el chiste suena a taco sin que el Short lleve palabrotas audibles (YouTube limita
la monetización de los tacos en los primeros segundos y en Shorts).
"""
from __future__ import annotations

import wave
from pathlib import Path

import numpy as np

MARK = "^"
CENSOR = "#$%!"


def flagged(ep: dict) -> list[int]:
    """Índices (en el troceo por espacios de toda la narración) de las palabras a pitar."""
    ws = " ".join(s["narration"].strip() for s in ep["scenes"]).split()
    return [i for i, w in enumerate(ws) if w.startswith(MARK)]


def clean(text: str) -> str:
    """Texto que lee la voz y que usa la alineación: sin las marcas."""
    return " ".join(w[len(MARK):] if w.startswith(MARK) else w for w in text.split())


def _tail(word: str) -> str:
    """Puntuación final de la palabra original (para que el subtítulo siga cortando frases igual)."""
    i = len(word)
    while i > 0 and not word[i - 1].isalnum():
        i -= 1
    return word[i:]


def apply(ep: dict, voice_wav: Path, timed: list, dest: Path) -> tuple[Path, list]:
    """Tapa cada palabra marcada con un pitido en la voz y cambia su subtítulo. Devuelve (wav nuevo, tiempos nuevos)."""
    idx = flagged(ep)
    if not idx:
        return voice_wav, timed
    with wave.open(str(voice_wav), "rb") as w:
        sr, ch, sw, n = w.getframerate(), w.getnchannels(), w.getsampwidth(), w.getnframes()
        data = np.frombuffer(w.readframes(n), dtype=np.int16).reshape(-1, ch).astype(np.float32)
    out_t = [list(x) for x in timed]
    for i in idx:
        if i >= len(out_t):
            continue
        t0, t1, word = out_t[i][0], out_t[i][1], out_t[i][2]
        a, b = max(0, int((t0 - 0.02) * sr)), min(len(data), int((t1 + 0.03) * sr))
        if b <= a:
            continue
        k = np.arange(b - a) / sr
        env = np.minimum(1.0, np.minimum(k, (b - a) / sr - k) / 0.008)   # rampas de 8 ms: sin chasquidos
        beep = 0.32 * 32767 * np.sin(2 * np.pi * 1000 * k) * env
        data[a:b] = beep[:, None]
        out_t[i][2] = CENSOR + _tail(word)
    with wave.open(str(dest), "wb") as w:
        w.setnchannels(ch); w.setsampwidth(sw); w.setframerate(sr)
        w.writeframes(np.clip(data, -32768, 32767).astype(np.int16).tobytes())
    return dest, [tuple(x) for x in out_t]
