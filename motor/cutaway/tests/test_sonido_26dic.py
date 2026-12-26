"""Efectos grabados de verdad, «se oye lo que se dice» y nada de soplidos en cada titular (26-12-2026)."""
import re
from pathlib import Path

import numpy as np
import pytest

from cutaway.engine import foley, heard, piece_sounds, sfx, sfx_lib

FPS = 30


def words(text, t0=0.0, each=0.3):
    return [{"w": w, "s": int((t0 + i * each) * FPS), "e": int((t0 + (i + 0.9) * each) * FPS)} for i, w in enumerate(text.split())]


def names(text):
    return [q["sound"] for q in heard.heard(words(text), FPS)]


@pytest.mark.parametrize("text,want", [
    ("You pass a cow.", ["cow"]), ("Your cat watches.", ["meow"]), ("You take a picture of it.", ["shutter"]), ("Nobody laughs.", ["crickets"]), ("The doorbell rings.", ["doorbell"]),
    ("He pays for it.", ["cash"]), ("It's worth nine million dollars.", ["cash"]), ("They get married.", ["church_bell"]), ("She slams the door.", ["slam"]), ("The cops show up.", ["siren"]),
    ("Everybody claps.", ["applause"]), ("You press the red button.", ["button"]), ("You brush your teeth.", ["toothbrush"]), ("He falls down the stairs.", ["fall_whistle"]),
])
def test_se_oye_lo_que_nombra_la_frase(text, want):
    assert names(text) == want


@pytest.mark.parametrize("text", [
    "There is no dog.", "You eat a hot dog.", "You never pay.", "He didn't knock.", "Meet me at the food court.", "It's a free trial.", "You go to a baby shower.", "Your foot is asleep.", "You lose your wedding ring.",
    "You buy toilet paper.", "Your mom calls.", "Nothing happens.", "You open the Cash App.", "He bought the police report.",
])
def test_lo_que_no_suena_se_queda_callado(text):
    assert names(text) == []


def scene(text, start=0.0, dur=6.0, **visual):
    return {"start": int(start * FPS), "frames": int(dur * FPS), "words": words(text, start), "visual": {"kind": "info", "bg": "toon_club", "beats": [{"at": 0.0}], **visual}}


def test_con_medida_y_sin_repetir_lo_que_ya_suena():
    plan = lambda S, taken=(), dur=30: [q["sound"] for q in heard.plan(S, FPS, list(taken), dur)]
    assert plan([scene("You pass a cow. Then you pass a cow.")]) == ["cow"]                     # el mismo, no antes de siete segundos
    assert plan([scene("A cow.", 0), scene("A cow.", 10), scene("A cow.", 20)]) == ["cow", "cow"]   # y dos veces por vídeo
    assert plan([scene("You pass a cow.")], [(0.9, "cow")]) == [] and plan([scene("A glass shatters.")], [(0.4, "crash")]) == []   # ya lo hace sonar el sitio
    assert plan([scene("You pass a cow.", heard=False)]) == []
    assert plan([scene("And the music stops.")]) == ["scratch"] and plan([scene("And the music stops.", beats=[{"at": 0.0, "music": "stop"}])]) == []   # el disco ya se para solo
    assert plan([scene("You pass a cow.", beats=[{"at": 0.0, "fx": "boom"}])]) == ["cow"] and plan([scene("It explodes.", beats=[{"at": 0.0, "fx": "boom"}])]) == []
    close = heard.plan([scene("The dog, the cat, the cow, the pig, the sheep and the frog.")], FPS, [], 30); assert all(b["t"] - a["t"] >= heard.GAP for a, b in zip(close, close[1:]))


def test_suena_de_verdad_en_su_momento_y_se_puede_apagar(monkeypatch):
    monkeypatch.setattr(sfx, "scene_layers", lambda _: {"beds": [], "events": []}); monkeypatch.setattr(piece_sounds, "place", lambda *a, **k: [])
    S = [scene("One two three four five and a cow walks by you today.", dur=5)]; on, off = (sfx.build(S, FPS, 5, cam_sfx=True, hear=h) for h in (True, False))
    t = next(w for w in S[0]["words"] if w["w"] == "cow")["e"] / FPS; a = int((t - 0.1) * sfx.SR)
    assert not off.any() and not on[: a - 100].any() and np.abs(on[a: a + sfx.SR]).max() > 0.05


def test_sin_soplido_en_cada_titular():
    assert sfx.quiet_titles({"format": "humor"}) and not sfx.quiet_titles({"format": "humor", "title_whoosh": True}) and not sfx.quiet_titles({"format": "cases"})
    run = (Path(sfx.__file__).parent / "run.py").read_text(encoding="utf-8"); assert "cam_sfx = sfx.quiet_titles(ep)" in run and 'hear=ep.get("heard") is not False' in run
    assert len({len(sfx.accent(i)) for i in range(3)}) > 1   # el toque del remate no es siempre el mismo


def test_todos_los_sonidos_salen_enteros_con_cualquier_semilla():
    """El latido se rompía con una toma más larga que la síntesis: el vídeo se caía a mitad de la mezcla."""
    for bank in (foley.MAKE, piece_sounds.HIT):
        for n, f in bank.items():
            for seed in range(7):
                x = f(seed); assert len(x) and np.isfinite(x).all() and 0.02 < np.abs(x).max() <= 1.6, (n, seed)
    for r in heard.RULES:
        x = heard.make({"sound": r[1], "dur": r[4] if len(r) > 4 else None}, 3); assert x is not None and len(x) and np.abs(x).max() > 0.02, r[1]


def test_cada_toma_grabada_dice_de_donde_sale():
    notice = (sfx_lib.DIR / "NOTICE.md").read_text(encoding="utf-8"); listed = set(re.findall(r"[a-z_0-9]+", " ".join(L.split("|")[1] for L in notice.split("\n") if L.startswith("|"))))
    files = {re.sub(r"_\d\d\.(?:flac|ogg)$", "", p.name) for p in sfx_lib.DIR.glob("*_[0-9][0-9].*")}
    assert files <= set(sfx_lib.NAMES) | {n for n in files if n.startswith("amb")}, files - set(sfx_lib.NAMES)
    assert not files - listed, files - listed
