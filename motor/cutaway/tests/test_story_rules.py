"""Tres reglas de historia (Luis, 1-12-2026), obligatorias desde los episodios del 2-12-2026."""
import copy
import json
from pathlib import Path

from cutaway.engine.validate import validate
from cutaway.tests.refdata import ref  # episodios de referencia (motor común)

EP = ref("2026-12-01-edmund-fitzgerald-01-en.json")


def _base():
    ep = json.loads(EP.read_text(encoding="utf-8"))
    ep["episode_id"] = "2026-12-02-rules-test-01-en"
    return ep


def _good():
    ep = _base()
    s = ep["scenes"]
    s[0]["narration"] = "Captain McSorley had twenty nine men on Lake Superior. But not one of them called for help."
    s[1]["narration"] = ("One detail still splits the experts. The Edmund Fitzgerald was a seven hundred twenty nine foot freighter. "
                         "That evening, waves around her reached twenty five feet.")
    s[6]["narration"] = "Captain McSorley and his crew never answered. What do you think sank the Edmund Fitzgerald?"
    ep["protagonist"] = {"name": "Captain McSorley", "goal": "bring the Fitzgerald and her 28 men home through the storm"}
    ep["promise"] = {"line": "One detail still splits the experts.", "payoff": "s6"}
    return ep


def _rule_errs(ep):
    return [e for e in validate(ep) if e.startswith("regla")]


def test_old_episodes_are_exempt():
    assert _rule_errs(json.loads(EP.read_text(encoding="utf-8"))) == []


def test_compliant_episode_passes():
    assert _rule_errs(_good()) == []


def test_missing_protagonist_and_promise():
    errs = _rule_errs(_base())
    assert any("regla 2: falta protagonist" in e for e in errs)
    assert any("regla 3: falta promise" in e for e in errs)


def test_protagonist_must_be_introduced_early():
    ep = _good()
    ep["protagonist"]["name"] = "Dennis Hale"
    assert any("2 primeras escenas" in e for e in _rule_errs(ep))


def test_answer_must_wait_until_the_end():
    ep = _good()
    ep["promise"]["payoff"] = "s4"
    errs = _rule_errs(ep)
    assert any("2 últimas escenas" in e for e in errs)
    ep = _good()
    ep["scenes"][2]["claim_ids"] = ["c4", "c7", "c8", "c9"]   # la respuesta ya se dio antes
    assert any("dato nuevo" in e for e in _rule_errs(ep))


def test_first_seconds_need_action():
    ep = _good()
    v = ep["scenes"][0]["visual"]
    v["alert"] = False; v["sky"] = "night"
    for b in v["beats"]:
        b.pop("flash", None)
    assert any("regla 1" in e for e in _rule_errs(ep))
