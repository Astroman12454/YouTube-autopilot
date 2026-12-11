import numpy as np

from cutaway.engine.qa import is_tiled


def test_tiled_frame_is_detected_and_normal_frame_is_not():
    """Fotogramas rotos del WebGL en paralelo (Luis, 11-12-2026: «salen frames de otra cosa en medio del vídeo»)."""
    rng = np.random.default_rng(1)
    band = rng.integers(0, 255, (38, 108))
    tiled = np.vstack([band] * 5 + [band[:2]])
    assert is_tiled(tiled)
    normal = np.tile(np.linspace(0, 255, 192)[:, None], (1, 108)) + rng.integers(0, 20, (192, 108))
    assert not is_tiled(normal)
    assert not is_tiled(np.full((192, 108), 40))
