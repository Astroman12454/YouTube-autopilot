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
