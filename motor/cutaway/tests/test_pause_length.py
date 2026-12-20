"""El fundido de la voz se incluye en el tiempo reservado para respirar."""
import numpy as np
import pytest

from cutaway.engine import pauses


@pytest.mark.parametrize("sr", [24000, 48000])
def test_pause_duration_includes_crossfade(tmp_path, sr):
    src, dst = tmp_path / "voz.wav", tmp_path / "ajustada.wav"
    syllable = 0.45 * np.sin(2 * np.pi * 220 * np.arange(sr // 2) / sr)
    gaps = [0.05, 0.30, 0.80, 1.0]
    audio = [syllable]
    for g in gaps:
        audio.extend([np.zeros(round(g * sr)), syllable])
    pauses.write(src, np.concatenate(audio), sr)
    info = pauses.compress(src, dst)
    x, _ = pauses.read(dst)
    original, _ = pauses.read(src)
    i = 0
    for g in gaps:
        # Cada sílaba sigue completa y en el instante previsto hasta la última.
        np.testing.assert_allclose(x[i:i + len(syllable)], original[:len(syllable)], atol=1 / 32768)
        i += len(syllable) + round(pauses.target(g) * sr)
    assert len(x) == i + len(syllable)
    assert info["longest_gap_s"] == pauses.SENTENCE_MAX   # 20-12-2026: los huecos de punto se quedan en una respiración (antes pauses.MAX)
    assert pauses.target(0.30) <= pauses.MAX              # las comas, como antes
