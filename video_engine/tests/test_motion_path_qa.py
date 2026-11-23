"""Pre-render camera/footprint QA: no Remotion, no paid video."""
from copy import deepcopy

from video_engine.motion_path_qa import audit, root_x
from video_engine.actor_director import STRIDE
from video_engine.animation_director import _follow_actor_camera


def scene(*, start=.2, end=.8, object_type="desk", object_x=.5,
          object_layer="mid", camera_pattern="follow_actor", scroll=True, y=.725):
    action={"type": "actor_walk", "cast_id": "investigator",
            "at": .2, "dur": 4.0, "x": start, "x2": end, "y": y,
            "scale": .94, "amp": .8, "period": 1., "scroll": scroll}
    return {"scene_id": "s01", "duration_s": 5, "shot_type": "reconstruction_3d",
            "staging": {"setting": "generated", "spec": {
                "kind": "interior", "items": [{
                    "type": object_type, "layer": object_layer,
                    "x": object_x, "scale": 1}]}},
            "animation": {"actions": [action], "sfx": [],
                          "pattern": camera_pattern, "camera": []}}


def report(sc, strict=True):
    return audit({"provenance": {"asset_preflight_required": strict},
                  "scenes": [sc]}, {"s01": 5})


def codes(rep):
    return {x["code"] for x in rep["blocking"]+rep["review"]}


def test_actor_walk_motion_matches_renderer_scroll_timing():
    a=scene()["animation"]["actions"][0]
    assert root_x(a,.2)==.2
    assert abs(root_x(a,2.2)-.5)<1e-8
    assert root_x(a,4.2)==.8
    assert root_x(a,5)==.8


def test_actor_cannot_cross_a_full_desk_at_same_depth():
    rep=report(scene())
    assert "PATH_SOLID_CROSSING" in codes(rep)
    assert rep["safe_for_render"] is False


def test_actor_can_approach_desk_without_traversing_it():
    rep=report(scene(start=.25, end=.4, object_x=.8))
    assert rep["safe_for_render"], rep


def test_midground_actors_may_pass_different_depth_foreground_architecture():
    rep=report(scene(object_layer="front"))
    assert rep["safe_for_render"]
    assert "PATH_SOLID_CROSSING" not in codes(rep)


def test_ambiguous_legacy_motion_requires_review_not_blocking():
    rep=report(scene(),strict=False)
    assert rep["blocking"]==[]
    assert "PATH_SOLID_CROSSING" in codes(rep)


def test_follow_camera_tracks_authored_scroll_walk_just_over_six_percent():
    sc=scene(start=.35,end=.43,object_layer="front")
    anim=deepcopy(sc["animation"])
    result=_follow_actor_camera(anim,5,False)
    assert result["pattern"]=="follow_actor"
    assert len(result["camera"])>=3
    assert result["camera"][-1]["x"]!=result["camera"][0]["x"]


def test_hold_camera_is_editorial_review_only():
    rep=report(scene(start=.2,end=.8,object_layer="front",camera_pattern="hold"))
    assert "PATH_CAMERA_NOT_TRACKING" in codes(rep)
    assert rep["safe_for_render"]


def test_non_scroll_trajectory_matches_actor_actions_stride():
    a=scene(start=.2,end=.8,scroll=False)["animation"]["actions"][0]
    expected=min(.8,.2+STRIDE*.94*.8/1080)
    assert abs(root_x(a,1.2)-expected)<1e-6


def test_no_mutation_of_original_evidence_objects():
    sb={"provenance":{"asset_preflight_required":True},
        "scenes":[scene()]}
    frozen=deepcopy(sb)
    audit(sb,{"s01":5})
    assert sb==frozen


def test_renderer_rewrite_of_walk_path_fails_before_soundtrack_is_composed():
    # The stage guardian would stop the actor in front of the furniture.
    # This must be caught before its old footsteps/camera are rendered.
    rep=report(scene(start=.25, end=.57, object_x=.65))
    assert "PATH_STAGE_GUARD_REWRITE" in codes(rep)
    assert not rep["safe_for_render"]


def test_foreground_lane_can_walk_in_front_of_tent_without_collision():
    sc=scene(start=.35,end=.55,object_type="tent",object_x=.53,y=.78)
    rep=report(sc)
    assert rep["safe_for_render"],rep


def test_walk_spawning_inside_tent_footprint_is_rejected_if_not_in_foreground():
    sc=scene(start=.43,end=.53,object_type="tent",object_x=.53,y=.725)
    rep=report(sc)
    assert "PATH_INSIDE_SOLID" in codes(rep)
    assert not rep["safe_for_render"]
