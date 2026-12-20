"""Mejoras sacadas de repos externos (18-12-2026): formatos nuevos, pocos sitios, música más alta, sin subtítulos, color BT.709."""
import copy
import json
from pathlib import Path

from cutaway.engine import experiments, run

ROOT = Path(__file__).resolve().parents[2]
from cutaway.tests.refdata import ref
EP = json.loads(ref("2026-12-18-zaza-cooked-01-en.json").read_text())


def _with(**exp):
    ep = copy.deepcopy(EP)
    ep["exp"].update(exp)
    return ep


def test_places_few_counts_sets():
    errs = experiments.check(_with(places="few"))
    assert any("exp.places few" in e for e in errs)          # el de la zaza tiene 5 sitios
    assert not any("exp.places" in e for e in experiments.check(_with(places="many")))


def test_new_formats_checked():
    assert any("in_this_town" in e for e in experiments.check(_with(format="in_this_town")))
    assert any("invention_ladder" in e for e in experiments.check(_with(format="invention_ladder")))


def test_music_level_and_color():
    assert run.music_level(_with(mix="loud")) > run.music_level(_with(mix="quiet")) == run.MUSIC_LUFS
    assert "bt709" in run.BT709


def test_old_episodes_need_no_new_pieces():
    assert not any("exp.mix" in e or "exp.places" in e for e in experiments.check(EP))


def test_short_humor_renders_on_ones():
    from cutaway.engine import validate
    ups = validate.hook_upgrades(EP)                       # 50 palabras
    assert "smooth_30" in ups and "clay_depth" in ups
    long = copy.deepcopy(EP)
    long["scenes"][0]["narration"] += " word" * 20                # 70 palabras: desde el 20-12-2026 también va a 30 (tope 110)
    assert "smooth_30" in validate.hook_upgrades(long)
    long["scenes"][0]["narration"] += " word" * 60                # por encima del tope de 110
    assert "smooth_30" not in validate.hook_upgrades(long)
