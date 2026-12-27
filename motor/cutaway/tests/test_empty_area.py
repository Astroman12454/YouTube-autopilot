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


def test_close_up_of_a_sheet_is_not_an_empty_wall(tmp_path, monkeypatch):
    """27-12-2026: el sermón de «La barbacoa» (una hoja a toda pantalla con seis renglones) contaba como pared lisa y tumbó el vídeo."""
    import subprocess
    _img(0.8).save(tmp_path / "f.png"); v = tmp_path / "v.mp4"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-loop", "1", "-i", str(tmp_path / "f.png"), "-t", "2", "-r", "30", "-pix_fmt", "yuv420p", str(v)], check=True)
    tl = lambda b: {"scenes": [{"id": "s1", "start": 0, "frames": 60, "visual": {"bg": "toon_x", "beats": [{"at": 0.0, "hi": "A", **b}]}}]}
    monkeypatch.setattr(review, "frames_for", lambda _tl, _fps=30: [(20, "s1", 0)])
    assert review.empty_frames(v, tl({})) and not review.empty_frames(v, tl({"insert": "eulogy_page"})) and review.empty_frames(v, tl({"insert": "actor"}))


def test_photo_on_purpose_is_not_a_dead_stretch():
    """La foto de familia se mira un segundo: está quieta a propósito (27-12-2026)."""
    from cutaway.engine import motion_qa
    tl = {"scenes": [{"start": 30, "frames": 120, "visual": {"beats": [{"at": 0.0}, {"at": 1.0, "photo": "REUNION"}, {"at": 2.5}]}},
                     {"start": 150, "frames": 60, "visual": {"beats": [{"at": 0.0, "freeze": "YEP"}]}}, {"start": 210, "frames": 30, "visual": {}}]}
    assert motion_qa.still_windows(tl) == [(2.0, 3.5), (5.0, 7.0)]
