import pytest
from cutaway.engine import visual_cost as cost


def shot():
    return dict(width=1080, height=1920, fps=30, total_frames=100, upgrades=["rim_light", "clay_depth"],
                scenes=[dict(start=0,frames=100,visual=dict(bg="toon_coffee"))])


def test_only_one_change_and_alternating_order(monkeypatch):
    calls = []

    def measure(variant, browser):
        assert browser == "local"
        assert variant == {**shot(), "upgrades": variant["upgrades"]}
        calls.append(variant["upgrades"])
        return len(calls)

    monkeypatch.setattr(cost, "measure", measure)
    p = shot()
    r = cost.compare(p, "local", "clay_depth", 2)
    a, b = ["rim_light"], ["rim_light","clay_depth"]
    assert calls == [a,b,b,a] and r["medianas_s"] == {"base": 2.5, "clay_depth": 2.5}
    assert p == shot()
    for change in [{"total_frames":60},{"width":720},{"fps":15},{"upgrades":["hook_freeze"]}]:
        with pytest.raises(ValueError):
            cost.compare({**p,**change}, "local", "hook_30", 1)
    assert len(calls) == 4


def test_rejects_an_incomplete_sequence(monkeypatch):
    def missing(cmd, **kwargs):
        assert "--frames=0-59" in cmd and "--concurrency=1" in cmd and "--gl=swangle" in cmd
        assert "--jpeg-quality=92" in cmd and "--browser-executable=chrome" in cmd
    monkeypatch.setattr(cost.subprocess, "run", missing)
    with pytest.raises(ValueError,match="60 fotogramas"):
        cost.measure(shot(), "chrome")
