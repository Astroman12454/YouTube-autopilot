"""Silencio antes de la revelación y golpe en ella (idea de cth9191/animate, MIT: «silence before the payoff, loudest on it»).

En cada escena con `reveal: true` la música baja casi a cero durante ~0,6 s antes de que empiece la escena
(coincide con la pausa de la voz) y vuelve de golpe en el primer fotograma, donde la pista de efectos lleva un
impacto grave. `"payoff_silence": false` en el episodio lo desactiva.
"""
from __future__ import annotations

import wave
from pathlib import Path

import numpy as np

DUCK_S = 0.6      # duración del hueco antes de la revelación
FLOOR = 0.06      # nivel de la música en el hueco (≈ −24 dB)
RAMP_S = 0.25     # bajada suave al entrar en el hueco


def reveal_times(ep: dict, tl: dict, fps: int) -> list[float]:
    """Segundo en que empieza cada escena marcada como revelación (nunca la primera)."""
    rev = {s["id"] for s in ep.get("scenes", []) if s.get("reveal")}
    return [s["start"] / fps for i, s in enumerate(tl["scenes"]) if i > 0 and s["id"] in rev]


def _read(path: Path) -> tuple[np.ndarray, int, int]:
    with wave.open(str(path), "rb") as w:
        sr, ch = w.getframerate(), w.getnchannels()
        x = np.frombuffer(w.readframes(w.getnframes()), "<i2").astype(np.float32) / 32767
    return x.reshape(-1, ch), sr, ch


def _write(path: Path, x: np.ndarray, sr: int) -> None:
    with wave.open(str(path), "wb") as w:
        w.setnchannels(x.shape[1])
        w.setsampwidth(2)
        w.setframerate(sr)
        w.writeframes((np.clip(x, -1, 1) * 32767).astype("<i2").tobytes())


def duck_music(music_wav: Path, times: list[float]) -> None:
    if not times:
        return
    x, sr, _ = _read(music_wav)
    g = np.ones(len(x), np.float32)
    for t in times:
        a, b = int((t - DUCK_S) * sr), int(t * sr)
        if b <= 0 or a >= len(x):
            continue
        a = max(0, a)
        r = min(int(RAMP_S * sr), max(1, b - a))
        g[a:a + r] = np.minimum(g[a:a + r], np.linspace(1, FLOOR, r))
        g[a + r:b] = np.minimum(g[a + r:b], FLOOR)
        # vuelta en 40 ms: la revelación entra con toda la música
        back = min(int(0.04 * sr), len(x) - b)
        if back > 0:
            g[b:b + back] = np.minimum(g[b:b + back], np.linspace(FLOOR, 1, back))
    _write(music_wav, x * g[:, None], sr)


def hit_sfx(sfx_wav: Path, times: list[float], gain: float = 0.9) -> None:
    if not times:
        return
    from . import sfx

    x, sr, _ = _read(sfx_wav)
    for i, t in enumerate(times):
        h = sfx.hit(7100 + i).astype(np.float32)
        a = int(t * sr)
        if a >= len(x):
            continue
        n = min(len(h), len(x) - a)
        x[a:a + n] += (h[:n] * gain)[:, None]
    # La suma puede desbordar incluso antes del máster. Conservar la forma de onda
    # y el equilibrio estéreo con una sola ganancia (1 dB de margen al pasar a PCM).
    peak = float(np.max(np.abs(x), initial=0))
    ceiling = 10 ** (-1 / 20)
    if peak > ceiling:
        x *= ceiling / peak
    _write(sfx_wav, x, sr)


def apply(ep: dict, tl: dict, fps: int, music_wav: Path, sfx_wav: Path | None) -> list[float]:
    if ep.get("payoff_silence") is False:
        return []
    times = reveal_times(ep, tl, fps)
    duck_music(music_wav, times)
    if sfx_wav is not None:
        hit_sfx(sfx_wav, times)
    return times
