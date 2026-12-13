import json
from pathlib import Path

import pytest

from cutaway.engine import timeline
from cutaway.engine.validate import words
from cutaway.tests.refdata import ref  # episodios de referencia (motor común)

ROOT = Path(__file__).resolve().parents[2]
EP = json.loads(ref("2026-11-25-tham-luang-cave-01-en.json").read_text())


def _timed(ep, per=0.35):
    ws = words(" ".join(s["narration"] for s in ep["scenes"]))
    return [(i * per, i * per + per * 0.9, w) for i, w in enumerate(ws)]


def test_scenes_start_on_their_first_word_and_cover_everything():
    tl = timeline.build(EP, _timed(EP), 30)
    sc = tl["scenes"]
    assert sc[0]["start"] == 0
    for a, b in zip(sc, sc[1:]):
        assert a["start"] + a["frames"] == b["start"]
        assert b["words"][0]["s"] >= b["start"] - 1
    assert sc[-1]["start"] + sc[-1]["frames"] == tl["total_frames"]
    assert sum(len(s["words"]) for s in sc) == len(_timed(EP))


def test_min_scene_length_is_enforced():
    tl = timeline.build(EP, _timed(EP, per=0.05), 30)
    assert all(s["frames"] >= round(timeline.MIN_SCENE_S * 30) - 1 for s in tl["scenes"])


def test_word_count_mismatch_raises():
    with pytest.raises(ValueError):
        timeline.build(EP, _timed(EP)[:-3], 30)


def test_proportional_respects_duration_and_order():
    ws = words("One two three. Four, five six.")
    out = timeline.proportional(ws, 6.0)
    assert len(out) == 6 and out[0][0] == 0 and out[-1][1] <= 6.0
    assert all(a[0] < b[0] for a, b in zip(out, out[1:]))
