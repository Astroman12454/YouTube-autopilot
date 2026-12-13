"""Pitidos de censura para el humor de Earl (10-12-2026)."""
import wave

import numpy as np

from cutaway.engine import bleep


def test_bleep_covers_marked_word_and_censors_caption(tmp_path):
    ep = {"scenes": [{"narration": "Welcome to ^damn Ohio."}, {"narration": "It is ^hell."}]}
    assert bleep.flagged(ep) == [2, 6]
    assert bleep.clean("Welcome to ^damn Ohio.") == "Welcome to damn Ohio."
    sr = 24000
    src = tmp_path / "v.wav"
    with wave.open(str(src), "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes(np.zeros(sr * 3, dtype=np.int16).tobytes())
    timed = [(0.0, 0.3, "Welcome"), (0.3, 0.5, "to"), (0.5, 0.9, "damn"), (0.9, 1.3, "Ohio."), (1.3, 1.5, "It"), (1.5, 1.7, "is"), (1.7, 2.1, "hell.")]
    out, t2 = bleep.apply(ep, src, timed, tmp_path / "b.wav")
    with wave.open(str(out), "rb") as w:
        x = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16)
    assert np.abs(x[int(0.6 * sr):int(0.8 * sr)]).max() > 5000      # pitido donde estaba el taco
    assert np.abs(x[int(1.0 * sr):int(1.2 * sr)]).max() == 0        # el resto, intacto
    assert t2[2][2] == "#$%!" and t2[6][2] == "#$%!." and t2[3][2] == "Ohio."
