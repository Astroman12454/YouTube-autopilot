"""Luis (12-12-2026): «la voz no me convence, hay cortes malos, no suena natural». La voz del humor no se trocea frase a frase ni cambia
de tempo por escena; los empalmes que quedan (pausa de la revelación) caen en silencio y llevan fundido: sin chasquidos."""
import json
import wave
from pathlib import Path

import numpy as np

from cutaway.engine import acting, run
from cutaway.tests.refdata import ref  # episodios de referencia (motor común)

EP = ref("2026-12-12-xmas-lights-blackout-01-en.json")


def test_humor_voice_keeps_natural_pauses_and_no_scene_tempo():
    ep = json.loads(EP.read_text())
    pl = acting.plan(ep)
    assert all(abs(t - 1) < 1e-6 for _, _, t in pl), "el humor no cambia el tempo por escena"
    assert all(p > 0 for _, p, _ in pl), "solo hay empalmes donde se mete una pausa (revelación)"
    assert len(pl) <= 2, f"demasiados empalmes en la voz del humor: {pl}"
    assert run.HUMOR_KEEP_PAUSE >= 0.25 and run.HUMOR_MAX_TEMPO <= 1.12 and run.HUMOR_MIN_TEMPO >= 1.0


def _sine(path: Path, secs: float, sr: int = 24000) -> list:
    t = np.arange(int(secs * sr)) / sr
    env = np.clip(np.sin(2 * np.pi * 2.0 * t) * 1.5 + 0.3, 0, 1).astype(np.float32)   # «palabras» con huecos silenciosos y bordes suaves
    y = (0.6 * np.sin(2 * np.pi * 220 * t) * env * 32767).astype(np.int16)
    with wave.open(str(path), "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes(y.tobytes())
    return [(i * 0.5 + 0.15, i * 0.5 + 0.45, f"w{i}") for i in range(int(secs / 0.5) - 1)]   # tiempos algo desplazados, como los de verdad


def test_spliced_voice_has_no_clicks(tmp_path):
    src = tmp_path / "v.wav"; timed = _sine(src, 6.0)
    ep = {"format": "documentary", "scenes": [{"narration": " ".join(w for _, _, w in timed[:6]), "visual": {}},
                                               {"narration": " ".join(w for _, _, w in timed[6:]), "visual": {}, "reveal": True}]}
    out, _ = acting.perform(ep, src, timed, tmp_path / "o.wav")
    with wave.open(str(out)) as w:
        y = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32)
    with wave.open(str(src)) as w:
        y0 = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32)
    jump, base = np.abs(np.diff(y)).max(), np.abs(np.diff(y0)).max()            # salto máximo de la propia señal
    assert jump <= base * 1.2, f"chasquido en un empalme: salto {jump:.0f} > {base:.0f}"


def test_humor_gaps_are_shortened_smoothly(tmp_path):
    """Luis 12-12-2026 18:50: «lo que más me preocupa son los silencios después de los puntos… de las comas». Ningún hueco del humor
    pasa de pauses.MAX, los huecos cortos se quedan como están y la unión no mete chasquidos."""
    from cutaway.engine import pauses
    sr = 24000
    def tone(s):
        t = np.arange(int(s * sr)) / sr
        return 0.5 * np.sin(2 * np.pi * 180 * t) * np.minimum(1, np.minimum(t, s - t) / 0.02)
    y = np.concatenate([tone(0.8), np.zeros(int(0.6 * sr)), tone(0.6), np.zeros(int(0.05 * sr)), tone(0.7), np.zeros(int(0.3 * sr)), tone(0.5)])
    src, dst = tmp_path / "a.wav", tmp_path / "b.wav"
    pauses.write(src, y.astype(np.float32), sr)
    info = pauses.compress(src, dst)
    # 20-12-2026 (Luis: «van demasiado rápido»): el hueco de punto (0,6 s) queda en una respiración ≤ SENTENCE_MAX; el de coma (0,3 s), ≤ MAX
    assert pauses.longest_gap(dst) <= pauses.SENTENCE_MAX + 0.02, info
    assert pauses.target(0.3) <= pauses.MAX and pauses.target(0.6) >= pauses.SENTENCE_KEEP
    z, _ = pauses.read(dst)
    assert abs(len(y) / sr - len(z) / sr - info["removed_s"]) < 0.02
    assert np.abs(np.diff(z)).max() <= np.abs(np.diff(y)).max() * 1.2 + 1e-3, "chasquido en una unión"
    assert run.HUMOR_VOICE == "Achird"
