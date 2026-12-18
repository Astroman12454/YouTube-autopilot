"""Mejora punch_sfx (punto 6, 18-12-2026): efecto de dibujos en la palabra del remate según el gesto."""
import json

import numpy as np

from cutaway.engine import sfx, stings


def _scenes():
    def sc(i, pose, hi, word_at):
        return {"start": i * 90, "frames": 90, "words": [{"w": hi.split()[-1].lower(), "s": i * 90 + word_at}],
                "visual": {"kind": "info", "beats": [{"at": 0, "hi": hi, "graphic": {"type": "mascot", "who": "earl", "pose": pose}}]}}
    return [sc(0, "panic", "SWAT TEAM", 30), sc(1, "facepalm", "WRONG HOUSE", 40), sc(2, "cheer", "FREE PIZZA", 20)]


def test_sting_follows_pose_and_last_line_is_rimshot():
    buf = np.zeros((int(10 * sfx.SR), 2))
    got = stings.place(buf, _scenes(), 30)
    assert [n for _, n in got] == ["honk", "slide_down", "rimshot"]
    assert got[0][0] == 1.0 and np.abs(buf).max() > 0


def test_spacing_and_quiet():
    sc = _scenes(); sc[1]["words"][0]["s"] = 31   # 1 fotograma después del anterior: no se pisa
    sc[1]["start"] = 0; sc[1]["visual"]["beats"][0]["at"] = 0.9
    got = stings.place(np.zeros((int(10 * sfx.SR), 2)), sc, 30)
    assert all(b - a >= 2.0 for (a, _), (b, _) in zip(got, got[1:]))
    for f in (stings.honk, stings.scratch, stings.slide_down, stings.ding, stings.boing, stings.rimshot):
        x = f(3)
        assert 0.1 < np.abs(x).max() <= 1.2 and len(x) < 1.5 * sfx.SR


def test_registered_as_upgrade():
    from pathlib import Path
    root = Path(__file__).resolve().parents[1]
    assert "punch_sfx" in json.loads((root / "spec.json").read_text())["upgrades"]
    assert json.loads((root / "experiments.json").read_text())["dims"]["upgrade"]["options"]["punch_sfx"]["boost"]
    assert '"punch_sfx" in (ep.get("upgrades") or [])' in (root / "engine/run.py").read_text()
