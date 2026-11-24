"""Production edit clock: independent camera cuts, continuous speech and action.
Frame boundaries are shared by Remotion and the final sound timeline.
"""
from __future__ import annotations
import math

TARGET_SHOT_S = 2.0
TARGET_WORDS_PER_S = 3.0

def cut_frames(duration_s: float, fps: int = 30) -> list[int]:
    """Uneven ~2s camera beats, with no tiny final fragment."""
    frames = max(1, math.floor(float(duration_s) * fps + .5))
    count = max(1, math.floor(frames / (TARGET_SHOT_S * fps) + .5))
    if count == 1:
        return []
    weights = [(.90, 1.10, .97, 1.03)[i % 4] for i in range(count)]
    total = sum(weights)
    boundaries = []
    elapsed = 0.0
    for weight in weights[:-1]:
        elapsed += weight
        boundaries.append(math.floor(frames * elapsed / total + .5))
    return boundaries

def speech_tempo(words: int, seconds: float, target: float = TARGET_WORDS_PER_S) -> float:
    """Pitch-preserving correction, bounded to preserve understandable speech."""
    if words <= 0 or seconds <= 0 or not math.isfinite(seconds):
        return 1.0
    observed = words / seconds
    if abs(observed - target) <= .08:
        return 1.0
    return round(max(.85, min(1.45, target / observed)), 4)
