"""Los seis vídeos de anoche (1-1-2027, el vídeo que mandó Luis): lo que sale del móvil encima de la imagen, el silencio que llena el móvil, las piezas y lo que suena."""
import json
import re
from pathlib import Path

import numpy as np

from cutaway.engine import acting, piece_sounds, timeline, validate

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / "cutaway" / "render" / "src"
KINDS = ("messy_room", "club_bar", "pee_arc", "club_door", "taco_stand", "card_reader", "round_about", "cab_back")


def _ep(ping=None, pause=2.0):
    a = {"bg": "toon_vcac", "on": "dumb", "graphic": [], **({"ping": ping} if ping else {})}
    return {"format": "humor", "scenes": [{"id": "s01", "narration": "Nothing dumb.", "visual": {"kind": "info", "beats": [a]}}, {"id": "s02", "narration": "This is you.", "pause_before": pause, "visual": {"kind": "info", "beats": [{"bg": "toon_vcad", "on": "This"}]}}]}


def test_pieces_registered_once():
    kit = (SRC / "KitSets.ts").read_text(encoding="utf-8")
    for k in KINDS:
        assert len(re.findall(rf"^  {k}\(A, k", kit, re.M)) == 1, k
        assert piece_sounds.seis_videos(k, {}, 2.0) is not None, k


def test_phone_fills_a_long_silence():
    """Mientras le llega algo al móvil, la voz puede callar hasta 2,2 s; sin móvil, 0,8 como siempre."""
    ep = _ep({"msg": "Look."}); assert [p for p in acting.plan(ep) if p[1] > 0] == [(2, 2.0, 1.0)]
    w = validate.words("Nothing dumb. This is you."); t = timeline.spoken(ep, w); assert t[2][0] - t[1][1] > 2.0
    src = (ROOT / "cutaway" / "engine" / "validate.py").read_text(encoding="utf-8"); assert "(2.2 if rings else 0.8)" in src


def test_film_and_ping_rules():
    ok = lambda **b: validate._film_errors(b, "x", True)
    assert ok(film={"time": "2:08 AM", "n": "1/6", "say": [{"t": "OPERATION: WALLET", "at": "m0"}]}) == []
    assert ok(film={"time": "late", "n": "1/6"}) and ok(film={"time": "2:08 AM", "n": "one"}) and ok(film={"time": "2:08 AM", "n": "1/6", "say": [{"t": "X" * 30}]})
    assert ok(ping={"from": "BRO", "msg": "Look what you did."}) == [] and ok(ping={"msg": "X" * 50})
    assert ok(ping={"pay": {"to": "TO: MY EX", "amount": "$0.01", "note": "Unblock me"}}) == [] and ok(ping={"pay": {"to": "TO: MY EX", "amount": "$0.01", "note": "X" * 20}})
    assert validate._film_errors({"film": {"time": "2:08 AM", "n": "1/6"}}, "x", False)


def test_sounds_exist_and_fit():
    for k, o in (("card_reader", {"tap": 0.1, "no": 0.9, "flip": 1.9, "tap2": 2.3, "no2": 2.6}), ("cab_back", {"legs": 0.8, "bump": [0.8]}), ("cab_back", {"legs": -1}), ("pee_arc", {}), ("round_about", {})):
        for c in piece_sounds.cues(k, o, 4.0):
            assert c[0] in piece_sounds.HIT or c[0] in piece_sounds.LOOP, c
            assert 0 <= c[1] < 4.0 and 0 < c[2] <= 0.7, c
    b = {"bg": "toon_x", "graphic": []}; props = [["actor", 0, 0, 0, {"who": "hero", "seq": [{"t": 0, "pose": "zip"}]}]]
    z = piece_sounds._actors(props, 3.0, []); assert sum(c[0] == "zipper" for c in z) >= 7; void = b; assert void


def test_new_gesture_is_known_everywhere():
    assert "zip" in validate.POSES_3D
    for f in ("Toon3D.tsx", "Gestures.ts", "InfoScene.tsx"):
        assert re.search(r"\bzip\b", (SRC / f).read_text(encoding="utf-8")), f


def test_overlay_sounds():
    """El mensaje vibra y suena cuando entra; lo que ya estaba puesto (tiempos negativos) no vuelve a sonar."""
    from cutaway.engine import sfx2
    src = Path(sfx2.__file__).read_text(encoding="utf-8"); assert 'b.get("ping")' in src and "if t0 >= 0:" in src and "if sec(w, d) >= 0:" in src
    assert np.isclose(piece_sounds.timed("m0+.5", [1.0]), 1.5)
    json.loads((ROOT / "channel.json").read_text(encoding="utf-8"))
