"""Gestos que entienden la frase (Luis, 20-12-2026: «hay que seguir con la naturalidad»)."""
from pathlib import Path

from cutaway.engine import gestures


def _scene(text, pose="talk", speaker=None, fps=30):
    ws = [{"w": w, "s": i * 12, "e": i * 12 + 10} for i, w in enumerate(text.split())]
    sc = {"start": 0, "words": ws, "visual": {"kind": "info", "bg": "toon_office",
          "beats": [{"at": 0.0, "graphic": {"type": "mascot", "who": "earl", "pose": pose}}]}}
    if speaker:
        sc["speaker"] = speaker
    return sc


def test_words_map_to_gestures():
    assert gestures.kind_of("broke.") == "bad" and gestures.kind_of("million") == "big" and gestures.kind_of("tiny,") == "small"
    assert gestures.kind_of("five") == "count" and gestures.kind_of("ticket?") == "ask" and gestures.kind_of("Wait,") == "stop"
    assert gestures.kind_of("my") == "me" and gestures.kind_of("You") == "you" and gestures.kind_of("sandwich") is None


def test_cues_are_few_spaced_and_only_when_the_hero_talks():
    sc = _scene("You are broke you lost a million dollars and you have two tiny cats you you you")
    gestures.apply({"format": "humor"}, [sc])
    cues = sc["visual"]["beats"][0]["graphic"]["cues"]
    assert len(cues) <= gestures.MAX_PER_BEAT
    assert all(b[0] - a[0] >= gestures.MIN_GAP_S for a, b in zip(cues, cues[1:]))
    assert sum(1 for c in cues if c[1] == "you") <= 1                        # «you» una vez por escena
    other = _scene("You are broke", speaker="mom"); gestures.apply({"format": "humor"}, [other])
    assert "cues" not in other["visual"]["beats"][0]["graphic"]              # habla otro: Earl no gesticula su frase
    runner = _scene("You are broke", pose="run"); gestures.apply({"format": "humor"}, [runner])
    assert "cues" not in runner["visual"]["beats"][0]["graphic"]             # solo en poses de hablar
    off = _scene("You are broke"); gestures.apply({"format": "humor", "auto_cues": False}, [off])
    assert "cues" not in off["visual"]["beats"][0]["graphic"]


def test_render_reads_cues_and_they_win_over_random_hits():
    src = Path(__file__).parents[1] / "render/src"
    nat, toon, info = ((src / f).read_text(encoding="utf-8") for f in ("Natural.ts", "Toon3D.tsx", "InfoScene.tsx"))
    for k in ("you", "count", "big", "small", "me", "bad", "ask", "stop"):
        assert f"  {k}: [" in nat
    assert "if (nearCue(h.at, cues)) continue;" in nat                        # sin gesto al azar encima
    assert "cueArms(p.bt, p.cues)" in toon and "cues: g.cues as [number, string][] | undefined" in info
    assert "gestures.apply(ep, scenes, fps)" in (Path(__file__).parents[1] / "engine/timeline.py").read_text(encoding="utf-8")


def test_hero_blinks_at_the_end_of_each_sentence_in_any_pose():
    sc = _scene("You run. You fall! Why?", pose="run")
    gestures.apply({"format": "humor"}, [sc])
    g = sc["visual"]["beats"][0]["graphic"]
    assert g["pauses"] == [round(22 / 30, 2), round(46 / 30, 2), round(58 / 30, 2)]   # fin de «run.», «fall!» y «Why?»
    assert "cues" not in g                                                             # corriendo: sin gestos, pero sí parpadeo
    eyes = (Path(__file__).parents[1] / "render/src/ClayEyes.ts").read_text(encoding="utf-8")
    assert "Math.max(blinkAt(t, fx, ps" in eyes and "atPause)" in eyes and "ease((bt - 1.0) / 0.06)" in eyes   # nunca en el primer segundo del plano
