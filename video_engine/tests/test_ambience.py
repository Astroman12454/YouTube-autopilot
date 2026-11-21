"""Ambiente animado: selección con sentido (lugar, época, narración), en su región y sin saturar."""
import json
import re
from pathlib import Path

from video_engine import ambience as amb

SRC = Path(__file__).resolve().parents[1] / "render3d" / "src" / "Ambience2D.tsx"


def _sc(setting, text, **st):
    return {"shot_type": "reconstruction_3d", "_text": text, "staging": {"setting": setting, **st}}


def test_types_match_renderer():
    fx = SRC.read_text().split("const FX: Record")[1].split("= {", 1)[1].split("};")[0]
    names = {m.split(":")[0].strip() for m in fx.replace("\n", " ").split(",") if m.strip()}
    for sid, setting, text in [("a", "lib:street_rain_night", "rain car"), ("b", "lib:harbor_dock", "fog"), ("c", "lib:living_room", "wind night")]:
        for f in amb.select(_sc(setting, text), "dread"):
            assert f["type"] in names


def test_indoor_rain_only_behind_the_window():
    fx = amb.select(_sc("lib:detective_office", "It was raining that night"), "noir")
    rain = [f for f in fx if f["type"] == "rain"]
    assert rain and all(f["region"] == amb.P["lib:detective_office"]["window"] for f in rain)


def test_outdoor_weather_has_depth_and_only_one_phenomenon():
    fx = amb.select(_sc("lib:street_rain_night", "Snow and rain fell as he drove away"), "dread")
    weather = {f["type"] for f in fx if f["type"] in ("rain", "snow")}
    assert len(weather) == 1 and {f["depth"] for f in fx if f["type"] in weather} == {"back", "front"}
    assert len(fx) <= amb.MAX_FX


def test_no_anachronisms_and_no_invented_tv():
    assert not [f for f in amb.select(_sc("lib:highway_night", "In 1890 a carriage passed"), "dread") if f["type"] == "car_lights"]
    assert not [f for f in amb.select(_sc("interior_night", "Live TV was interrupted"), "mystery") if f["type"].startswith("tv")]
    spec = {"items": [{"type": "tv_crt", "layer": "mid", "x": 0.5}]}
    fx = amb.select(_sc("generated", "Live TV was interrupted in 1987", spec=spec), "mystery")
    tv = next(f for f in fx if f["type"] == "tv_static")
    x, y, w, h = tv["region"]
    assert 0.3 < x < 0.5 and 0.4 < y < 0.7 and w < 0.3 and h < 0.15          # dentro de la pantalla, no a pantalla completa
    assert not [f for f in amb.select(_sc("generated", "Live TV was interrupted in 1925", spec=spec), "mystery") if f["type"].startswith("tv")]


def test_does_not_duplicate_existing_ambient_or_cards():
    sc = _sc("lib:street_rain_night", "rain")
    sc["animation"] = {"ambient": ["rain"]}
    assert not [f for f in amb.select(sc, "dread") if f["type"] == "rain"]
    assert amb.select({"shot_type": "document", "staging": {"setting": "lib:street_rain_night"}}, "dread") == []


def test_quiet_daytime_interior_gets_only_subtle_dust():
    fx = amb.select(_sc("shop_day", "The clerk opened the shop in the morning"), "calm")
    assert [f["type"] for f in fx] == ["dust"]


def test_every_storyboard_scene_is_sane():
    for p in sorted(Path(__file__).resolve().parents[2].joinpath("storyboards").glob("2026-*.json")):
        sb = json.loads(p.read_text(encoding="utf-8"))
        for sc in sb["scenes"]:
            sc["_text"] = " ".join(g["text"] for g in sb["narration"]["segments"] if g["scene_id"] == sc["scene_id"])
            fx = amb.select(sc, "dread")
            assert len(fx) <= amb.MAX_FX
            assert len({f["type"] for f in fx if f["type"] in ("rain", "snow")}) <= 1
            for f in fx:
                if f.get("region"):
                    x, y, w, h = f["region"]
                    assert 0 <= x <= 1 and 0 <= y <= 1 and 0 < w <= 1.01 and 0 < h <= 1.01, (p.stem, sc["scene_id"], f)
