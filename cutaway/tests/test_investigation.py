"""Tercer estilo «investigación» (1-12-2026): validación y tiempos de beats."""
import copy
import json
from pathlib import Path

from cutaway.engine import timeline
from cutaway.engine.validate import validate, words
from cutaway.engine.run import narration_text, needs_webgl

FIX = Path(__file__).parent / "fixtures" / "inv_demo_mh370.json"


def _ep():
    return json.loads(FIX.read_text(encoding="utf-8"))


def test_demo_is_valid():
    assert validate(_ep()) == []


def test_transcript_must_come_from_claims():
    ep = _ep()
    ep["scenes"][1]["visual"]["beats"][1]["screen"]["lines"][0]["text"] = "Mayday, mayday, we are going down."
    assert any("transcripciones con fuente" in e for e in validate(ep))


def test_report_lines_must_come_from_claims():
    ep = _ep()
    ep["scenes"][3]["visual"]["beats"][2]["screen"]["lines"][0] = "The pilot did it on purpose."
    assert any("informe solo muestra texto con fuente" in e for e in validate(ep))


def test_unknown_set_and_framing_screen_rejected():
    ep = _ep()
    ep["scenes"][0]["visual"]["set"] = "submarine"
    ep["scenes"][5]["framing"] = True
    errs = validate(ep)
    assert any("set 'submarine'" in e for e in errs)
    assert any("framing" in e and "pruebas" in e for e in errs)


def test_style_needs_half_inv_scenes():
    ep = _ep()
    for s in ep["scenes"][:4]:
        s["visual"] = {"kind": "card", "style": "text", "text": "X"}
    assert any("style investigation" in e for e in validate(ep))


def test_beats_get_times_and_webgl_flag(tmp_path):
    ep = _ep()
    ws = words(narration_text(ep))
    tl = timeline.build(ep, timeline.proportional(ws, len(ws) / 3.0), 30)
    for s in tl["scenes"]:
        ats = [b["at"] for b in s["visual"]["beats"]]
        assert ats[0] == 0 and ats == sorted(ats)
    p = tmp_path / "props.json"
    p.write_text(json.dumps({"scenes": tl["scenes"]}))
    assert needs_webgl(p)
    p.write_text(json.dumps({"scenes": [{"visual": {"kind": "world"}}]}))
    assert not needs_webgl(p)
