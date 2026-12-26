"""MÚSICA DE DIBUJOS para el humor (`"music": "comedy"`, 25-12-2026). Hasta hoy los vídeos de humor llevaban las músicas de suspense de los casos reales.

Las piezas están en `cutaway/music_lib/` (originales; ver NOTICE.md). Cada una tiene secciones de ocho compases que se van llenando: se montan por
compases a la medida del vídeo — principio casi vacío, desarrollo y la sección más llena para el final de la historia — y se cortan sin fundido
(el final en bucle lo funde `run.loop_music`). `"tune": "patitas"` en el episodio elige pieza; sin ella, la decide el id del episodio."""
from __future__ import annotations

import functools
import json
import math
import subprocess
import wave
import zlib
from pathlib import Path

import numpy as np

SR = 48000
DIR = Path(__file__).resolve().parent.parent / "music_lib"


@functools.lru_cache(maxsize=1)
def tunes() -> dict:
    try:
        return json.loads((DIR / "tunes.json").read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return {}


# Piezas con un tema claro: solo si el guion las pide o las pide una escena (score.py). «humo» es la de ir fumado.
THEMED = {"humo", "nana", "disco", "bolero", "duelo", "susto", "navidad", "heroe", "playa", "espacio", "barbacoa", "entierro"}


def pick(ep_id: str) -> str:
    names = sorted(n for n in tunes() if n not in THEMED)
    return names[zlib.crc32(ep_id.encode()) % len(names)] if names else ""


def plan(sections: list, bars: int) -> list[tuple[int, int]]:
    """Trozos [(compás, cuántos)] que suman `bars` o más: entrada, desarrollo y final. Los vídeos cortos también llegan a la sección llena."""
    first, last, mid = sections[0], sections[-1], sections[1:-1]
    L = first[1]; half = max(2, L // 2)
    if bars <= half * 2 + 4:
        out = [(first[0], half), (mid[0][0], half), (last[0], last[1])]
    elif bars <= half + 2 * L:
        out = [(first[0], half), (mid[0][0], mid[0][1]), (last[0], last[1])]
    elif bars <= 3 * L:
        out = [tuple(first), tuple(mid[0]), tuple(last)]
    else:
        out = [tuple(q) for q in sections]
    while sum(n for _, n in out) < bars:   # vídeos largos: vuelta por el desarrollo y otra vez el final
        out += [tuple(mid[-1]), tuple(last)]
    return out


@functools.lru_cache(maxsize=4)
def _load(name: str) -> np.ndarray | None:
    f = DIR / f"{name}.ogg"
    try:
        raw = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", str(f), "-f", "f32le", "-ac", "2", "-ar", str(SR), "-"], check=True, capture_output=True, timeout=60).stdout
    except (OSError, subprocess.SubprocessError):
        return None
    x = np.frombuffer(raw, dtype=np.float32).reshape(-1, 2).astype(np.float64)
    return x if len(x) > SR else None


def build(duration: float, tune: str) -> np.ndarray | None:
    t = tunes().get(tune); x = _load(tune) if t else None
    if x is None:
        return None
    bar = t["beats"] * 60 / t["bpm"]; n = int(duration * SR); out = np.zeros((n, 2)); pos = 0.0; lead, tail = 0.014, 0.4
    for a, k in plan(t["sections"], math.ceil(duration / bar) + 1):
        i, j = max(0, int((a * bar - lead) * SR)), min(len(x), int(((a + k) * bar + tail) * SR)); y = x[i:j].copy(); f = int(0.008 * SR); g = int((tail + lead) * SR)
        y[:f] *= np.linspace(0, 1, f)[:, None]; y[-g:] *= np.linspace(1, 0, g)[:, None] ** 1.5   # la cola del compás anterior se apaga debajo del siguiente
        p = max(0, int((pos - (lead if pos else 0)) * SR)); m = min(len(y), n - p)
        if m > 0:
            out[p:p + m] += y[:m]
        pos += k * bar
        if pos >= duration:
            break
    f = int(0.03 * SR); out[-f:] *= np.linspace(1, 0, f)[:, None]
    return out


def pocket(x: np.ndarray, db: float = -4.5, hz: float = 2000.0, octaves: float = 0.9) -> np.ndarray:
    """Hueco para la voz: la melodía baja `db` alrededor de 2 kHz, donde se entienden las consonantes (el oído del motor avisó de silbidos y flautas
    que competían con el narrador). Graves y brillo, igual."""
    n = len(x); f = np.fft.rfftfreq(n, 1 / SR); g = 1 - (1 - 10 ** (db / 20)) * np.exp(-((np.log2(np.maximum(f, 1.0) / hz) / octaves) ** 2))
    return np.fft.irfft(np.fft.rfft(x, axis=0) * g[:, None], n, axis=0)


def write(duration: float, dest: Path, tune: str = "", ep_id: str = "") -> Path | None:
    """WAV estéreo de la medida justa, o None si falta la pieza o ffmpeg (entonces suena la música de siempre)."""
    x = build(duration, tune or pick(ep_id))
    if x is None:
        return None
    x = pocket(x); x *= min(1.0, 0.95 / max(1e-9, float(np.max(np.abs(x))))); dest.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(dest), "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(x, -1, 1) * 32767).astype("<i2").tobytes())
    return dest
