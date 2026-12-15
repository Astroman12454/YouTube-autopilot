"""Pruebas independientes del canal para los experimentos y sus mediciones."""
from cutaway.engine import experiments as X


def test_test_only_requires_the_test_lane_even_for_manual_scripts():
    exp = {d: next(iter(spec["options"])) for d, spec in X.bank().items()}
    test_only = {d: o for d, spec in X.bank().items() for o, v in spec["options"].items() if v.get("test_only")}
    ep = {"format": "humor", "exp": {**exp, **test_only, "cast": "solo"}}
    errors = X.check(ep)
    for d in test_only:
        assert any(e.startswith(f"exp.{d} ") and "pruebas" in e for e in errors)
    assert not X.check({**ep, "lane": "test"})


def test_closeups_cannot_be_consecutive_even_across_scenes():
    face = {"cam": "face"}
    ep = {"scenes": [{"visual": {"beats": [{}, {}, face]}}, {"visual": {"beats": [face, {}, {}]}}]}
    assert X._look_errors(ep, {"camera": "closeup"})
    ep["scenes"][1]["visual"]["beats"].reverse()
    assert not X._look_errors(ep, {"camera": "closeup"})


def test_metrics_isolate_lanes_units_and_data_age(monkeypatch, tmp_path):
    from cutaway.engine import learn
    rows = {}
    eps = []
    for i, pct in enumerate([20, 40, 100, 0]):
        eid = str(i)
        eps.append({"episode_id": eid, "exp": {"opening": "mid_action"}})
        rows[eid] = {"id": eid, "prueba": i < 3, "published_at": "2026-12-11T12:00+01:00",
                     "stats": {"tiktok": {"avg_view_pct": pct, "views": 700, "measured_at": "2026-12-16",
                                          "data_at": "2026-12-11T22:00Z" if i == 2 else "2026-12-16"},
                               "youtube": {"views": 900, "measured_at": "2026-12-16"}}}
    monkeypatch.setattr(X, "_perf", lambda: rows)
    monkeypatch.setattr(X, "EP_DIR", tmp_path)
    monkeypatch.setattr(learn, "_features", lambda _: {"style": "3d"})
    assert X.scores(eps) == {"3": 1}
    assert X.scores(eps, "test") == {"0": 20 / 30, "1": 40 / 30}
    report = learn.report({"videos": list(rows.values())}, lane="test")
    assert set(report["by"]["style"]) == {"tiktok.views", "tiktok.avg_view_pct"}
    assert report["by"]["style"]["tiktok.avg_view_pct"][0]["median"] == 30


def test_reversible_pause_requires_three_results_and_respects_focus(monkeypatch):
    monkeypatch.setattr(X, "focus", lambda lane: {})
    st = X._stats([], {}, "main")
    bad, good = list(st["opening"])[:2]
    st["opening"][bad].update(score=0.3, scored=[0.3] * 2)
    st["opening"][good].update(score=1.5, scored=[1.5] * 3)
    assert bad in X._eligible(st, "main")[0]["opening"]
    st["opening"][bad]["scored"].append(0.3)
    assert bad in X._eligible(st, "main")[1]["opening"]
    monkeypatch.setattr(X, "focus", lambda lane: {"opening": bad})
    assert bad in X._eligible(st, "main")[0]["opening"]
