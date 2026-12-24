"""Voz demasiado rápida en guiones largos (24-12-2026: 191 palabras a 4,1 palabras/s)."""
import numpy as np

from cutaway.engine import pauses, run


def _ep(n):
    return {"format": "humor", "exp": {"format": "spiral"}, "scenes": [{"id": "s1", "narration": " ".join(["word"] * n) + "."}]}


def test_long_scripts_ask_for_a_calm_voice_and_short_ones_do_not_change():
    assert run.delivery(_ep(190)) == run.CALM_STYLE
    assert run.delivery(_ep(60)) != run.CALM_STYLE
    assert run.delivery({**_ep(60), "_calm": True}) == run.CALM_STYLE


def test_breaths_only_grow_the_sentence_gaps(tmp_path):
    sr = 24000; tone = 0.4 * np.sin(2 * np.pi * 180 * np.arange(sr) / sr).astype(np.float32); z = lambda s: np.zeros(int(s * sr), np.float32)
    src, dest = tmp_path / "a.wav", tmp_path / "b.wav"
    pauses.write(src, np.concatenate([tone, z(0.1), tone, z(0.4), tone, z(0.4), tone]), sr)
    got = pauses.breathe(src, dest, 5.5)
    y, _ = pauses.read(dest); g = [(b - a) / sr for a, b in pauses.gaps(y, sr)]
    assert got["gaps"] == 2 and abs(len(y) / sr - 5.5) < 0.05
    assert g[0] < 0.15 and all(abs(x - 0.7) < 0.05 for x in g[1:])


def test_fast_voice_is_retaken_and_the_calmest_take_wins(tmp_path, monkeypatch):
    sr = 24000; z = np.zeros(int(0.4 * sr), np.float32); tone = 0.4 * np.sin(2 * np.pi * 180 * np.arange(sr) / sr).astype(np.float32)
    fast, calm = tmp_path / "fast.wav", tmp_path / "calm_src.wav"
    pauses.write(fast, np.concatenate([tone, z] * 5 + [tone]), sr); pauses.write(calm, np.concatenate([tone, tone, z] * 5 + [tone]), sr)
    seen = []
    monkeypatch.setattr(run, "synthesize", lambda ep, dest, mode, log: (seen.append(ep.get("_calm")), (calm, "g"))[1])
    monkeypatch.setattr(run, "tighten", lambda raw, *a, **k: raw)
    log = type("L", (), {"log": lambda self, *a, **k: None})()
    out = run.calm_down(_ep(36), fast, "g", tmp_path, "auto", log)
    assert seen == [True] and out == calm
    assert run.calm_down(_ep(20), calm, "g", tmp_path, "auto", log) == calm and seen == [True]


def test_dialogue_turns_follow_the_length_of_the_whole_script():
    src = open(run.__file__, encoding="utf-8").read()
    assert '"_calm": ep.get("_calm") or len(words(narration_text(ep))) > LONG_WORDS' in src
