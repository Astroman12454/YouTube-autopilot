"""Avisos de NORMAS §18 (Luis, 25-12-2026): duración, algo que comentar y títulos que no son todos «POV:». No bloquean."""
from __future__ import annotations

from cutaway.engine import validate as V


def _ep(words: int, day: str = "2026-12-26", **kw) -> dict:
    return dict({"format": "humor", "episode_id": f"{day}-x-01-en", "title": "My Gym Won't Let Me Leave",
                 "scenes": [{"id": "s1", "narration": " ".join(["you"] * words), "visual": {"bg": "toon_gym", "beats": []}}]}, **kw)


def test_short_video_gets_length_advice():
    out = V._spread_advice(_ep(40, comment_hook="la cuenta del tique está mal"))
    assert len(out) == 1 and "40 palabras" in out[0] and "18.1" in out[0]
    assert V._spread_advice(_ep(120, comment_hook="x")) == []


def test_nothing_to_comment_gets_advice_and_each_hook_clears_it():
    assert any("comentarios" in x for x in V._spread_advice(_ep(120)))
    for kw in ({"easter_egg": "duck"}, {"comment_hook": "final discutible"}, {"exp": {"ending": "spot_it"}}, {"exp": {"ending": "cliffhanger"}}):
        assert not any("comentarios" in x for x in V._spread_advice(_ep(120, **kw)))


def test_pov_title_gets_advice():
    assert any("POV" in x for x in V._spread_advice(_ep(120, comment_hook="x", title="POV: You Lost Your Truck")))


def test_older_episodes_and_recreations_are_left_alone():
    assert V._spread_advice(_ep(40, day="2026-12-25")) == []
    assert not any("§18" in x for x in V.advice(_ep(40, viral_ref="ideas/virales/x.md")))
