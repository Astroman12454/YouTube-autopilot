"""Carril de prueba (14-12-2026): horario de luz en EE. UU., huecos sin pisar los vídeos de verdad, y guion filtrado por el validador."""
import json
from datetime import date, datetime, timedelta

from cutaway.engine import testlane as T

CH = {"humor": {"slots": ["19:00", "21:30", "00:00"]}}


def test_window_december_and_june():
    a, b = T.window(date(2026, 12, 14))
    assert (a.hour, b.hour) in ((12, 1), (13, 1)) and abs((a.replace(hour=13, minute=0) - a).total_seconds()) < 3600
    a, b = T.window(date(2026, 6, 21))
    assert a.hour == 10 and b.hour in (5, 6)   # verano: amanece antes y anochece más tarde


def test_slots_never_clash_with_main_videos():
    for d in (date(2026, 12, 14), date(2026, 6, 21), date(2026, 3, 20)):
        ss = T.slots(d, CH)
        mains = T.main_slots(d, CH)
        a, b = T.window(d)
        assert ss and all(a <= s <= b for s in ss)
        assert all(abs(s - m) >= T.GAP_MAIN for s in ss for m in mains)
        assert all(y - x >= timedelta(minutes=90) for x, y in zip(ss, ss[1:]))
    assert [f"{s:%H:%M}" for s in T.slots(date(2026, 12, 14), CH)] == ["13:00", "15:00", "17:00", "01:30"]


def test_write_keeps_the_plan_and_only_saves_valid(monkeypatch, tmp_path):
    from cutaway.engine import free_ai
    bad = {"episode": {"episode_id": "2026-12-15-x-01-en", "format": "humor"}, "release": {}}
    monkeypatch.setattr(free_ai, "preguntar", lambda *a, **k: (json.dumps(bad), "fake/m", {}))
    monkeypatch.setattr(T, "EP_DIR", tmp_path)
    (tmp_path / "releases").mkdir()
    try:
        T.write(datetime.fromisoformat("2026-12-15T13:00:00+01:00"))
        assert False, "un episodio inválido no se guarda"
    except SystemExit:
        pass
    assert not list(tmp_path.glob("20*.json"))
