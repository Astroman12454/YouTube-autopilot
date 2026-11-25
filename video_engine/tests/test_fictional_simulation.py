from copy import deepcopy
from pathlib import Path
import json
import pytest
from video_engine.validate import validate_storyboard, StoryboardError
from video_engine.fictional_simulation import audit, action_approved
from video_engine.preproduction_gate import requires_check

def example():
    return json.loads((Path(__file__).resolve().parents[2]/"storyboards/2026-11-25-what-if-best-friend-serial-killer-01-en.json").read_text())

def test_fiction_schema_and_scene_lock():
    sb=example()
    assert not audit(sb)
    validate_storyboard(sb)
    assert all(action_approved(sb,sc) for sc in sb["scenes"])
    assert requires_check(sb,"render3d")

def test_fiction_cannot_disguise_claims():
    sb=example()
    sb["claims"]=[{"claim_id":"fake","status":"verified_fact","text":"fake"}]
    with pytest.raises(StoryboardError):
        validate_storyboard(sb)

def test_fiction_exact_cue():
    sb=example()
    sb["scenes"][0]["fiction_beats"][0]["anchors"][0]["trigger"]="nonexistent phrase"
    assert audit(sb)
    assert not action_approved(sb,sb["scenes"][0])


def test_fiction_director_av3_off_delivers_authored_motion(monkeypatch):
    from video_engine.production_contract import prepare, verify_delivered_actions
    from video_engine.animation_director import direct
    monkeypatch.setenv("ORYNAX_KIT3D","on")
    sb, report=prepare(example(),strict=True)
    assert not report["blocking"], report["blocking"]
    durations={sc["scene_id"]:sc["duration_s"] for sc in sb["scenes"]}
    words={s["scene_id"]:[[i/3,w] for i,w in enumerate(s["text"].split())] for s in sb["narration"]["segments"]}
    sb,_=direct(sb,durations,words,"psycho",av3_on=False)
    assert not verify_delivered_actions(sb)["blocking"]
