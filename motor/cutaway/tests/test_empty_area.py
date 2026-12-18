"""Planos vacíos (18-12-2026, análisis del 14-12: el avión con media pantalla de pared gris lisa)."""
import numpy as np
from PIL import Image

from cutaway.engine import review


def _img(fill_flat: float) -> Image.Image:
    rng = np.random.default_rng(1)
    a = rng.integers(0, 255, (1920, 1080), dtype=np.uint8)
    h = int(380 + (1500 - 380) * fill_flat)
    a[380:h, :] = 150   # pared lisa
    return Image.fromarray(a).convert("RGB")


def test_empty_area_measures_flat_wall():
    assert review.empty_area(_img(0.0)) < 0.05
    assert 0.65 < review.empty_area(_img(0.7)) < 0.75
    assert review.empty_area(_img(1.0)) > 0.95


def test_thresholds_block_half_empty_only():
    assert review.EMPTY_WARN < review.EMPTY_BLOCK <= 0.5
    assert review.empty_area(_img(0.7)) >= review.EMPTY_BLOCK
    assert review.empty_area(_img(0.3)) < review.EMPTY_WARN


def test_run_wires_the_check():
    from pathlib import Path
    src = (Path(review.__file__).parent / "run.py").read_text()
    assert "review.empty_frames(final, tl)" in src
