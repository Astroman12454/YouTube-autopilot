"""Una toma por voz (27-12-2026): tantas peticiones como personajes, no como turnos."""
import wave

import numpy as np
import pytest

from cutaway.engine import dialogue as D


class Log:
    def __init__(self): self.rows = []
    def log(self, ev, **o): self.rows.append((ev, o))


def take(lines, gap=0.9, word=0.22):
    """Una toma de mentira: cada palabra es un trozo de ruido y entre frases hay silencio. Devuelve (audio, tiempos)."""
    r, parts, timed, t = np.random.default_rng(1), [], [], 0.0
    for i, s in enumerate(lines):
        for w in s.split():
            n = int(word * D.SR); parts.append(0.3 * r.standard_normal(n).astype(np.float32)); timed.append((t, t + word, w)); t += word
        g = gap if i < len(lines) - 1 else 0.3; parts.append(0.0005 * r.standard_normal(int(g * D.SR)).astype(np.float32)); t += g
    return np.concatenate(parts), timed


def test_a_take_is_cut_at_the_silences():
    L = ["one two three", "four", "five six"]; x, timed = take(L); P = D.split(x, [3, 1, 2], timed)
    assert [len(p) / D.SR for p in P] == pytest.approx([0.78, 0.34, 0.56], abs=0.05)


def test_without_a_silence_it_is_not_cut():
    L = ["one two three", "four"]; x, timed = take(L, gap=0.03); assert D.split(x, [3, 1], timed) is None
    x, timed = take(L); assert D.split(x, [3, 2], timed) is None          # las palabras no casan


def test_one_request_per_voice_and_turns_in_order(tmp_path):
    runs = [(w, [{"id": str(i), "narration": s}]) for i, (w, s) in enumerate([("main", "You drop a quarter."), ("cop", "A quarter."), ("main", "It is ^fine now."), ("cop", "No. Keep digging."), ("main", "Dig.")])]
    asked, times = [], {}

    def say(who, lines, wav):
        asked.append((who, lines)); x, times[wav.name] = take(lines); D.write(wav, x); return wav, "gemini-x"

    parts, eng = D.one_take_per_voice(runs, tmp_path / "v.wav", say, lambda ws, wav: (times[wav.name], 1.0), str.split, Log())
    assert [w for w, _ in asked] == ["main", "cop"] and asked[0][1] == ["You drop a quarter.", "It is fine now.", "Dig."] and eng == ["gemini-x"] * 2
    d = []
    for p in parts:
        with wave.open(str(p)) as w: d.append(w.getnframes() / D.SR)
    assert d == pytest.approx([1.0, 0.56, 1.0, 0.78, 0.34], abs=0.05)


def test_when_the_words_do_not_match_it_gives_up(tmp_path):
    runs = [(w, [{"id": "0", "narration": "one two"}]) for w in ("main", "cop", "main")]

    def say(who, lines, wav):
        x, _ = take(lines); D.write(wav, x); return wav, "g"

    assert D.one_take_per_voice(runs, tmp_path / "v.wav", say, lambda ws, wav: ([(0, 1, w) for w in ws], 0.4), str.split, Log()) is None
    assert D.one_take_per_voice(runs[:2], tmp_path / "v.wav", say, None, str.split, Log()) is None   # cada voz, un turno: nada que ahorrar
