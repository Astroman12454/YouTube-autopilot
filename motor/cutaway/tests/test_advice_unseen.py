"""Aviso (no bloquea) de acción narrada que ningún beat enseña (B5, 21-12-2026: «lo que se narra se ve», verbos de la vida diaria).

Medido el 21-12 en los 16 guiones de humor del 18 al 21-12: 21 avisos; lo más repetido, «wake up» sin nadie tumbado ni levantándose
(5) y «grab/steal» sin el gesto de coger (5)."""
from __future__ import annotations

import json
from pathlib import Path

from cutaway.engine import validate as V


def _ep(narration: str, *beats: dict, bg: str = "toon_office", **kw) -> dict:
    return dict({"format": "humor", "scenes": [{"id": "s1", "narration": narration, "visual": {"bg": bg, "beats": list(beats) or [{"head": "H"}]}}]}, **kw)


def _m(**kw) -> dict:
    return {"head": "H", "graphic": [dict({"type": "mascot", "who": "earl"}, **kw)]}


def _unseen(ep: dict) -> list[str]:
    return [x for x in V.advice(ep) if "se narra" in x]


def test_a_narrated_action_nobody_does_gets_advice_with_the_fix():
    out = _unseen(_ep("You wake up in Canada.", _m(pose="talk")))
    assert len(out) == 1 and "wake up" in out[0] and '"pose": "lie"' in out[0] and "s1" in out[0]


def test_the_pose_a_beat_field_or_a_stage_shows_it():
    assert _unseen(_ep("You wake up in Canada.", _m(pose="talk"), _m(pose="lie"))) == []          # cualquier beat de la escena
    assert _unseen(_ep("Your mom calls you nine times.", {"head": "H", "call": "MOM"})) == []       # rótulo de llamada
    assert _unseen(_ep("You run to the exit.", _m(pose="stand", path=[[0.2, 1], [0.8, 3]]))) == []  # recorrido
    assert _unseen(_ep("You eat the glowing thing.", {"head": "H", "stage": "powerup:eat"})) == []  # acción montada
    assert _unseen(_ep("You cry in the parking lot.", _m(pose="stand", mood="cry"))) == []
    assert _unseen(_ep("You dance all night.", _m(pose="stand")))                                   # de pie no es bailar


def test_graphic_can_be_one_dict_and_figurative_uses_are_skipped():
    assert _unseen(_ep("You scream at the fridge.", {"head": "H", "graphic": {"type": "mascot", "pose": "scream"}})) == []
    for text in ("You run out of money.", "You fall in love with a toaster.", "You run a small business.", "They called it a miracle."):
        assert _unseen(_ep(text, _m(pose="talk"))) == [], text


def test_only_3d_scenes_and_never_more_than_the_cap():
    assert _unseen(_ep("You jump and scream.", _m(pose="talk"), bg="card")) == []
    ep = _ep("x", _m(pose="talk"))
    ep["scenes"] = [{"id": f"s{i}", "narration": "You jump over it.", "visual": {"bg": "toon_office", "beats": [_m(pose="talk")]}} for i in range(9)]
    out = V.advice(ep)
    assert len(out) == V.UNSEEN_MAX + 1 and "5 acción(es)" in out[-1]


def test_recreations_get_it_too_but_not_the_camera_advice():
    ep = _ep("You jump over it.", *[dict(_m(pose="talk"), cam="orbit") for _ in range(6)], viral_ref="ideas/virales/x.md")
    out = V.advice(ep)
    assert len(out) == 1 and "saltar" in out[0]


def test_every_fix_names_something_the_engine_has_and_it_never_blocks():
    for name, pat, poses, bkeys, mkeys, stages, fix in V._SEEN:
        assert set(stages) <= set(V.STAGES), name
        for p in __import__("re").findall(r'"pose": "(\w+)"', fix):
            assert p in V.POSES_3D and p in poses, (name, p)
    assert "advice" not in V.validate.__code__.co_names


def test_the_camera_advice_reads_the_real_field():
    """Fallo del 21-12: `_beat_moves_alone` leía `graphics`; los guiones escriben `graphic` y no veía las poses de movimiento."""
    eps = sorted(Path(V.__file__).resolve().parents[2].glob("episodes/2026-12-2*.json"))
    ep = json.loads(eps[-1].read_text(encoding="utf-8"))
    beats = [b for s in ep["scenes"] for b in s["visual"].get("beats", [])]
    assert any("graphic" in b for b in beats) and not any("graphics" in b for b in beats)
    assert V._beat_moves_alone({"graphic": [{"type": "mascot", "pose": "run"}]}) and V._beat_moves_alone({"graphic": {"type": "mascot", "take": "flat"}})
