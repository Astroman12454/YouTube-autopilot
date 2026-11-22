"""Step 2: contact physics and layer-specific tabletop support."""
from video_engine.prop_support import support_plan
from video_engine.composition_director import direct


def item(typ, x, layer="mid", scale=1):
    return {"type":typ, "x":x, "layer":layer, "scale":scale}


def test_supported_phone_is_not_moved():
    spec={"items":[item("desk", .5), item("phone", .51)]}
    after, findings=support_plan(spec)
    assert after == spec
    assert findings == []


def test_same_depth_support_is_required():
    spec={"items":[item("desk", .5, "back"), item("phone", .5, "mid")]}
    after, findings=support_plan(spec)
    assert after == spec
    assert findings[0]["code"] == "missing_support"


def test_too_far_to_repair_is_reported_without_teleportation():
    spec={"items":[item("desk", .2), item("computer_crt", .8)]}
    out, finding=support_plan(spec)
    assert out == spec
    assert finding[0]["code"] == "unsupported"


def test_mildly_offset_prop_is_moved_to_actual_table_edge():
    spec={"items":[item("table", .5), item("radio", .74)]}
    out, finding=support_plan(spec)
    assert finding[0]["code"] == "repaired"
    assert .5 < out["items"][1]["x"] < .74
    expected=.5 + (170 * 1.25 - 12) / 1080
    assert abs(out["items"][1]["x"] - expected) < .0002
    assert spec["items"][1]["x"] == .74


def test_different_scale_changes_support_width():
    small={"items":[item("cabinet", .5, scale=.5), item("radio", .6)]}
    large={"items":[item("cabinet", .5, scale=1.8), item("radio", .6)]}
    a, issue=support_plan(small, repair=False)
    b, clear=support_plan(large, repair=False)
    assert issue[0]["code"] == "unsupported"
    assert clear == []
    assert a == small and b == large


def test_locked_set_is_not_rewritten_and_flags_support_problem():
    sc={"scene_id":"locked", "shot_type":"reconstruction_3d",
        "staging":{"setting":"generated", "spec_locked":True,
                   "spec":{"kind":"interior","items":[item("desk",.15),item("phone",.75)]}}}
    out, report=direct({"scenes":[sc]})
    assert out["scenes"][0] == sc
    assert report["scenes"][0]["support_errors"] == 1
    assert report["review"] == ["locked"]


def test_ground_safe_objects_unchanged_without_a_table():
    spec={"items":[item("briefcase",.5),item("papers",.42)]}
    out, findings=support_plan(spec)
    assert out == spec and not findings
