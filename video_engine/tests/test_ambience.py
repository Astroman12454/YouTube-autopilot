"""Ambiente animado: selección con sentido (lugar, época, narración), en su región y sin saturar."""
import json

import pytest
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


def test_storm_indoors_rain_on_glass_and_lightning_in_window():
    fx = amb.select(_sc("lib:detective_office", "A storm raged that night"), "noir")
    win = amb.P["lib:detective_office"]["window"]
    assert {f["type"] for f in fx} == {"rain", "glass_rain", "lightning"}
    assert all(f["region"] == win for f in fx)
    calm = amb.select(_sc("lib:detective_office", "It was raining"), "noir")
    assert "lightning" not in {f["type"] for f in calm}            # sin tormenta no hay relámpagos


def test_selection_is_deterministic():
    sc = _sc("lib:harbor_dock", "A boat left in the fog")
    assert amb.select(sc, "dread") == amb.select(json.loads(json.dumps(sc)), "dread")


def test_fluorescent_flicker_only_from_1950():
    old = amb.select(_sc("lib:prison_corridor_tiers", "In 1934 the guards waited as the lamp buzzed", lighting="dramatic"), "tense")
    new = amb.select(_sc("lib:prison_corridor_tiers", "In 1962 the guards waited as the lamp buzzed", lighting="dramatic"), "tense")
    col = lambda fx: next((f.get("color") for f in fx if f["type"] == "flicker"), None)
    assert col(old) == "#ffe3a6" and col(new) == "#d8ecff"


@pytest.mark.slow
def test_effects_stay_inside_their_region_and_move(tmp_path):
    """Render real (Remotion): fuera de la región no cambia ningún píxel; dentro se ve y se mueve."""
    from video_engine.experiments.ambience_check import check
    rep = check(tmp_path)
    bad = {k: v for k, v in rep.items() if not v.get("ok", True)}
    assert not bad, bad


def test_composer_spec_geometry_is_derived_not_invented():
    spec = {"kind": "interior", "time": "night", "items": [{"type": "window", "layer": "wall", "x": 0.3, "y": 0.4},
                                                          {"type": "desk_lamp", "layer": "back", "x": 0.7}]}
    prof = amb.spec_profile(spec)
    x, y, w, h = prof["window"]
    assert abs((x + w / 2) - 0.3) < 1e-6 and 0.1 < y < 0.4          # centrada donde el compositor dibuja la ventana
    assert "beam" not in prof                                        # de noche la ventana no proyecta luz
    assert abs(prof["lamp"][0] + 0.2 - 0.7) < 1e-6
    assert "beam" in amb.spec_profile(dict(spec, time="day"))
    ext = amb.spec_profile({"kind": "exterior", "items": [{"type": "pine", "layer": "back", "x": 0.2}, {"type": "car_sedan", "layer": "mid", "x": 0.6}]})
    assert ext["kind"] == "out" and "foliage" in ext and "road" in ext


def test_night_city_traffic_only_in_car_era():
    fx = lambda y: [f["type"] for f in amb.select(_sc("street_night", f"The street was empty in {y}"), "dread")]
    assert "car_lights" in fx(1965) and "car_lights" not in fx(1925)


def test_flicker_is_not_a_repeated_tic_across_an_episode():
    scenes = [dict(_sc("lib:interrogation_room", "He waited in silence."), scene_id=f"s{i:02d}") for i in range(1, 10)]
    n = sum(any(f["type"] == "flicker" for f in amb.select(sc, "tense")) for sc in scenes)
    assert 1 <= n <= 4
    seeds = {next(f["seed"] for f in amb.select(sc, "tense")) for sc in scenes}
    assert len(seeds) > 5                                             # cada plano con su propio patrón



def test_suspense_words_never_invent_a_humanoid_shadow():
    """A window, 'outside' or 'footsteps' cannot justify a fake black figure."""
    for setting in ("lib:living_room", "lib:kitchen", "house_interior", "lib:detective_office"):
        for text in ("Someone was outside at night in 1922", "Footsteps were heard outside",
                     "A stranger was watching through the window"):
            fx = amb.select(_sc(setting, text), "dread")
            assert not [f for f in fx if f["type"] == "shadow" and f.get("color") == "passer"], (setting, text, fx)


def test_renderer_blocks_legacy_passer_shadows():
    """Even old storyboards with saved passer FX must render no humanoid overlay."""
    source = SRC.read_text(encoding="utf-8")
    begin = source.index('if (kind === "passer")')
    end = source.index("const sw = Math.sin", begin)
    legacy = source[begin:end]
    assert "return null" in legacy
    assert "<ellipse" not in legacy and "<rect" not in legacy
