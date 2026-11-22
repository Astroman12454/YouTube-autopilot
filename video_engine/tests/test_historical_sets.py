"""Step 7 regression: historical credibility without fabricated case evidence or paid renders."""
from copy import deepcopy
import json

from video_engine.historical_sets import audit, episode_qa, place_of


def item(kind, layer="mid", x=.5):
    return {"type": kind, "layer": layer, "x": x, "scale": 1.0}


def test_1922_rural_interior_is_not_a_generic_modern_office():
    original = {"kind": "interior", "time": "night",
                "items": [item("cabinet"), item("rustic_table"), item("oil_lantern")]}
    frozen = deepcopy(original)
    spec, report = audit(original, {"location_type": "rural farmhouse"},
                         scene_id="farm1", event_date="1922-03-31")
    assert original == frozen
    assert spec["wall"]["style"] == "stone"
    assert spec["floor"]["style"] == "wood"
    assert "rustic_chest" in [i["type"] for i in spec["items"]]
    assert "cabinet" not in [i["type"] for i in spec["items"]]
    assert "oil_lantern" in [i["type"] for i in spec["items"]]
    assert report["year"] == 1922 and report["location"] == "farm"


def test_story_relevant_furniture_stays_even_if_set_is_rural():
    spec, _ = audit({"kind": "interior", "items": [item("cabinet"), item("table")]},
                    {"location_type": "farmhouse", "key_props": ["cabinet"]},
                    event_date="1922")
    assert "cabinet" in [it["type"] for it in spec["items"]]


def test_1962_prison_cell_corrects_obvious_wallpaper_mismatch():
    original = {"kind": "interior", "items": [item("bars", "wall"), item("bed")],
                "wall": {"style": "wallpaper", "color": "#665544"}}
    spec, report = audit(original, {}, setting="prison_corridor", event_date="1962")
    assert spec["wall"] == {"style": "concrete", "color": "#665544"}
    assert spec["floor"]["style"] == "concrete"
    assert any(change["code"] == "material_contradiction" for change in report["changes"])
    assert [i["type"] for i in spec["items"]] == ["bars", "bed"]


def test_1911_museum_uses_classic_architecture_without_fabricating_stolen_evidence():
    original = {"kind": "interior", "items": [item("frame", "wall"), item("bench")]}
    spec, report = audit(original, {"location_type": "gallery"},
                         setting="museum_gallery_night", event_date="1911")
    assert spec["wall"]["style"] == "paneled" and spec["floor"]["style"] == "wood"
    assert [i["type"] for i in spec["items"]] == ["frame", "bench"]
    assert report["location"] == "museum"


def test_anachronistic_tv_removed_only_for_high_confidence_early_dates():
    source = {"kind": "interior", "items": [item("table"), item("tv_crt")]}
    old, q = audit(source, event_date="1911")
    new, _ = audit(source, event_date="1990")
    undated, _ = audit(source)
    assert "tv_crt" not in [i["type"] for i in old["items"]]
    assert any(c["code"] == "anachronism" for c in q["changes"])
    assert "tv_crt" in [i["type"] for i in new["items"]]
    assert "tv_crt" in [i["type"] for i in undated["items"]]


def test_conflicting_era_is_reported_not_overwritten_as_fact():
    src = {"kind": "interior", "items": [item("chair"), item("table")]}
    spec, report = audit(src, {"era": "1935", "location_type": "courtroom"},
                         event_date="1962")
    assert report["year"] == 1962
    assert report["warnings"][0]["code"] == "era_conflict"
    assert report["warnings"][0]["severity"] == "high"
    assert [i["type"] for i in spec["items"]] == ["chair", "table"]


def test_authored_location_wins_over_model_proposal():
    assert place_of({"location_type": "museum"}, "prison_corridor") == "prison"
    assert place_of({"location_type": "farmhouse"}, "interior_night") == "farm"


def test_evidence_props_survive_location_conflict_with_high_risk_warning():
    src = {"kind": "interior", "items": [item("farm_mattock"), item("bench")]}
    result, report = audit(src, {"location_type": "museum",
                                "key_props": ["farm_mattock"]}, event_date="1911")
    assert "farm_mattock" in [x["type"] for x in result["items"]]
    assert any(w["code"] == "story_prop_location_conflict" for w in report["warnings"])


def test_unrelated_filler_can_be_removed_without_touching_evidence():
    src = {"kind": "interior", "items": [item("hay_bale"), item("bench")]}
    out, q = audit(src, {"location_type": "museum"})
    assert "hay_bale" not in [x["type"] for x in out["items"]]
    assert any(c["code"] == "out_of_place_filler" for c in q["changes"])


def test_undocumented_place_not_invented_and_exterior_materials_are_valid():
    src = {"kind": "exterior", "time": "night", "items": [item("tree")],
           "backdrop": "forest"}
    unknown, r = audit(src, {"location_type": "somewhere unknown"}, event_date="1971")
    river, _ = audit({"kind": "exterior", "items": [item("rock")]},
                     {}, setting="riverbank_1980")
    assert unknown == src and r["warnings"][0]["code"] == "unverified_location"
    assert river["backdrop"] == "water" and river["floor"]["style"] == "grass"


def test_identical_cross_location_sets_are_flagged_but_same_place_is_not():
    base = {"kind": "interior", "wall": {"style": "plain"}, "items": [item("desk")]}
    reports = [{"scene_id": "a", "location": "museum"},
               {"scene_id": "b", "location": "prison"}]
    flags = episode_qa(reports, [base, deepcopy(base)])
    assert len(flags) == 1 and flags[0]["code"] == "different_places_same_set"
    reports[1]["location"] = "museum"
    assert episode_qa(reports, [base, deepcopy(base)]) == []


def test_generated_director_integration_without_external_model(monkeypatch):
    from video_engine import scene_director as sd
    sb = {"case": {"title": "Historical mystery", "event_date": "1922-04-02"},
          "cast": [], "narration": {"segments": []},
          "scenes": [{"scene_id": "f1", "shot_type": "reconstruction_3d",
                      "staging": {"setting": "interior_night"}}]}
    answer = {"scenes": [{
        "scene_id": "f1", "brief": {"location_type": "farmhouse", "era": "1922"},
        "spec": {"kind": "interior", "time": "night",
                 "items": [item("cabinet"), item("rustic_table"), item("oil_lantern")]}
    }]}
    monkeypatch.setenv("GEMINI_API_KEY", "test-only")
    monkeypatch.setattr(sd, "_call", lambda *_: json.dumps(answer))
    original = deepcopy(sb)
    out, notes = sd.direct(sb, models=["fake-model"])
    assert sb == original
    staging = out["scenes"][0]["staging"]
    assert staging["setting"] == "generated"
    assert any(x["type"] == "rustic_chest" for x in staging["spec"]["items"])
    assert out["director_report"]["historical"]["scenes"][0]["location"] == "farm"
    assert any("1/1" in note for note in notes)


def test_locked_scene_never_recomposed_or_rewritten(monkeypatch):
    from video_engine import scene_director as sd
    scene = {"scene_id": "locked", "shot_type": "reconstruction_3d",
             "staging": {"setting": "generated", "spec_locked": True,
                         "spec": {"kind": "interior", "items": [item("tv_crt")]}}}
    monkeypatch.setenv("GEMINI_API_KEY", "test-only")
    monkeypatch.setattr(sd, "_call", lambda *_: (_ for _ in ()).throw(
        AssertionError("locked scene should not call model")))
    out, notes = sd.direct({"scenes": [scene]})
    assert out["scenes"][0] == scene and notes == []
