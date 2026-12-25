"""Experimentos del humor (Luis, 14-12-2026): cada vídeo prueba una combinación distinta de piezas y se mide.
El banco no fuerza el dato real, la pregunta final ni la entrada de siempre; lo que dice cada opción se cumple de verdad."""
import copy
import json
from pathlib import Path

from cutaway.engine import experiments as X
from cutaway.engine.validate import validate
from cutaway.engine import release_rules

BASE = {
    "episode_id": "2026-12-20-test-humor-01-en", "title": "t", "style": "infographic", "part": 1, "parts": 1, "pillar": "comedy",
    "music": "pursuit", "format": "humor", "captions_style": "karaoke", "loop": False, "experiment": "prueba del banco de variables",
    "variety_exception": "test", "characters": [], "sources": [], "claims": [],
    "scenes": [],
}
G = {"type": "mascot", "who": "earl", "pose": "panic", "mood": "shock", "x": 0.5}


def _ep(lines: list[str], exp: dict, **kw) -> dict:
    e = copy.deepcopy(BASE)
    e["exp"] = exp
    for i, t in enumerate(lines):
        e["scenes"].append({"id": f"s{i+1}", "narration": t, "framing": True, "pace": "fast", "visual": {"kind": "info", "bg": "toon_carwash", "transition": "cut",
                            "beats": [{"head": "EARL", "graphic": G, "bg": "toon_carwash"}]}})
    e.update(kw)
    return e


EXP = {"opening": "mid_action", "format": "story", "ending": "twist", "fact": "none", "length": "short", "pov": "third",
       "joke": "escalation", "pace": "fast", "music": "pursuit", "topic": "tech", "title": "i_statement", "cast": "solo", "upgrade": "none", "camera": "normal", "frame": "none", "hud": "none", "captions": "karaoke", "mix": "quiet", "places": "many"}
SHORT = ["Earl is stuck inside the car wash.", "The brushes think his hat is a hood.", "Triple foam hits him in the face.",
         "Hot wax turns his mullet into chrome.", "His truck drives out without him, sparkling clean.", "Earl waves goodbye from the dryer."]


def _exp_errs(e):
    return [x for x in validate(e) if x.startswith("exp")]


def test_bank_is_complete():
    for d, spec in X.bank().items():
        assert spec["label"] and (len(spec["options"]) >= 3 or d == "upgrade" or spec.get("binary")), d   # upgrade la llena el taller nocturno
        for o, v in spec["options"].items():
            assert v.get("how"), f"{d}.{o}"
    assert all("words" in v for v in X.bank()["length"]["options"].values())


def test_humor_needs_an_experiment_from_the_cutoff():
    e = _ep(SHORT, EXP)
    del e["exp"]
    assert any("exp: falta" in x for x in validate(e))


def test_no_fact_no_question_and_short_is_allowed():
    errs = [x for x in validate(_ep(SHORT, EXP)) if not x.startswith(("variedad", "escenarios:"))]   # esas dependen de los vídeos anteriores
    assert errs == [], errs


def test_options_are_really_applied():
    assert any("fact none" in x for x in _exp_errs(_ep(SHORT[:-1] + ["Real fact: car washes are big business."], EXP)))
    assert any("ending question" in x for x in _exp_errs(_ep(SHORT, {**EXP, "ending": "question"})))
    assert any("ending twist" in x for x in _exp_errs(_ep(SHORT[:-1] + ["Would you do it?"], EXP)))
    assert any("pov second" in x for x in _exp_errs(_ep(SHORT, {**EXP, "pov": "second"})))
    assert any("length long" in x for x in _exp_errs(_ep(SHORT, {**EXP, "length": "long"})))
    assert any("opening pov" in x for x in _exp_errs(_ep(SHORT, {**EXP, "opening": "pov"})))
    assert any("ending loop" in x for x in _exp_errs(_ep(SHORT, {**EXP, "ending": "loop"})))
    assert any("music" in x for x in _exp_errs(_ep(SHORT, {**EXP, "music": "dread"})))
    assert any("no existe" in x for x in _exp_errs(_ep(SHORT, {**EXP, "opening": "nope"})))


def test_release_title_follows_the_title_option():
    e = _ep(SHORT, {**EXP, "title": "what_if"})
    rel = {"youtube": {"title": "I Got Washed Instead of My Truck"}}
    assert any("what_if" in x for x in X.check_release(e, rel))
    assert not X.check_release(e, {"youtube": {"title": "What If the Car Wash Washed You?"}})


def test_plan_gives_a_valid_combination():
    B = X.bank()
    for mode in ("explore", "exploit"):
        p = X.plan(mode, seed="t")
        assert set(p["exp"]) == set(B)
        for d, o in p["exp"].items():
            assert o in B[d]["options"]


def test_scores_are_relative_to_the_channel_median(monkeypatch):
    eps = [{"episode_id": f"e{i}", "exp": EXP, "format": "humor"} for i in range(3)]
    perf = {f"e{i}": {"id": f"e{i}", "published_at": "2026-12-14T19:00", "stats": {"youtube": {"views": v, "measured_at": "2026-12-16T19:00"}}}
            for i, v in enumerate((100, 200, 400))}
    monkeypatch.setattr(X, "_perf", lambda: perf)
    s = X.scores(eps)
    assert s == {"e0": 0.5, "e1": 1.0, "e2": 2.0}
    young = {k: {**v, "stats": {"youtube": {"views": 5, "measured_at": "2026-12-14T20:00"}}} for k, v in perf.items()}
    monkeypatch.setattr(X, "_perf", lambda: young)
    assert X.scores(eps) == {}   # menos de 24 h: no cuenta


def test_plan_never_picks_retired_options(monkeypatch):
    B = X.bank()
    for o in list(B["opening"]["options"])[1:]:
        B["opening"]["options"][o]["retired"] = True
    monkeypatch.setattr(X, "bank", lambda: B)
    keep = list(B["opening"]["options"])[0]
    for mode in ("explore", "exploit"):
        assert X.plan(mode, seed="r")["exp"]["opening"] == keep


def test_plan_tries_boosted_options_first(monkeypatch):
    monkeypatch.setattr(X, "_episodes", lambda: [])   # sin historial: en cuanto los episodios usan todas las «boost», ya no son las menos probadas
    B = X.bank()
    boosted = {o for o, v in B["topic"]["options"].items() if v.get("boost")}
    assert boosted and X.plan("explore", seed="b")["exp"]["topic"] in boosted


def test_channel_focus_fixes_the_option(monkeypatch):
    monkeypatch.setattr(X, "focus", lambda lane="main": {"topic": "us_satire"})
    for mode in ("explore", "exploit"):
        for seed in ("a", "b", "c"):
            assert X.plan(mode, seed=seed)["exp"]["topic"] == "us_satire"


def test_focus_ignores_unknown_options(monkeypatch):
    monkeypatch.setattr(X, "focus", lambda lane="main": {"topic": "does_not_exist"})
    assert X.plan("explore", seed="z")["exp"]["topic"] in X.bank()["topic"]["options"]


def test_spiral_format_and_new_music_exist():
    B = X.bank()
    assert "spiral" in B["format"]["options"] and {"club", "stadium"} <= set(B["music"]["options"])


def test_club_and_stadium_music_render(tmp_path):
    from video_engine import music
    for s in ("club", "stadium"):
        out = music.write_track(6, tmp_path / f"{s}.wav", s, [2, 4])
        assert out.stat().st_size > 6 * 44100 * 2


def test_extras_need_luis_approval_and_known_types(monkeypatch):
    import cutaway.engine.validate as V
    ep = copy.deepcopy(next(e for e in [json.loads(p.read_text()) for p in sorted((Path(__file__).resolve().parents[2] / "episodes").glob("2026-12-14-*-en.json"))] if e.get("format") == "humor"))
    b = ep["scenes"][1]["visual"]["beats"][0]; b["extras"] = ["tourist", "nobody"]
    monkeypatch.setattr(V, "_caricatures_ok", lambda: False)
    errs = " ".join(V.validate(ep))
    assert "visto bueno de Luis" in errs and "'nobody' no existe" in errs
    monkeypatch.setattr(V, "_caricatures_ok", lambda: True); b["extras"] = ["tourist", "fan:2e8b3a"]
    assert "extras" not in " ".join(V.validate(ep))


def test_test_only_options_stay_out_of_main_videos():
    B = X.bank()
    only = {(d, o) for d, s in B.items() for o, v in s["options"].items() if v.get("test_only")}
    assert ("camera", "closeup") in only and ("format", "pov_paranoia") in only
    for seed in "abcdefghij":
        p = X.plan("explore", seed=seed)["exp"]
        assert not any((d, o) in only for d, o in p.items())


def test_test_lane_uses_its_own_focus(monkeypatch):
    monkeypatch.setattr(X, "focus", lambda lane="main": {"topic": "us_satire"} if lane == "test" else {"topic": "us_satire", "format": "spiral"})
    # 25-12-2026: antes miraba que el formato variase entre semillas, pero con «un solo cambio por vídeo» el formato de las pruebas es
    # el del vídeo de prueba anterior mientras el cambio vaya al gancho, los subtítulos o la cámara: si ese era `spiral`, el test fallaba
    # según los datos del día y tumbaba `motor-sync`. Lo que hay que comprobar no depende de los datos: las pruebas no heredan el foco.
    for s in "abcdefgh":
        assert X.plan("explore", seed=s, lane="test")["why"]["format"] != "fijada por el canal"
        assert X.plan("explore", seed=s, lane="main")["why"]["format"] == "fijada por el canal"


def test_look_checks():
    ep = {"format": "humor", "frame": "rec", "captions_style": "word", "scenes": [{"visual": {"beats": [{"cam": "face"}, {}, {}, {"cam": "face"}, {}, {},
          {"graphic": {"type": "boss"}}, {"graphic": [{"type": "mascot"}, {"type": "scan"}]}]}}]}
    x = {"camera": "closeup", "frame": "rec", "hud": "game", "captions": "word"}
    assert X._look_errors(ep, x) == []
    x2 = {"camera": "normal", "frame": "none", "hud": "none", "captions": "karaoke"}
    assert len(X._look_errors(ep, x2)) == 4


def test_plan_changes_only_one_piece(monkeypatch):
    """Punto 5 (18-12-2026): un solo cambio por vídeo frente al anterior del mismo carril."""
    monkeypatch.setattr(X, "focus", lambda lane="main": {})
    for seed in "abcdef":
        p = X.plan(seed=seed)
        last = X._sample(None, "main")[0][-1]["exp"] if X._sample(None, "main")[0] else {}
        if last and p["mode"] == "explore":
            diff = [d for d in p["exp"] if last.get(d) in X._eligible(X.option_stats(), "main")[0][d] and p["exp"][d] != last.get(d)]
            assert diff == [p["changed"]]
        assert p["why"][p["changed"]] == "EL ÚNICO CAMBIO de este vídeo"


def test_one_change_pairs_measure_against_previous(monkeypatch):
    eps = [{"episode_id": "a", "exp": {"opening": "pov", "music": "x"}}, {"episode_id": "b", "exp": {"opening": "action_open", "music": "x"}},
           {"episode_id": "c", "exp": {"opening": "pov", "music": "y"}}]
    monkeypatch.setattr(X, "_sample", lambda e, lane: (eps, {"a": {"youtube.views": 100}, "b": {"youtube.views": 200}, "c": {"youtube.views": 100}}))
    pairs = X.one_change_pairs("main")
    assert pairs == {"opening": {"action_open": [2.0]}}   # c cambia dos piezas: no cuenta
