"""Aviso (no bloquea) de demasiada cámara en movimiento (B4, 21-12-2026; `viral_gap`: virales 50 % de planos quietos, nosotros 3 %)."""
from __future__ import annotations

from pathlib import Path

from cutaway.engine import validate as V


def _ep(cams: list[str | None], **kw) -> dict:
    beats = [dict({"head": f"H{i}"}, **({"cam": c} if c else {})) for i, c in enumerate(cams)]
    return dict({"format": "humor", "scenes": [{"id": "s1", "visual": {"bg": "toon_office", "beats": beats}}]}, **kw)


def test_all_beats_with_camera_gets_advice_with_how_many_to_drop():
    out = V.advice(_ep(["orbit"] * 10))
    assert len(out) == 1 and "10 de 10" in out[0] and "4 beat(s)" in out[0]


def test_half_still_is_fine_and_so_is_the_limit():
    assert V.advice(_ep(["orbit", None] * 5)) == []
    assert V.advice(_ep(["orbit"] * 6 + [None] * 4)) == []          # 60 % justo: sin aviso
    assert V.advice(_ep(["orbit"] * 7 + [None] * 3))


def test_recreations_other_formats_and_tiny_scripts_are_left_alone():
    assert V.advice(_ep(["orbit"] * 10, viral_ref="ideas/virales/x.md")) == []   # copian la cámara de su ficha
    assert V.advice(dict(_ep(["orbit"] * 10), format="case")) == []
    assert V.advice(_ep(["orbit"] * 3)) == []


def test_it_points_first_at_beats_where_the_action_already_moves():
    ep = _ep(["orbit"] * 10)
    beats = ep["scenes"][0]["visual"]["beats"]
    beats[7]["graphic"] = [{"type": "mascot", "pose": "run"}]
    beats[8]["stage"] = "wedding"
    beats[9]["cam"], beats[9]["drop"] = "whip", "boxes"             # el único latigazo no se propone
    msg = V.advice(ep)[0]
    tail = msg.split("plano:")[1]
    assert tail.strip().startswith("s1 beat 7, s1 beat 8") and "beat 9" not in tail


def test_only_3d_beats_count():
    ep = _ep(["orbit"] * 4)
    ep["scenes"].append({"id": "s2", "visual": {"bg": "card", "beats": [{"head": "A"}] * 6}})
    assert V.advice(ep)                                             # los 6 beats 2D no diluyen el 100 % del 3D


def test_advice_never_blocks_and_reaches_the_preview_and_the_test_prompt():
    root = Path(V.__file__).resolve().parent
    assert "advice(ep)" in (root / "review.py").read_text(encoding="utf-8")       # sale como aviso en la vista previa
    assert "advice" not in V.validate.__code__.co_names                           # validate() no lo llama: no bloquea
    src = (root / "testlane.py").read_text(encoding="utf-8")
    assert "QUIETA" in src and "60 %" in src                                      # las pruebas automáticas lo piden en el guion
