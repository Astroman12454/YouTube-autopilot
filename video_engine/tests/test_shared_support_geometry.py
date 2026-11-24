"""Cross-check Python planning geometry against the actual SVG compositor."""
import re
from pathlib import Path

from video_engine import actor_director, animation_director, camera_intent, physical_layout, prop_support, stage_guard
from video_engine.murder_case_sets import recipe_spec

SRC = Path(__file__).resolve().parents[1] / "render3d/src/Composer.tsx"


def test_every_registered_surface_matches_renderer():
    source = SRC.read_text()
    heights = dict(re.findall(r"(\w+): (\d+)", source.split("const SUPPORTS = {")[1].split("}")[0]))
    widths = dict(re.findall(r"(\w+): (\d+)", source.split("const surfaceHalf: Record<string, number> = {")[1].split("}")[0]))
    for name, (height, half) in prop_support.SURFACES.items():
        assert int(heights[name]) == height
        assert int(widths[name]) == half
        assert actor_director.SURFACES[name] == height
        assert physical_layout.SUPPORT_HEIGHTS[name] == height
        assert physical_layout.SUPPORT_HALF[name] == half
        assert camera_intent.SURFACES[name] == (height, half)
        assert animation_director._HIGHLIGHT_SUPPORTS[name] == height


def test_all_planners_use_one_depth_reference():
    assert actor_director.LAYER is prop_support.LAYERS
    assert stage_guard.COMPOSER_LAYER is prop_support.LAYERS
    assert physical_layout.LAYERS is prop_support.LAYERS
    assert camera_intent.LAYER is prop_support.LAYERS
    assert animation_director._HIGHLIGHT_LAYER is prop_support.LAYERS


def test_rustic_table_and_workbench_support_real_objects():
    for name in ("rustic_table", "garage_workbench"):
        table = {"type": name, "x": .5, "layer": "mid", "scale": 1}
        prop = {"type": "phone", "x": .5, "layer": "mid", "scale": .5}
        spec = {"items": [table, prop]}
        after, findings = prop_support.support_plan(spec)
        assert after == spec and not findings
        assert physical_layout.support_for(prop, spec["items"]) is table
        assert stage_guard.composer_solids(spec)


def test_diary_and_envelope_inherit_tabletop_support():
    for name, kind in (("diary_desk", "period_diary"), ("chess_message", "written_message_envelope")):
        spec = recipe_spec(name)
        item = next(it for it in spec["items"] if it["type"] == kind)
        assert item["scale"] <= .60
        assert physical_layout.support_for(item, spec["items"]) is not None
        _, findings = prop_support.support_plan(spec)
        assert not any(f.get("type") == kind for f in findings)
