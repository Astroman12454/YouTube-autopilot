from pathlib import Path
import json


def test_set_signs_distance_and_fill_light():
    data = json.loads((Path(__file__).parents[1] / "render/src/kit_places.json").read_text())
    places = {s["name"]: s for s in data["places"]}
    def prop(name, kind):
        return next(p for p in places[name]["props"] if p[0] == kind)
    assert prop("techstore", "big_screen")[-1]["text"].strip()
    assert prop("hollywood", "neon")[-1]["y"] < 10
    assert prop("themepark", "castle")[2] <= -60
    for name in ("streamer", "clubhall"):
        assert places[name]["light"][3] >= 2.3
