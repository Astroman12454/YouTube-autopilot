"""Acabado «ink» y silencio antes de la revelación (30-11-2026, ideas de cth9191/animate, MIT)."""
import wave
from pathlib import Path

import numpy as np
from PIL import Image

from cutaway.engine import ink, payoff


def test_ink_assets_protect_captions(tmp_path: Path):
    ink.make_assets(tmp_path, "bottom")
    h = np.asarray(Image.open(tmp_path / "hatch.png"))
    x = np.asarray(Image.open(tmp_path / "x00.png"))[..., 0].astype(int)
    assert h[..., 3].max() > 0                       # hay trama
    assert h[1200:1300, :, 3].max() == 0             # pero no sobre los subtítulos
    assert np.abs(x[1200:1300] - 128).max() == 0     # y los subtítulos no tiemblan
    assert np.abs(x[200:600] - 128).max() > 0        # el resto sí


def _wav(path: Path, x: np.ndarray, sr: int = 48000):
    with wave.open(str(path), "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(sr)
        w.writeframes((x * 32767).astype("<i2").tobytes())


def test_payoff_ducks_music_and_hits(tmp_path: Path):
    sr, dur = 48000, 6.0
    n = int(sr * dur)
    tone = np.stack([np.full(n, 0.5, np.float32)] * 2, 1)
    m, s = tmp_path / "m.wav", tmp_path / "s.wav"
    _wav(m, tone); _wav(s, np.zeros((n, 2), np.float32))
    ep = {"scenes": [{"id": "a"}, {"id": "b", "reveal": True}]}
    tl = {"scenes": [{"id": "a", "start": 0}, {"id": "b", "start": 90}]}   # 3 s a 30 fps
    assert payoff.apply(ep, tl, 30, m, s) == [3.0]
    mx, _, _ = payoff._read(m)
    sx, _, _ = payoff._read(s)
    assert abs(mx[int(2.8 * sr), 0]) < 0.06          # hueco antes de la revelación
    assert abs(mx[int(3.2 * sr), 0] - 0.5) < 0.01    # vuelve entera
    assert np.abs(sx[int(3.0 * sr):int(3.3 * sr)]).max() > 0.2   # golpe en la revelación
    assert payoff.apply({**ep, "payoff_silence": False}, tl, 30, m, s) == []
