"""Budget-safe no-video readiness tests; detect silent loss of case assets."""
from copy import deepcopy
from video_engine.production_readiness import run
from video_engine.tests.test_production_contract import sample


def codes(r):
    return {x["code"] for x in r["blocking"]}


def test_missing_real_prop_blocks_before_expensive_render():
    sb=sample()
    sb["scenes"][0]["visual_requirements"]["props"].append("invented_weapon")
    _, r=run(sb)
    assert not r["ready_for_render"]
    assert "ASSET_MISSING_MODEL" in codes(r)
    assert r["development_tasks"]
    assert r["publication_authorized"] is False


def test_no_action_rig_blocks_complete_production():
    sb=sample()
    sb["scenes"][0]["visual_requirements"]["actions"].append("actor_teleport_roof")
    _,r=run(sb)
    assert not r["ready_for_render"]
    assert "ASSET_ACTION" in codes(r)


def test_never_changes_the_research_storyboard_input():
    sb=sample()
    prev=deepcopy(sb)
    _,r=run(sb)
    assert sb==prev
    assert r["mode"]=="preproduction_no_render"
    assert r["post_render_required"]


def test_unsupported_cast_will_be_named_in_work_order():
    sb=sample()
    sb["scenes"][0]["visual_requirements"]["cast_ids"].append("missing_cameraman")
    _,r=run(sb)
    assert "ASSET_ACTOR" in codes(r)
    assert any("missing_cameraman" in str(x.get("needed")) for x in r["development_tasks"])


def test_source_verified_alone_is_insufficient_without_scene_materials():
    sb=sample()
    del sb["scenes"][0]["visual_requirements"]
    _,r=run(sb)
    assert "ASSET_BRIEF" in codes(r)
    assert not r["ready_for_render"]
