"""Pruebas automáticas (encargo de Luis, 14-12-2026): 13:00, 15:00 y 17:00 de Madrid, margen para el retraso de los crons,
la que llega tarde sale en cuanto esté, ideas de la nave sin repetir, Buffer gratis con sitio y guion filtrado por el validador."""
import json
from pathlib import Path
from datetime import date, datetime, timedelta

from cutaway.engine import testlane as T

CH = {"humor": {"slots": ["19:00", "21:30", "00:00"]}}
MAD = T.MADRID


import pytest


@pytest.fixture(autouse=True)
def _sin_tendencias_reales(monkeypatch):
    """Las premisas de tendencias del repo (las deja un bot cada día) no deben colarse en estas pruebas."""
    from cutaway.engine import trends
    monkeypatch.setattr(trends, "recent", lambda *a, **k: [])
    from cutaway.engine import testlane as _T
    monkeypatch.setattr(_T, "SERIE_DIR", Path("/nonexistent-serie"))
    monkeypatch.setattr(_T, "TEST_WRITER", "free")   # este archivo prueba el camino antiguo (IAs gratuitas); el de Claude: test_testlane_claude.py


def _now(h, m=0, d=15):
    return datetime(2026, 12, d, h, m, tzinfo=MAD)


def test_fixed_slots_13_15_17_and_never_on_main_videos():
    for d in (date(2026, 12, 14), date(2026, 6, 21)):
        ss = T.slots(d, CH)
        assert [f"{s:%H:%M}" for s in ss] == ["13:00", "15:00", "17:00"]
        assert all(abs(s - m) >= timedelta(minutes=75) for s in ss for m in T.main_slots(d, CH))
    assert [f"{s:%H:%M}" for s in T.slots(date(2026, 12, 14), {"humor": {"test_slots": ["12:30"]}})] == ["12:30"]


def _iso(h, d=15):
    return _now(h, d=d).isoformat()


def test_due_with_margin_late_and_rounds(monkeypatch, tmp_path):
    monkeypatch.setattr(T, "EP_DIR", tmp_path)
    monkeypatch.setattr(T, "STATE", tmp_path / "_testlane.json")
    monkeypatch.setattr(T, "channel", lambda: CH)
    assert T.due(_now(9, 30)) is None                      # 3 h 30 min antes: aún no
    assert T.due(_now(10, 15)) == _now(13)                 # 2 h 45 min antes: ya (los crons llegan tarde)
    assert T.due(_now(14, 30)) == _now(13)                 # la de las 13:00 va tarde: sale en cuanto esté
    assert T.due(_now(14, 40)) == _now(13)                 # justo hasta 1 h 40 min tarde
    assert T.due(_now(14, 50)) == _now(15)                 # 1 h 50 min tarde: caducada, toca la siguiente
    (tmp_path / "2026-12-15-x-01-en.json").write_text(json.dumps({"lane": "test", "test_slot": _iso(13)}))
    assert T.due(_now(12, 30)) == _now(15)                 # la de las 13:00 ya está hecha
    (tmp_path / "_testlane.json").write_text(json.dumps({"rounds": {_iso(15): T.MAX_ROUNDS}}))
    assert T.due(_now(12, 30)) is None and T.due(_now(14, 30)) == _now(17)   # la de las 15:00 se rindió (ya se avisó)


def test_timing_later_or_now():
    assert T.timing(_now(13), _now(11, 30)) == (88, "later")
    assert T.timing(_now(13), _now(12, 55)) == (0, "now")
    assert T.timing(_now(13), _now(14, 10)) == (0, "now")  # tarde: en cuanto esté, no mañana


def test_pick_idea_skips_used(monkeypatch, tmp_path):
    nave = tmp_path / "nave"; base = nave / "guiones" / "propuestos" / "mayday-atlas-humor"
    (base / "borradores" / "2026-12-13").mkdir(parents=True)
    (base / "borradores" / "2026-12-13" / "hoa.json").write_text(json.dumps({"title": "Earl's HOA fined his grass for being too tall", "episode": {}}))
    (base / "borradores" / "2026-12-13" / "used.json").write_text(json.dumps({"title": "Cart", "usado_por": "x", "episode": {}}))
    (base / "2026-12-14.json").write_text(json.dumps({"ideas": [{"title": "What if your toaster unionized?", "premise": "p"}]}))
    eps = tmp_path / "eps"; eps.mkdir()
    (eps / "2026-12-13-hoa-01-en.json").write_text(json.dumps({"case": "Earl's HOA fines his grass until they pave his lawn"}))
    monkeypatch.setattr(T, "EP_DIR", eps)
    monkeypatch.setenv("NAVE_DIR", str(nave))
    i = T.pick_idea({"humor": {}})
    assert i["key"] == "mayday-atlas-humor/2026-12-14.json#0" and "toaster" in i["title"]
    (eps / "2026-12-15-t-01-en.json").write_text(json.dumps({"idea": {"key": i["key"]}}))
    assert T.pick_idea({"humor": {}}) is None
    monkeypatch.delenv("NAVE_DIR")
    monkeypatch.setattr(T, "ROOT", tmp_path / "nada")
    assert T.pick_idea({"humor": {}}) is None             # sin nave: la IA elige la idea


def test_buffer_room_with_reserve(monkeypatch):
    monkeypatch.setattr(T, "channel", lambda: {"humor": {"buffer_limit": 10}})
    seq = iter([6, 5])
    monkeypatch.setattr(T, "registry_scheduled", lambda *a: next(seq))
    monkeypatch.setattr(T._time, "sleep", lambda s: None)
    ok, msg = T.wait_room(datetime.now(MAD) + timedelta(hours=2), key="k")
    assert ok and "5 programadas" in msg                    # 6 + 2 + 3 > 10 → espera; 5 + 2 + 3 = 10 → sí
    monkeypatch.setattr(T, "registry_scheduled", lambda *a: 9)
    ok, msg = T.wait_room(datetime.now(MAD) - T.LATE, key="k")
    assert not ok and "lleno" in msg
    assert not T.wait_room(datetime.now(MAD), key="")[0]   # sin clave no se programa


def test_write_keeps_the_plan_and_only_saves_valid(monkeypatch, tmp_path):
    bad = {"episode": {"episode_id": "2026-12-15-x-01-en", "format": "humor"}, "release": {}}
    monkeypatch.setattr(T, "ask", lambda *a, **k: (json.dumps(bad), "fake/m", {}))
    monkeypatch.setattr(T, "pick_idea", lambda: None)
    monkeypatch.setattr(T, "EP_DIR", tmp_path)
    (tmp_path / "releases").mkdir()
    try:
        T.write(datetime.fromisoformat("2026-12-15T13:00:00+01:00"))
        assert False, "un episodio inválido no se guarda"
    except SystemExit:
        pass
    assert not list(tmp_path.glob("20*.json"))


def test_write_failure_counts_a_round(monkeypatch, tmp_path):
    monkeypatch.setattr(T, "STATE", tmp_path / "_testlane.json")
    monkeypatch.setattr(T, "write", lambda slot: (_ for _ in ()).throw(SystemExit("sin guion")))
    monkeypatch.delenv("GITHUB_OUTPUT", raising=False)
    for _ in range(2):
        assert T.main(["write", "2026-12-15T13:00:00+01:00"]) == 0
    assert json.loads((tmp_path / "_testlane.json").read_text())["rounds"]["2026-12-15T13:00:00+01:00"] == 2


def test_gate_blocks_on_qa_and_review(monkeypatch, tmp_path):
    m = tmp_path / "m.json"; c = tmp_path / "c.jpg"
    m.write_text(json.dumps({"qa": {"passed": False, "problems": ["clipping"]}}))
    assert not T.gate("x", m, c, _now(13))["ok"]
    m.write_text(json.dumps({"qa": {"passed": True}}))
    assert "hoja de contacto" in T.gate("x", m, c, _now(13))["msg"]
    c.write_bytes(b"jpg")
    monkeypatch.setattr(T, "review", lambda e, p: (False, ["texto encima"]))
    assert "texto encima" in T.gate("x", m, c, _now(13))["msg"]


def test_rejected_video_is_fixed_automatically(monkeypatch, tmp_path):
    monkeypatch.setattr(T, "EP_DIR", tmp_path)
    monkeypatch.setattr(T, "STATE", tmp_path / "_testlane.json")
    monkeypatch.setattr(T, "channel", lambda: CH)
    (tmp_path / "releases").mkdir()
    ep = {"episode_id": "2026-12-15-cart-01-en", "lane": "test", "test_slot": _iso(13), "exp": {"length": "short"}, "idea": {"key": "k", "title": "t"}}
    (tmp_path / "2026-12-15-cart-01-en.json").write_text(json.dumps(ep))
    assert T.due(_now(11)) == _now(15) or T.due(_now(11)) is None   # con su vídeo vivo, la de las 13:00 no se repite
    r = T.fail(_now(13), "2026-12-15-cart-01-en", "revisión visual: texts overlap", now=_now(11))
    assert r == {"action": "rewrite", "giveup": False}
    assert T.due(_now(11)) == _now(13)                       # vuelve a tocar: se arregla
    fx = T._last_fail(_now(13))
    assert fx["ep"]["idea"]["key"] == "k" and "overlap" in fx["why"]
    assert "texts overlap" in T.fix_prompt(_now(13), {"exp": {}}, fx)
    for n in (2, 3):
        (tmp_path / f"2026-12-15-cart-r{n}-01-en.json").write_text(json.dumps({**ep, "episode_id": f"x{n}"}))
        r = T.fail(_now(13), f"2026-12-15-cart-r{n}-01-en", "QA NO superado", now=_now(11))
    assert r["giveup"] and T.due(_now(11)) != _now(13)        # 3 vídeos rechazados: se da por perdida y se avisa
    assert T.fail(_now(15), "x", "QA", now=_now(16, 50))["giveup"]   # sin tiempo para arreglarla


def test_buffer_failure_only_republishes(monkeypatch, tmp_path):
    monkeypatch.setattr(T, "STATE", tmp_path / "_testlane.json")
    why = "Buffer no la programó en Instagram y TikTok"
    assert T.fail(_now(13), "e", why, now=_now(12))["action"] == "republish"
    assert T.fail(_now(13), "e", why, now=_now(12))["action"] == "republish"
    assert T.fail(_now(13), "e", why, now=_now(12)) == {"action": "none", "giveup": True}
    assert T.fail(_now(15), "e", "Buffer lleno (9 programadas de 10) hasta que caducó el hueco", now=_now(16))["giveup"]


def test_kit_places_registered_and_described():
    """Kit de escenarios (Luis, 14-12-2026): cada sitio del catálogo existe como fondo y la IA de las pruebas lo ve con su descripción."""
    spec = json.loads((T.ROOT / "cutaway" / "spec.json").read_text(encoding="utf-8"))
    kit = T._kit_places()
    assert len(kit) >= 60
    assert all(k in spec["info_backgrounds"] for k in kit)
    txt = T._sets_text()
    assert "toon_classroom" in txt and "school classroom" in txt


def test_test_videos_do_not_break_variety_of_real_ones(monkeypatch, tmp_path):
    """14-12-2026: dos pruebas seguidas (y su arreglo) dejaban inválidos los episodios de verdad por «3 seguidos del mismo estilo»."""
    from cutaway.engine import validate as V
    root = tmp_path / "episodes"; root.mkdir()
    for i in range(3):
        (root / f"2026-12-14-t{i}-01-en.json").write_text(json.dumps({"lane": "test", "style": "infographic", "pillar": "comedy"}))
    real = Path(V.__file__).resolve()
    monkeypatch.setattr(V, "Path", lambda *a: tmp_path / "x" / "y" / "z.py" if a and str(a[0]) == str(real) else Path(*a))
    assert V.previous_videos("2026-12-15-real-01-en") == []


def test_autofix_camera_and_review_is_not_too_strict():
    ep = {"scenes": [{"visual": {"beats": [{"cam": "push"}, {"cam": "crash", "insert": "tip"}]}}], "experiment": "x" * 10}
    T.autofix(ep, {})
    assert [b["cam"] for b in ep["scenes"][0]["visual"]["beats"]] == ["orbit", "crash"]
    assert "normal" in T.REVIEW and "summaries" in T.REVIEW and "cartoon arms" in T.REVIEW


def test_pick_idea_prefers_focus_file(monkeypatch, tmp_path):
    nave = tmp_path / "nave"; base = nave / "guiones" / "propuestos" / "mayday-atlas-humor"
    (base / "borradores" / "2026-12-13").mkdir(parents=True)
    (base / "borradores" / "2026-12-13" / "d.json").write_text(json.dumps({"title": "A draft about a toaster", "episode": {}}))
    (base / "foco-us_satire.json").write_text(json.dumps({"ideas": [{"title": "What if you woke up at Coachella?", "premise": "p"}]}))
    eps = tmp_path / "eps"; eps.mkdir()
    monkeypatch.setattr(T, "EP_DIR", eps)
    monkeypatch.setenv("NAVE_DIR", str(nave))
    monkeypatch.setattr(T, "_focus", lambda: {"topic": "us_satire"})
    assert "Coachella" in T.pick_idea({"humor": {}})["title"]
    monkeypatch.setattr(T, "_focus", lambda: {})
    assert "toaster" in T.pick_idea({"humor": {}})["title"]


def test_pick_idea_skips_ideas_waiting_for_new_sets(monkeypatch, tmp_path):
    nave = tmp_path / "nave"; base = nave / "guiones" / "propuestos" / "mayday-atlas-humor"
    base.mkdir(parents=True)
    (base / "foco-us_satire.json").write_text(json.dumps({"ideas": [
        {"title": "What if you went to a NASCAR race?", "premise": "p", "ready": False, "sets_nuevos": ["speedway"]},
        {"title": "What if you went to the DMV?", "premise": "p", "ready": True, "sets": ["toon_dmv"]}]}))
    eps = tmp_path / "eps"; eps.mkdir()
    monkeypatch.setattr(T, "EP_DIR", eps)
    monkeypatch.setenv("NAVE_DIR", str(nave))
    monkeypatch.setattr(T, "_focus", lambda: {"topic": "us_satire"})
    i = T.pick_idea({"humor": {}})
    assert "DMV" in i["title"] and i["sets"] == ["toon_dmv"]


def test_autofix_applies_plan_fields_without_touching_the_script():
    sc = lambda: {"narration": "x", "visual": {"beats": [{"cam": "face"}, {}, {}]}}
    ep = {"episode_id": "2026-12-16-a-01-en", "exp": {"pace": "build", "music": "club", "captions": "word", "frame": "rec", "camera": "closeup"},
          "scenes": [sc() for _ in range(4)], "music": "dread", "captions_style": "karaoke"}
    T.autofix(ep, {})
    assert [s.get("pace") for s in ep["scenes"]] == [None, None, "fast", "fast"]
    assert ep["music"] == "club" and ep["captions_style"] == "word" and ep["frame"] == "rec"
    assert sum(b.get("cam") == "face" for s in ep["scenes"] for b in s["visual"]["beats"]) == 4   # 12 beats → máx. 4
    assert all(s["narration"] == "x" for s in ep["scenes"])


def test_autofix_drops_repeated_second_headline_line():
    ep = {"exp": {}, "scenes": [{"visual": {"beats": [{"head": "WHAT IF", "hi": "WHAT IF"}, {"head": "UNPAID CHEESE", "hi": "CHEESE"}, {"head": "AGE 25", "hi": "PATIO LIFE"}]}}]}
    T.autofix(ep, {})
    bs = ep["scenes"][0]["visual"]["beats"]
    assert "hi" not in bs[0] and "hi" not in bs[1] and bs[2]["hi"] == "PATIO LIFE"


def test_pick_idea_serie_first(monkeypatch, tmp_path):
    """Serie que pide Luis (ideas/serie) va antes que tendencias y nave."""
    from cutaway.engine import testlane as T
    d = tmp_path / "serie"; d.mkdir()
    (d / "a.json").write_text(json.dumps({"ideas": [{"title": "POV: glowing gumball", "premise": "x"}]}), encoding="utf-8")
    monkeypatch.setattr(T, "SERIE_DIR", d)
    monkeypatch.setattr(T, "nave_dir", lambda: tmp_path)
    monkeypatch.setattr(T, "_used", lambda: (set(), set()))
    assert T.pick_idea({"humor": {}})["key"] == "serie/a.json#0"


def test_registry_scheduled_counts_only_pending_buffer_posts(monkeypatch, tmp_path):
    """Sin llamar a Buffer: una por red de cada «scheduled» que aún no salió; YouTube directo y lo ya pasado no cuentan."""
    now = datetime(2026, 12, 21, 12, 0, tzinfo=T.timezone.utc)
    eps = [
        {"id": "a", "status": "scheduled", "published": {"networks": ["instagram", "tiktok", "youtube"], "youtube_via": "buffer", "due_at": "2026-12-21T18:00:00.000Z"}},
        {"id": "b", "status": "scheduled", "published": {"networks": ["instagram", "tiktok", "youtube"], "youtube_via": "direct", "due_at": "2026-12-21T20:00:00.000Z"}},
        {"id": "c", "status": "scheduled", "published": {"networks": ["instagram", "tiktok"], "due_at": "2026-12-21T09:00:00.000Z"}},
        {"id": "d", "status": "published", "published": {"networks": ["instagram"], "due_at": "2026-12-21T23:00:00.000Z"}},
    ]
    (tmp_path / "_produced.json").write_text(json.dumps({"episodes": eps}))
    monkeypatch.setattr(T, "EP_DIR", tmp_path)
    assert T.registry_scheduled(now) == 3 + 2
