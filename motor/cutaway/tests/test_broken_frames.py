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


def test_black_transition_with_timer_is_not_broken():
    """20-12-2026: el «blink» deja la pantalla negra con el reloj arriba y el subtítulo abajo; no es un fotograma roto."""
    import numpy as np
    g = np.zeros((192, 108), dtype=np.uint8)
    g[5:15, 70:100] = 255          # reloj
    g[150:170, 20:90] = 230        # subtítulo
    assert not is_tiled(g)


def test_second_opinion_only_frees_when_gemini_says_normal(monkeypatch):
    from pathlib import Path
    from cutaway.engine import qa, free_ai
    monkeypatch.setattr(qa, "_frame_jpeg", lambda p, i: b"jpg")
    monkeypatch.setattr(free_ai, "disponibles", lambda: ["gemini"])
    monkeypatch.setattr(free_ai, "preguntar", lambda *a, **k: ("NORMAL", "gemini", {}))
    assert qa.second_opinion(Path("x.mp4"), [644])[0] is False
    monkeypatch.setattr(free_ai, "preguntar", lambda *a, **k: ("ROTO", "gemini", {}))
    assert qa.second_opinion(Path("x.mp4"), [644])[0] is True
    assert qa.second_opinion(Path("x.mp4"), [1, 2, 3, 4])[0] is True   # una racha: se rechaza sin preguntar
    monkeypatch.setattr(free_ai, "disponibles", lambda: [])
    assert qa.second_opinion(Path("x.mp4"), [644])[0] is True          # sin Gemini: como siempre
