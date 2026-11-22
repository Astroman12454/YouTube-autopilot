"""Step 1: portrait composition director regression tests.

No generated facts, no moving cast or supported props, and no credits spent.
"""
import copy
from video_engine.composition_director import assess, direct

def _scene(x, *, subject="farmhouse", locked=False, dependents=False, figures=False):
    items = [{"type": "farmhouse", "layer": "back", "x": x, "scale": 1.0}]
    if dependents:
        items.append({"type": "farm_mattock", "layer": "back", "x": x + .05})
    st = {"setting": "generated", "spec": {"kind": "exterior", "items": items},
          "brief": {"primary_subject": subject}}
    if locked:
        st["spec_locked"] = True
    if figures:
        st["figures"] = [{"cast_id": "person1", "x": 0, "z": 0}]
    return {"scene_id": "s01", "shot_type": "reconstruction_3d", "staging": st}

def test_crops_are_corrected_when_isolated_and_intent_explicit():
    # Moderate edge-crop is repairable; extreme off-screen placement is flagged.
    scene = _scene(.30)
    original = copy.deepcopy(scene)
    out, report = assess(scene)
    assert scene == original
    assert len(report["repairs"]) == 1
    assert out["staging"]["spec"]["items"][0]["x"] > .30
    assert report["score"] >= report["score_before"]
    assert report["mode"] == "location_establishing"

def test_locked_sets_and_actors_never_move():
    for scene in (_scene(.10, locked=True), _scene(.10, figures=True), _scene(.10, dependents=True)):
        out, report = assess(scene)
        assert out == scene
        assert report["repairs"] == []

def test_no_guessing_primary_target():
    original = _scene(.1, subject="distant unrelated evidence")
    out, report = assess(original)
    assert out == original
    assert report["primary_source"] == "subject_not_in_compositor"
    assert report["repairs"] == []

def test_empty_scene_is_intentional_not_filled_with_fake_evidence():
    scene = {"scene_id": "s02", "shot_type": "reconstruction_3d",
             "staging": {"setting": "generated", "spec": {"kind": "exterior", "items": []}}}
    out, report = assess(scene)
    assert out == scene and report["repairs"] == []
    assert "empty_compositor" in report["issues"]

def test_repeatability_and_full_episode_report():
    sb = {"episode_id": "example", "scenes": [_scene(.1), _scene(.8)]}
    a, report = direct(sb)
    b, other = direct(sb)
    assert a == b and report == other
    assert len(report["scenes"]) == 2
    assert sb["scenes"][0]["staging"]["spec"]["items"][0]["x"] == .1

def test_only_metadata_for_non_generated_and_board():
    s = {"scene_id": "s03", "shot_type": "evidence_board",
         "board": {"items": [{"type": "note", "text": "Verified fact"}]}}
    out, report = assess(s)
    assert out == s
    assert report["mode"] == "document_board_sparse"
    assert report["status"] == "no_generated_geometry"
