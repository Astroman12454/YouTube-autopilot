"""Final en bucle (18-12-2026): frase final a medias, música que vuelve al principio y sin ba-dum-tss."""
import wave

import numpy as np

from cutaway.engine import experiments, run, sfx, stings


def test_loop_tail_rule():
    assert experiments._loop_tail_ok("And that is exactly why")
    assert experiments._loop_tail_ok("Which brings me back to—")
    assert experiments._loop_tail_ok("And the next morning,")
    assert not experiments._loop_tail_ok("And that is why I moved.")
    assert not experiments._loop_tail_ok("Would you do it?")


def test_loop_music_blends_end_into_start(tmp_path):
    sr = 24000
    x = np.zeros((sr * 4, 2), dtype=np.int16)
    x[: sr, :] = 10000          # el principio suena
    p = tmp_path / "m.wav"
    with wave.open(str(p), "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(sr); w.writeframes(x.tobytes())
    run.loop_music(p, 3.0)
    with wave.open(str(p), "rb") as w:
        y = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).reshape(-1, 2)
    assert abs(int(y[3 * sr - 1, 0]) - 10000) < 50    # el último instante del vídeo ya suena como el primero
    assert y[3 * sr - int(0.8 * sr), 0] < 200          # y entra poco a poco


def test_no_rimshot_when_looping():
    sc = [{"start": 0, "frames": 90, "words": [{"w": "pizza", "s": 30}],
           "visual": {"beats": [{"at": 0, "hi": "FREE PIZZA", "graphic": {"type": "mascot", "who": "earl", "pose": "cheer"}}]}}]
    assert [n for _, n in stings.place(np.zeros((sfx.SR * 4, 2)), sc, 30)] == ["rimshot"]
    assert [n for _, n in stings.place(np.zeros((sfx.SR * 4, 2)), sc, 30, loop=True)] == ["ding"]
