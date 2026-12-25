"""El validador (spec.json) y el renderizador TypeScript deben conocer exactamente los mismos nombres."""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SPEC = json.loads((ROOT / "cutaway" / "spec.json").read_text())
SRC = ROOT / "cutaway" / "render" / "src"


def _src(name):
    return (SRC / name).read_text(encoding="utf-8")


def test_poses_exist_in_rig():
    keys = set(re.findall(r"^\s{2}([a-z_]+): \(", _src("Figure.tsx"), re.M))
    assert set(SPEC["poses"]) <= keys, set(SPEC["poses"]) - keys


def test_vehicles_props_fx_cards_are_drawn():
    veh = set(re.findall(r'case "([a-z0-9_]+)":', _src("Vehicles.tsx") + _src("Vehicles2.tsx")))
    props = set(re.findall(r'case "([a-z0-9_]+)"', _src("Props.tsx") + _src("Props2.tsx")))
    fx = set(re.findall(r'case "([a-z0-9_]+)"', _src("World.tsx")))
    fx2 = set(re.findall(r'case "([a-z0-9_]+)"', _src("Fx2.tsx")))
    routed = {f for f in SPEC["fx"] if f in fx2}
    assert routed <= fx, routed - fx                                 # World enruta cada efecto nuevo hacia Fx2
    assert set(SPEC["vehicles"]) <= veh, set(SPEC["vehicles"]) - veh
    assert set(SPEC["props"]) <= props, set(SPEC["props"]) - props
    handled_elsewhere = {"shake", "waves", "rising_water"}          # cámara / superficie del agua / water.y animado
    assert set(SPEC["fx"]) - handled_elsewhere <= fx, set(SPEC["fx"]) - handled_elsewhere - fx
    for style in SPEC["card_styles"]:
        assert f'"{style}"' in _src("Card.tsx")


def test_gear_and_skies_exist():
    fig = _src("Figure.tsx"); util = _src("util.ts")
    for g in SPEC["gear"]:
        assert g == "none" or f'"{g}"' in fig, g
    for s in SPEC["skies"]:
        assert f"{s}:" in util or s == "none", s


def test_textures_and_fonts_exist():
    for m in SPEC["materials"]:
        assert (ROOT / "cutaway" / "render" / "public" / "textures" / f"{m}.png").exists(), m
    assert len(list((ROOT / "cutaway" / "render" / "public" / "fonts").glob("*.woff2"))) >= 4


def test_music_styles_exist():
    from video_engine import music
    assert set(SPEC["music"]) - {"comedy"} <= set(music.STYLES)
    assert (ROOT / "cutaway" / "music_lib" / "tunes.json").exists()   # «comedy» son piezas grabadas (cutaway/engine/comedy_music.py)


def test_skies_known_to_renderer():
    util = _src("util.ts")
    for s in SPEC["skies"]:
        assert f"{s}:" in util or f'"{s}"' in util, s


def test_investigation_names_match_renderer():
    """Estilo investigación (1-12-2026): decorados, cámaras, cielos y pantallas de spec.json existen en Inv3D/InvScene."""
    inv3d = "\n".join(_src(f) for f in ("Inv3D.tsx", "InvAir.ts", "InvCommon.ts", "InvSea.ts", "InvLand.ts", "InvCity.ts")); scene = _src("InvScene.tsx"); types = _src("types.ts")
    builders = set(re.findall(r"^\s{2}([a-z]+): build[A-Z]", inv3d, re.M)) | set(re.findall(r"(\w+): build\w+", inv3d))
    import json as _j
    builders |= {sp["id"] for f in (SRC / "scenarios").glob("*.json") for sp in _j.loads(f.read_text(encoding="utf-8"))}   # escenarios desde datos
    assert set(SPEC["inv_sets"]) <= builders, set(SPEC["inv_sets"]) - builders
    for c in SPEC["inv_cams"]:
        assert f'"{c}"' in inv3d, c
    for s in SPEC["inv_skies"]:
        assert f'"{s}"' in inv3d, s
    for sc in SPEC["inv_screens"]:
        assert f'type: "{sc}"' in types and f'"{sc}"' in scene, sc
    for i in SPEC["inv_icons"]:
        assert f"{i}:" in scene, i
    assert (ROOT / "cutaway" / "render" / "public" / "fonts" / "anton-regular.ttf").exists()


def test_upgrades_match_renderer_and_experiment_bank():
    """Taller de mejora (14-12-2026): cada mejora en prueba existe en el render (upgrades.ts), en spec.json y como opción del banco."""
    import re
    ts = (ROOT / "cutaway" / "render" / "src" / "upgrades.ts").read_text()
    names = set(re.findall(r'"([a-z0-9_]+)"', re.search(r"UPGRADES: string\[\] = \[(.*?)\]", ts, re.S).group(1)))
    assert names == set(SPEC["upgrades"])
    bank = json.loads((ROOT / "cutaway" / "experiments.json").read_text())["dims"]["upgrade"]["options"]
    assert set(bank) - {"none"} == set(SPEC["upgrades"])
