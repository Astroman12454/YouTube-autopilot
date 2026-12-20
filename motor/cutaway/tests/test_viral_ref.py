"""Recreación de virales (20-12-2026): palabras y planos a ±25 % de la ficha desde el 21-12."""
from cutaway.engine import validate as v


def _ep(n_words: int, n_scenes: int, date: str = "2026-12-21") -> dict:
    per = max(1, n_words // n_scenes)
    return {"episode_id": f"{date}-x-01-en", "viral_ref": "ideas/virales/fake.md",
            "scenes": [{"narration": " ".join(["word"] * per), "visual": {}} for _ in range(n_scenes)]}


def test_viral_ref_checks_words_and_cuts(monkeypatch):
    monkeypatch.setattr(v, "viral_ref_target", lambda ep: {"words": 100, "shots": 10, "duration_s": 40, "wps": 2.5})
    errs: list[str] = []
    v._viral_ref_rules(_ep(100, 10), errs)
    assert errs == []
    errs = []
    v._viral_ref_rules(_ep(150, 20), errs)
    assert any("palabras" in e for e in errs) and any("planos" in e for e in errs)


def test_viral_ref_old_episodes_untouched(monkeypatch):
    monkeypatch.setattr(v, "viral_ref_target", lambda ep: {"words": 100, "shots": 10, "duration_s": 40, "wps": 2.5})
    errs: list[str] = []
    v._viral_ref_rules(_ep(200, 30, "2026-12-20"), errs)
    assert errs == []


def test_viral_ref_reads_real_sheet():
    import pytest
    from pathlib import Path
    if not (Path(__file__).resolve().parents[2] / "ideas/virales/2026-12-20-rocco-18-00-the-one-inch-burglary.json").exists():
        pytest.skip("las fichas viven en el repo de What If Earl")
    t = v.viral_ref_target({"viral_ref": "ideas/virales/2026-12-20-rocco-18-00-the-one-inch-burglary.md"})
    assert t and t["shots"] >= 10 and 100 < t["words"] < 250


def test_test_lane_shares_changes_beyond_opening():
    from cutaway.engine import experiments as e
    assert e.TEST_PRIORITY == ("opening", "captions", "camera")


def test_mocker_blocked_until_approved(tmp_path, monkeypatch):
    import json
    from cutaway.engine import validate as v, experiments as e
    assert "mocker" in v.FAMILY_PEOPLE and "laugh" in v.POSES_3D
    (tmp_path / "channel.json").write_text(json.dumps({"humor": {"catchphrases": {"mocker": "x", "mom": "y"}}}))
    monkeypatch.setattr(e, "ROOT", tmp_path)
    assert "mocker" not in e.catchphrases()   # sin aprobar no se ofrece como personaje fijo
    (tmp_path / "channel.json").write_text(json.dumps({"humor": {"mocker_approved": True, "catchphrases": {"mocker": "x"}}}))
    assert "mocker" in e.catchphrases()


def test_hero_plus_blocked_until_approved(monkeypatch):
    from cutaway.engine import validate as v
    monkeypatch.setattr(v, "_channel", lambda: {"humor": {}})
    ep = {"scenes": [{"id": "s1", "visual": {"bg": "toon_pixelworld", "beats": [{"graphic": {"type": "mascot", "who": "earl",
          "outfit": {"kind": "hero_plus", "c1": "#8a2ad6", "c2": "#ffd23a"}}}]}}]}
    errs: list[str] = []
    v._outfit_rules(ep, errs)
    assert any("hero_plus" in e for e in errs)


def test_testlane_recreates_viral_every_other_slot():
    from datetime import datetime
    from cutaway.engine import testlane as t
    sl = t.slots(datetime(2026, 12, 21).date())
    assert t.pick_viral(sl[1]) is None          # la 2.ª prueba del día: normal
    v = t.pick_viral(sl[0])
    if v:   # en el repo de Earl hay fichas
        assert v[0].startswith("ideas/virales/") and "RECREA" in t._viral_txt(*v)
