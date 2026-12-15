"""15-12-2026 (Rocco 17:00): extras sin aprobación del canal y banda de palabras mal elegida no deben tumbar la ronda."""
from cutaway.engine import testlane, experiments


def _ep(words, extras=True):
    b = {"head": "HI", "extras": ["tourist"]} if extras else {"head": "HI"}
    return {"episode_id": "2026-12-15-x-01-en", "exp": {"length": "short"},
            "scenes": [{"narration": " ".join(["word"] * words), "visual": {"beats": [b]}}]}


def test_length_follows_script(monkeypatch):
    monkeypatch.setattr("cutaway.engine.validate._caricatures_ok", lambda: True)
    opts = experiments.bank()["length"]["options"]
    lo, hi = opts["short"]["words"]
    n = opts["medium"]["words"][0] + 2   # cae en otra banda → se apunta la que tiene de verdad
    ep = _ep(n)
    testlane.autofix(ep, {})
    assert ep["exp"]["length"] == "medium"
    ep = _ep(lo + 1)
    testlane.autofix(ep, {})
    assert ep["exp"]["length"] == "short"


def test_extras_dropped_without_approval(monkeypatch):
    monkeypatch.setattr("cutaway.engine.validate._caricatures_ok", lambda: False)
    ep = _ep(40)
    testlane.autofix(ep, {})
    assert "extras" not in ep["scenes"][0]["visual"]["beats"][0]
    monkeypatch.setattr("cutaway.engine.validate._caricatures_ok", lambda: True)
    ep = _ep(40)
    testlane.autofix(ep, {})
    assert ep["scenes"][0]["visual"]["beats"][0]["extras"] == ["tourist"]
