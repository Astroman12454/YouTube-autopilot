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
    runs = [(w, [{"id": "0", "narration": s}]) for w, s in (("main", "one two"), ("cop", "one two"), ("main", "three four"))]

    def say(who, lines, wav):
        x, _ = take(lines, gap=0.05); D.write(wav, x); return wav, "g"          # sin silencio claro entre frases

    assert D.one_take_per_voice(runs, tmp_path / "v.wav", say, lambda ws, wav: ([(0, 1, w) for w in ws], 0.4), str.split, Log()) is None
    assert D.one_take_per_voice(runs[:2], tmp_path / "v.wav", say, None, str.split, Log()) is None   # cada voz, un turno: nada que ahorrar


def test_the_repeated_line_is_recorded_once(tmp_path):
    """1-1-2027: el bolso diminuto («Hang on.», cuatro veces) se quedó sin voz porque la misma frase repetida no se podía trocear."""
    runs = [(w, [{"id": "0", "narration": s}]) for w, s in (("main", "It rains."), ("girlfriend", "Hang on."), ("main", "You are hungry."), ("girlfriend", "Hang on."), ("girlfriend", "I left it at home."))]
    asked, times = [], {}

    def say(who, lines, wav):
        asked.append(lines); x, times[wav.name] = take(lines); D.write(wav, x); return wav, "g"

    parts, _ = D.one_take_per_voice(runs, tmp_path / "v.wav", say, lambda ws, wav: (times[wav.name], 1.0), str.split, Log())
    assert asked[1] == ["Hang on.", "I left it at home."] and len(parts) == 5 and np.array_equal(D.read(parts[1]), D.read(parts[3]))


def test_long_silences_are_enough_when_the_alignment_fails(tmp_path):
    """Sin alineación fiable, los silencios de un segundo que se piden entre frases bastan; si son cortos, se sigue renunciando."""
    L = ["one two three", "four", "five six"]; x, _ = take(L); P = D.by_silence(x, [3, 1, 2])
    assert [len(p) / D.SR for p in P] == pytest.approx([0.78, 0.34, 0.56], abs=0.05)
    assert D.by_silence(take(L, gap=0.2)[0], [3, 1, 2]) is None and D.by_silence(x, [3, 1, 2, 2]) is None


def test_waits_what_google_asks_when_the_limit_is_per_minute(monkeypatch):
    """27-12-2026: con 15 s de espera para un límite de un minuto, el modelo se daba por agotado y se repetían todas las voces con el otro: sin cupo."""
    from video_engine import voice
    minute = "interactions: Error code: 429 - Rate limit exceeded for model x (limit: 3 requests per minute on Free Tier). Please retry in 56s | generateContent: HTTP Error 429"
    day = "Error code: 429 - Rate limit exceeded for model x (limit: 10 requests per day on Free Tier). Please retry in 19h53m28s"
    waits = []; monkeypatch.setattr("time.sleep", waits.append); monkeypatch.setattr(voice, "_EXHAUSTED", set())
    log = type("L", (), {"log": lambda *a, **k: None})()

    def fails(n, msg):
        left = [n]
        def fn():
            if left[0]:
                left[0] -= 1; raise RuntimeError(msg)
            return "ok"
        return fn
    assert voice._with_rate_retry(fails(2, minute), log, "x") == "ok" and waits == [59.0, 59.0] and not voice._EXHAUSTED
    waits.clear(); assert voice._with_rate_retry(fails(1, day), log, "x") == "ok" and waits == [61.0]
    waits.clear()
    try:
        voice._with_rate_retry(fails(99, day), log, "x"); raise AssertionError("debía rendirse")
    except RuntimeError:
        assert waits == [61.0] and voice._EXHAUSTED == {"x"}   # el cupo del día no vuelve esperando


def test_shared_takes_between_videos(tmp_path):
    """La abuela dice una frase en dos vídeos: una sola petición, y cada vídeo recibe la suya."""
    from cutaway.engine import voz
    eps = [{"episode_id": f"e{i}", "format": "humor", "scenes": [{"id": "s1", "narration": f"She says, take {i}. And you do.", "says": [{"who": "grandma", "text": f"take {i}."}]}]} for i in (1, 2)]
    asked = []

    def say(sub, dest, mode, log):
        asked.append(sub["_text"]); tone = lambda s: (0.3 * np.sin(2 * np.pi * 220 * np.arange(int(s * D.SR)) / D.SR)).astype(np.float32)
        D.write(dest, np.concatenate([tone(0.6), np.zeros(D.SR, np.float32), tone(0.9)])); return dest, "gemini-x"

    out = voz.shared(eps, tmp_path, Log(), say=say, align=lambda ws, wav: ([(0.0, 0.3, "a"), (0.3, 0.6, "b"), (1.6, 2.0, "c"), (2.0, 2.5, "d")], 1.0))
    assert asked == ["take 1.\n\ntake 2."] and set(out["e1"]) == set(out["e2"]) == {"grandma"}
    a, b = (len(D.read(out[k]["grandma"][0])) / D.SR for k in ("e1", "e2"))
    assert 1.6 < a < 1.95 and 1.9 < b < 2.25


def test_voice_can_be_recorded_from_the_script_alone(tmp_path):
    from cutaway.engine import voz
    d = tmp_path / "voz"; d.mkdir(); p = d / "x.guion.json"
    p.write_text('{"episode_id": "x", "format": "humor", "scenes": [{"id": "s1", "narration": "He says, hi.", "says": [{"who": "dad", "text": "hello"}]}]}')
    with pytest.raises(ValueError):
        voz.load(p)
    p.write_text('{"episode_id": "x", "format": "humor", "scenes": [{"id": "s1", "narration": "He says, hi.", "says": [{"who": "dad", "text": "hi."}]}]}')
    assert voz.load(p)["episode_id"] == "x" and voz.home(p) == d.resolve() and voz.home(tmp_path / "x.json") == d.resolve()
