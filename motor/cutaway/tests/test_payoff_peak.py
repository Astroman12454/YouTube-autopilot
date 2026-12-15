"""Conservar los transitorios al sumar el golpe final, también si hay efectos de cámara."""
import numpy as np

from cutaway.engine import payoff, sfx


def test_reveal_mixes_without_clipping(tmp_path):
    dst = tmp_path / "remate.wav"
    hit = sfx.hit(7100)
    # Pista con un golpe de cámara simultáneo y diferente balance en cada canal.
    base = np.stack([sfx.hit(101) * 0.30, sfx.hit(101) * 0.20], axis=1)
    payoff._write(dst, base, sfx.SR)
    x, _, _ = payoff._read(dst)
    expected = x + 0.9 * hit[:, None]
    assert np.abs(expected).max() > 1
    payoff.hit_sfx(dst, [0.0])
    y, _, _ = payoff._read(dst)
    peak = np.abs(y).max()
    assert 0.89 < peak < 0.9
    np.testing.assert_allclose(y, expected * peak / np.abs(expected).max(), atol=2 / 32767)
