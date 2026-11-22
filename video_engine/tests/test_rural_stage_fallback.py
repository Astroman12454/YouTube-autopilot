"""Regression found by inspecting the REAL source-backed 25s MP4.

Unset staging.setting previously caused farmhouse, farmyard and barn to
render as the same empty dark office. The fallback draws only generic
period atmosphere, never crime evidence/forensic objects or the murderer.
"""
from copy import deepcopy

from video_engine.scene_catalog import preflight
from video_engine.murder_case_sets import recipe_spec
from video_engine import animation_director


def scene(scene_id, location, setting=None):
    st={"props":[],"figures":[]}
    if setting is not None:
        st["setting"]=setting
    return {"scene_id":scene_id,"shot_type":"reconstruction_3d",
            "environment":{"location":location},"staging":st}


def test_authored_rural_locations_get_three_different_safe_contexts():
    sb={"scenes":[
        scene("s1","isolated farmhouse"),
        scene("s2","rural yard"),
        scene("s3","barn hayloft"),
    ]}
    original=deepcopy(sb)
    out,notes,warnings=preflight(sb)
    assert sb==original
    assert [s["staging"]["recipe_id"] for s in out["scenes"]] == [
        "rural_farmhouse","country_yard","barn_loft"]
    assert all(s["staging"]["setting"]=="generated" for s in out["scenes"])
    assert all(s["staging"]["spec_locked"] for s in out["scenes"])
    for s in out["scenes"]:
        st=s["staging"]
        assert st["spec"]==recipe_spec(st["recipe_id"])
        assert not st["props"] and not st["figures"]
        assert "murder" not in str(st["spec"]).lower()
        assert "fingerprint" not in str(st["spec"]).lower()
    assert len(notes)>=3 and not warnings


def test_explicit_location_lock_cannot_be_overwritten_by_a_guess():
    authored=scene("s1","barn hayloft","police_station")
    authored["staging"]["spec_locked"]=True
    out,_,_=preflight({"scenes":[authored]})
    assert out["scenes"][0]["staging"]["setting"]=="police_station"
    assert not out["scenes"][0]["staging"].get("recipe_id")


def test_no_setting_uses_authored_environment_instead_of_default_office():
    inp=scene("s1","kitchen within a home")
    out,_,_=preflight({"scenes":[inp]})
    assert out["scenes"][0]["staging"]["setting"]=="house_interior"


def test_discovered_is_not_sufficient_to_create_abstract_ink_blob():
    sc={"scene_id":"s1","shot_type":"reconstruction_3d",
        "_text":"Nobody discovered the bodies until four days later.",
        "staging":{"setting":"generated","spec":recipe_spec("country_yard"),
                   "figures":[],"props":[]},
        "environment":{"location":"rural yard"}}
    result=animation_director.plan_scene(sc,[],5,.12,"dread",0,{},[],None)
    assert "ink_morph" not in [a["type"] for a in result.get("actions",[])]
