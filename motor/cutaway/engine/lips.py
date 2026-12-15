"""Energía de la voz limpia por fotograma. Nunca animar la boca con el bombo o los efectos."""
from pathlib import Path

import numpy as np

from .pauses import read


def envelope(path: Path, fps: int, frames: int, lead_s: float) -> list[float]:
    """RMS con una ventana centrada en cada fotograma y normalización robusta a los picos."""
    samples, sr = read(path)
    centers = np.rint((np.arange(frames) / fps - lead_s) * sr).astype(int)
    radius = round(sr * 0.024)
    a = np.clip(centers - radius, 0, len(samples))
    b = np.clip(centers + radius, 0, len(samples))
    energy = np.concatenate(([0.0], np.cumsum(samples ** 2, dtype=np.float64)))
    rms = np.sqrt((energy[b] - energy[a]) / (2 * radius))
    ref = max(0.001, np.percentile(rms, 95))
    level = np.clip((rms / ref - 0.025) / 0.975, 0, 1)
    # Un poco de anticipación y relajación de la mandíbula. El silencio sigue en cero.
    smoothed = np.convolve(np.pad(level, 1), [0.2, 0.65, 0.15], mode="valid")
    return np.round(np.sqrt(smoothed), 3).tolist()
