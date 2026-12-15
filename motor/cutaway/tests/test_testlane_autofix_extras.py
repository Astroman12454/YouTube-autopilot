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


def test_ai_errors_short_and_busy():
    t = ("Todas fallaron — gemini: a: HTTP 429: {  \"error\": { \"code\": 429 } } | b: HTTP 503: { x } "
         "|| groq: HTTP 401: {y}")
    s = testlane._short_ai_errors(t)
    assert "{" not in s and "groq: HTTP 401" in s and "b: HTTP 503" in s
    assert testlane._ai_busy(t)
    assert not testlane._ai_busy("gemini: a: HTTP 429: {x} || groq: HTTP 429: {y}")
