"""Unit checks for rural mystery sets; no model/API credentials required."""
from video_engine import rural_crime
from video_engine import scene_catalog
from video_engine import actor_director


def _scene(location, prompt="illustrative and non-graphic"):
    return {"scene_id": "s01", "shot_type": "reconstruction_3d",
            "environment": {"location": location, "time": "night"},
            "visual_prompt": prompt, "staging": {}}


def _story(year="1922", scene=None):
    return {"case": {"case_id": "hinterkaifeck-1922", "event_date": year + "-03-31"},
            "scenes": [scene or _scene("isolated farmhouse")],
            "cast": [{"cast_id": "investigator", "visual_description": "generic adult detective"}]}


def test_rural_exterior_uses_period_farm_not_city():
    sc = _scene("isolated farmhouse", "non-graphic farm exterior")
    assert rural_crime.apply(_story(scene=sc), sc) == "farmhouse_exterior_night"
    assert sc["staging"]["setting"] == "generated"
    assert sc["staging"]["spec_locked"] is True
    items = sc["staging"]["spec"]["items"]
    assert any(i["type"] == "farmhouse" for i in items)
    assert not any(i["type"] == "farm_mattock" for i in items)


def test_barn_and_bedroom_are_distinct_period_sets():
    for loc, expect in (("barn hayloft", "barn_interior"),
                        ("farm bedroom", "rural_bedroom_period"),
                        ("farm kitchen", "rustic_kitchen_period"),
                        ("farm shed", "rural_shed")):
        sc = _scene(loc)
        assert rural_crime.resolve(_story(scene=sc), sc) == expect


def test_evidence_not_invented_without_art_direction():
    plain = _scene("barn", "old quiet barn with timber beams")
    factual = _scene("barn", "old barn, documented farm mattock in shadow")
    rural_crime.apply(_story(scene=plain), plain)
    rural_crime.apply(_story(scene=factual), factual)
    assert not any(i["type"] == "farm_mattock" for i in plain["staging"]["spec"]["items"])
    assert any(i["type"] == "farm_mattock" for i in factual["staging"]["spec"]["items"])


def test_modern_or_unrelated_scene_not_rewritten():
    unrelated = _scene("newsroom", "rural farm statistics on screen")
    modern = _scene("farmhouse", "modern farmhouse")
    assert rural_crime.resolve(_story(scene=unrelated), unrelated) is None
    assert rural_crime.resolve(_story("2000", modern), modern) is None


def test_director_selects_and_preflight_preserves_lock():
    sc = _scene("barn")
    sb = _story(scene=sc)
    sb["narration"] = {"segments": []}
    notes = actor_director.assign_sets(sb)
    assert notes and sb["scenes"][0]["staging"]["rural_set"] == "barn_interior"
    cleaned, _, warnings = scene_catalog.preflight(sb)
    assert cleaned["scenes"][0]["staging"]["setting"] == "generated"
    assert cleaned["scenes"][0]["staging"]["spec"]["items"]
    assert not warnings
