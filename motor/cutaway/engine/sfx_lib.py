"""Efectos grabados de Lumina SFX (19-12-2026, permiso de Luis).

Los archivos viven en `cutaway/sfx_lib/` (FLAC mono, 48 kHz, 3 tomas por sonido: `<nombre>_01.flac`…).
Se decodifican con ffmpeg y se guardan en memoria. Si falta el archivo o ffmpeg, `take()` devuelve None
y `sfx.py` usa su síntesis de siempre: el vídeo nunca se queda sin sonido.
Licencia: ver `cutaway/sfx_lib/NOTICE.md` (uso en vídeos sin atribución; prohibido redistribuirlos como pack).
"""
from __future__ import annotations

import functools
import shutil
import subprocess
from pathlib import Path

import numpy as np

SR = 48000
DIR = Path(__file__).resolve().parent.parent / "sfx_lib"
NAMES = ("rain", "thunder", "thunder_far", "wind", "wind_strong", "crickets", "step_tile", "step_wood", "step_grass",
         "step_gravel", "skid", "fall", "fall_soft", "box", "glass", "ball",
         # 25-12-2026: lo que pasa en el sitio (piece_sounds.py)
         "door_slam", "cell_slam", "creak", "horn", "zipper", "rip", "paper_bag", "bark", "shutter", "flop", "lid", "clunk", "hammer", "collapse", "rubble", "car_crash", "planks", "quake", "splash", "coins",
         "arc", "meow", "slide", "smash", "earthmover", "rotor", "blaze", "siren", "shore", "jet", "purr", "drag", "robin", "screw", "screws",
         "cheer", "laughs", "sobs", "screams", "gasp", "snore", "slurp", "vacuum", "bells", "tick", "birds", "gulls", "belt", "rattle", "parts", "shards", "printer", "hose", "flare", "shaker",
         "intercom", "feedback", "rubber", "buzzer", "till")
LOOPS = {"rain", "wind", "wind_strong", "crickets", "earthmover", "rotor", "blaze", "siren", "shore", "jet", "purr", "drag", "cheer", "laughs", "sobs", "screams", "gasp", "snore",
         "vacuum", "tick", "birds", "gulls", "belt", "rattle", "printer", "hose", "buzzer"}


@functools.lru_cache(maxsize=140)
def _load(path: str) -> np.ndarray | None:
    if not shutil.which("ffmpeg"):
        return None
    try:
        raw = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", path, "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"],
                             check=True, capture_output=True, timeout=30).stdout
    except (subprocess.SubprocessError, OSError):
        return None
    x = np.frombuffer(raw, dtype=np.float32).astype(np.float64)
    return x if len(x) else None


def takes(name: str) -> list[Path]:
    return sorted(DIR.glob(f"{name}_[0-9][0-9].flac"))


def take(name: str, seed: int) -> np.ndarray | None:
    """Una de las tomas grabadas de `name`, elegida por `seed` (determinista)."""
    fs = takes(name)
    if not fs:
        return None
    return _load(str(fs[seed % len(fs)]))


def _rms(x: np.ndarray) -> float:
    return float(np.sqrt(np.mean(x ** 2))) if len(x) else 0.0


def bed(name: str, n: int, seed: int, like: np.ndarray) -> np.ndarray:
    """Fondo grabado de `n` muestras (bucle con fundido cruzado), al mismo nivel RMS que `like` (la síntesis)
    para no descuadrar la mezcla. Si no hay grabación, devuelve `like`."""
    x = take(name, seed)
    if x is None or len(x) < SR // 2:
        return like
    fade = min(int(0.25 * SR), len(x) // 4)
    out = np.zeros(n)
    pos, k = 0, 0
    off = (seed * 7919) % max(1, len(x) - fade)          # cada escena empieza en otro punto de la grabación
    seg = np.concatenate([x[off:], x[:off]])
    ramp = np.linspace(0, 1, fade)
    while pos < n:
        piece = seg.copy()
        if k:
            piece[:fade] *= ramp
        piece[-fade:] *= ramp[::-1]
        m = min(len(piece), n - pos)
        out[pos:pos + m] += piece[:m]
        pos += len(piece) - fade
        k += 1
    r = _rms(out)
    return out * (_rms(like) / r) if r > 0 else like


def hit(name: str, seed: int, peak: float = 0.9) -> np.ndarray | None:
    """Golpe grabado normalizado a `peak` de pico (o None)."""
    x = take(name, seed)
    if x is None:
        return None
    p = float(np.max(np.abs(x))) or 1.0
    return x * (peak / p)
