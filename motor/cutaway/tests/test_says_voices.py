"""Voces distintas en las conversaciones (Luis, 21-12-2026): `says` en la escena = esa frase la dice el personaje con su voz."""
from cutaway.engine import run, validate
from cutaway.engine.validate import says_pieces, says_spans, words


def _scene(narr, says=None, who="cop", sid="s1"):
    beat = {"at": 0, "bg": "toon_station", "graphic": [{"type": "mascot", "who": "earl"}, {"type": "mascot", "who": who}]}
    s = {"id": sid, "narration": narr, "visual": {"kind": "info", "bg": "toon_station", "beats": [beat]}}
    if says is not None:
        s["says"] = says
    return s


def test_pieces_keep_every_word_in_order():
    s = _scene("Officer Doug leans in: License and registration. I hand him a taco.",
               [{"who": "cop", "text": "License and registration."}])
    p = says_pieces(s)
    assert p == [("main", "Officer Doug leans in:"), ("cop", "License and registration."), ("main", "I hand him a taco.")]
    assert sum((words(t) for _, t in p), []) == words(s["narration"])
    assert says_spans(s) == [("main", 0, 4), ("cop", 4, 7), ("main", 7, 12)]


def test_voice_turns_change_inside_a_scene():
    ep = {"format": "humor", "scenes": [_scene("Officer Doug leans in: License and registration. I hand him a taco.",
                                               [{"who": "cop", "text": "License and registration."}])]}
    assert [w for w, _ in run.speaker_runs(ep)] == ["main", "cop", "main"]
    assert " ".join(p["narration"] for _, ps in run.speaker_runs(ep) for p in ps).split() == words(ep["scenes"][0]["narration"])


def _errs(ep):
    e = []
    validate._says_rules(ep, e)
    return e


def test_says_must_be_exact_whole_words_and_shown():
    ep = {"format": "humor", "episode_id": "2026-12-22-x", "scenes": [_scene("Doug yells: Freeze! I freeze.", [{"who": "cop", "text": "Freez"}])]}
    assert any("palabra entera" in x for x in _errs(ep))
    ep["scenes"][0]["says"] = [{"who": "cop", "text": "Nope"}]
    assert any("tal cual" in x for x in _errs(ep))
    ep["scenes"][0]["says"] = [{"who": "dog", "text": "Freeze!"}]
    assert any("mascotas no hablan" in x for x in _errs(ep))
    ep["scenes"][0] = _scene("Doug yells: Freeze! I freeze.", [{"who": "boss", "text": "Freeze!"}])
    assert any("tiene que salir" in x for x in _errs(ep))
    ep["scenes"][0] = _scene("Doug yells: Freeze! I freeze.", [{"who": "cop", "text": "Freeze!"}])
    assert _errs(ep) == []


def test_told_dialogue_of_a_shown_character_needs_its_voice():
    ep = {"format": "humor", "episode_id": "2026-12-22-x", "scenes": [_scene("The cashier asks how I am. I scream: you too!", who="cashier")]}
    assert any("con la voz del narrador" in x for x in _errs(ep))
    ep["episode_id"] = "2026-12-20-x"     # los ya producidos no se rechazan
    assert _errs(ep) == []
    ep = {"format": "humor", "episode_id": "2026-12-22-x", "scenes": [_scene("Your wallet says no. I buy it.", who="cashier")]}
    assert _errs(ep) == []                 # «your wallet says» no es un personaje


def test_timeline_turns_and_render_reads_them():
    from pathlib import Path
    src = (Path(__file__).parents[1] / "render/src/Episode.tsx").read_text(encoding="utf-8")
    assert "function speakerAt" in src and "turns" in src
    tl = (Path(__file__).parents[1] / "engine/timeline.py").read_text(encoding="utf-8")
    assert "says_spans" in tl and '"turns"' in tl


def test_timeline_marks_who_speaks_from_which_frame():
    import copy
    from cutaway.engine import timeline
    s = _scene("Officer Doug leans in: License and registration. I hand him a taco.", [{"who": "cop", "text": "License and registration."}])
    ep = {"format": "humor", "episode_id": "2026-12-22-x", "scenes": [s]}
    timed = [(i * 0.3, i * 0.3 + 0.25, "w") for i in range(12)]
    sc = timeline.build(copy.deepcopy(ep), timed, 30)["scenes"][0]
    ws = sc["words"]
    assert [t["who"] for t in sc["turns"]] == ["main", "cop", "main"]
    assert sc["turns"][1]["from"] == ws[4]["s"] and sc["turns"][2]["from"] == ws[7]["s"]


def test_two_speakers_never_share_a_voice():
    ep = {"format": "humor", "episode_id": "2026-12-22-x", "scenes": [
        _scene("Danny yells: Run! I run.", [{"who": "brother", "text": "Run!"}], who="brother", sid="a"),
        _scene("Brayden laughs: Bro! I cry.", [{"who": "mocker", "text": "Bro!"}], who="mocker", sid="b")]}
    ch = {"humor": {"voice": "Achird", "family": {"brother": {"voice": "Fenrir"}, "mocker": {"voice": "Fenrir"}}}}
    e = []
    validate._says_rules(ep, e, ch)
    assert any("voces:" in x for x in e)
    ch["humor"]["family"]["mocker"]["voice"] = "Sadachbia"
    e = []
    validate._says_rules(ep, e, ch)
    assert not any("voces:" in x for x in e)
