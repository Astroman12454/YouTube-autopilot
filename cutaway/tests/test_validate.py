import copy
import json
from pathlib import Path

import pytest

from cutaway.engine.validate import validate

ROOT = Path(__file__).resolve().parents[2]
EPISODES = sorted(p for p in (ROOT / "cutaway" / "tests" / "fixtures" / "reference").glob("*.json") if not p.name.startswith("_"))
BASE = json.loads((ROOT / "cutaway" / "tests" / "fixtures" / "reference" / "2026-11-25-tham-luang-cave-01-en.json").read_text())


@pytest.mark.parametrize("path", EPISODES, ids=lambda p: p.stem)
def test_every_episode_in_repo_is_valid(path):
    assert validate(json.loads(path.read_text(encoding="utf-8"))) == []


def _bad(mut):
    ep = copy.deepcopy(BASE)
    mut(ep)
    return validate(ep)


def test_unknown_pose_is_rejected():
    errs = _bad(lambda e: e["scenes"][0]["visual"]["actors"][0].update(pose="moonwalk"))
    assert any("pose 'moonwalk'" in x for x in errs)


def test_unknown_character_and_missing_claim():
    errs = _bad(lambda e: (e["scenes"][0]["visual"]["actors"][0].update(character="ghost"), e["scenes"][1].update(claim_ids=["zz"])))
    assert any("ghost" in x for x in errs) and any("'zz' no existe" in x for x in errs)


def test_scene_without_claims_needs_framing_flag():
    errs = _bad(lambda e: e["scenes"][1].update(claim_ids=[]))
    assert any("sin claim_ids" in x for x in errs)


def test_long_hook_and_bad_id():
    errs = _bad(lambda e: (e["scenes"][0].update(narration=" ".join(["word"] * 30)), e.update(episode_id="Bad ID")))
    assert any("gancho" in x for x in errs) and any("episode_id" in x for x in errs)


def test_point_out_of_world_and_bad_tunnel_ref():
    errs = _bad(lambda e: (e["scenes"][0]["visual"]["tunnels"][0]["points"].append([4, 4]),
                           e["scenes"][0]["visual"]["actors"][0].update(on_tunnel=7)))
    assert any("fuera del mundo" in x for x in errs) and any("on_tunnel=7" in x for x in errs)


def test_sources_must_be_https_and_claims_sourced():
    errs = _bad(lambda e: (e["sources"][0].update(url="http://x"), e["claims"][0].update(source_ids=["nope"])))
    assert any("https" in x for x in errs) and any("source_ids" in x for x in errs)


def test_dash_tokens_are_rejected():
    errs = _bad(lambda e: e["scenes"][2].update(narration="They entered the cave — after practice that day."))
    assert any("tokens sin letras" in x for x in errs)


def test_ink_look_banned_for_new_episodes():
    """Luis, 3-12-2026: el acabado de papel con líneas queda fatal."""
    import json
    from pathlib import Path
    from cutaway.engine.validate import validate
    ep = json.loads((Path(__file__).resolve().parent / "fixtures" / "reference" / "2026-12-03-juliane-koepcke-01-en.json").read_text())
    ep["look"] = "ink"
    assert any("ink" in e for e in validate(ep))
