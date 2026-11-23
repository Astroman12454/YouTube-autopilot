"""Instrumentos grabados de dominio público para la música (VCSL, CC0).

`assets/audio/vcsl/` contiene una selección pequeña (piano de cola, vibráfono con arco, timbales, bombo
orquestal, platos suspendidos, campanas tubulares) del Versilian Community Sample Library, CC0 1.0: sin
atribución obligatoria ni licencias. Ver `assets/audio/vcsl/manifest.json` (commit de origen y procesado).

music.py sigue componiendo igual; aquí solo se cambia el *timbre*: cada nota se toca con la muestra grabada más
cercana, transportada por remuestreo (±6 semitonos como mucho). Si las muestras no están, ffmpeg falla o
`ORYNAX_SAMPLES=off`, `available()` es False y music.py usa sus osciladores de siempre.
"""
from __future__ import annotations

import json
import os
import shutil
import subprocess
from functools import lru_cache
from pathlib import Path

import numpy as np

SR = 48000
DIR = Path(__file__).resolve().parent.parent / "assets" / "audio" / "vcsl"
SFX_DIR = DIR.parent / "sfx"   # efectos CC0 (Kenney, OpenGameArt, AtomCut); ver su manifest.json


@lru_cache(maxsize=1)
def _manifest() -> dict:
    return json.loads((DIR / "manifest.json").read_text(encoding="utf-8"))


def available() -> bool:
    if os.environ.get("ORYNAX_SAMPLES", "").strip().lower() in ("off", "0", "false", "no"):
        return False
    try:
        return bool(shutil.which("ffmpeg")) and bool(_manifest()["files"])
    except Exception:  # noqa: BLE001
        return False


@lru_cache(maxsize=1)
def _sfx_manifest() -> dict:
    return json.loads((SFX_DIR / "manifest.json").read_text(encoding="utf-8"))


@lru_cache(maxsize=64)
def _load(name: str, base: str = "") -> np.ndarray:
    path = Path(base) / name if base else DIR / name
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(path), "-ac", "1", "-ar", str(SR),
                          "-f", "f32le", "-"], capture_output=True, check=True, timeout=60).stdout
    return np.frombuffer(raw, np.float32).astype(np.float64)


def _fit(x: np.ndarray, n: int, fade_s: float = 0.08) -> np.ndarray:
    out = np.zeros(n)
    m = min(n, len(x))
    out[:m] = x[:m]
    f = min(m, int(fade_s * SR))
    if f > 1 and m == n:  # recortada: cola sin chasquido
        out[n - f:] *= np.linspace(1, 0, f)
    return out


def _resample(x: np.ndarray, ratio: float) -> np.ndarray:
    """Transporta `ratio` veces (2 = una octava arriba) leyendo la muestra más deprisa."""
    if abs(ratio - 1) < 1e-4:
        return x
    idx = np.arange(0, len(x) - 1, ratio)
    return np.interp(idx, np.arange(len(x)), x)


def note(kind: str, freq: float, n: int) -> np.ndarray:
    """Nota de `freq` Hz con el instrumento afinado `kind` ("piano", "vibes_bowed"), longitud n muestras."""
    cands = [e for e in _manifest()["files"] if e["kind"] == kind and e.get("root_hz")]
    if not cands or freq <= 0:
        raise KeyError(kind)
    best = min(cands, key=lambda e: abs(np.log2(freq / e["root_hz"])))
    return _fit(_resample(_load(best["file"]), freq / best["root_hz"]), n)


def hit(kind: str, n: int, variant: int = 0, ratio: float = 1.0) -> np.ndarray:
    """Golpe sin afinar (timpani, bassdrum_hit, cymbal_swell_short…); `ratio` cambia el tono ligeramente."""
    cands = [e for e in _manifest()["files"] if e["kind"] == kind]
    if not cands:
        raise KeyError(kind)
    e = cands[variant % len(cands)]
    return _fit(_resample(_load(e["file"]), float(np.clip(ratio, 0.6, 1.6))), n)


def sfx(kind: str, variant: int = 0) -> np.ndarray:
    """Efecto grabado CC0 completo (footstep, paper, stamp, low_hit, whoosh). KeyError si no existe."""
    cands = [e for e in _sfx_manifest()["files"] if e["kind"] == kind]
    if not cands:
        raise KeyError(kind)
    return _load(cands[variant % len(cands)]["file"], str(SFX_DIR)).copy()
