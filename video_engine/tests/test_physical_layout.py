"""Physics step 2: actual support widths, depth and draw-order regressions."""
from pathlib import Path
from video_engine import physical_layout as p

ROOT = Path(__file__).resolve().parents[1] / "render3d" / "src"


def _scene(items):
    return {"scene_id": "s1", "shot_type": "reconstruction_3d",
            "staging": {"setting": "generated", "spec": {"kind": "interior", "items": items}}}


def test_support_requires_actual_surface_bounds_not_generic_distance():
    # Old fixed 0.25*1080 bound would attach this telephone to a cabinet
    # despite it being visually hundreds of pixels away from its top.
    cabinet = {"type": "cabinet", "layer": "mid", "x": .30, "scale": 1}
    phone = {"type": "phone", "layer": "mid", "x": .53, "scale": 1}
    assert p.support_for(phone, [cabinet, phone]) is None
    rep = p.audit_scene(_scene([cabinet, phone]))
    assert any(f["code"] == "PHYS_SUPPORT" for f in rep)


def test_supported_phone_and_legacy_table_order_are_safe():
    desk = {"type": "desk", "layer": "mid", "x": .50}
    phone = {"type": "phone", "layer": "mid", "x": .52}
    assert p.support_for(phone, [phone, desk]) == desk
    assert not [f for f in p.audit_scene(_scene([phone, desk])) if f["code"] == "PHYS_SUPPORT"]
    src = (ROOT / "Composer.tsx").read_text()
    assert "const ordered = [...own.filter((it) => FLOOR[it.type]), ...own.filter((it) => !FLOOR[it.type])]" in src
    assert "distance <= reach" in src
    assert "SUPPORTS[host.f.type] * host.hs" in src


def test_no_cross_layer_furniture_teleport_support():
    table = {"type": "table", "layer": "back", "x": .50}
    phone = {"type": "phone", "layer": "mid", "x": .50}
    assert p.support_for(phone, [table, phone]) is None


def test_scaled_surface_geometry_changes_allowed_reach():
    table = {"type": "table", "layer": "mid", "x": .50, "scale": 1.8}
    phone = {"type": "phone", "layer": "mid", "x": .77}
    assert p.support_for(phone, [table, phone]) == table
    table["scale"] = .5
    assert p.support_for(phone, [table, phone]) is None


def test_small_floor_props_need_no_fake_desk():
    briefcase = {"type": "briefcase", "layer": "mid", "x": .4}
    assert p.audit_scene(_scene([briefcase])) == []


def test_same_depth_overlap_flagged_without_moving_story():
    desk = {"type": "desk", "layer": "mid", "x": .5}
    table = {"type": "table", "layer": "mid", "x": .52}
    scene = _scene([desk, table])
    original = [dict(i) for i in scene["staging"]["spec"]["items"]]
    rep = p.audit_scene(scene)
    assert any(f["code"] == "PHYS_OVERLAP" for f in rep)
    assert scene["staging"]["spec"]["items"] == original


def test_different_depths_not_false_positive_overlap():
    desk = {"type": "desk", "layer": "back", "x": .5}
    table = {"type": "table", "layer": "mid", "x": .52}
    assert not [f for f in p.audit_scene(_scene([desk, table])) if f["code"] == "PHYS_OVERLAP"]


def test_episode_report_and_non_generated_scenes():
    a = _scene([{"type": "phone", "layer": "mid", "x": .5}])
    b = {"scene_id": "s2", "staging": {"setting": "lib:office"}}
    report = p.audit({"scenes": [a, b]})
    assert report["scenes_to_review"] == ["s1"]
    assert p.audit_scene(b) == []
