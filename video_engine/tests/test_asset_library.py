"""Biblioteca ORYNAX (assets/orynax): archivos al día con la fábrica, metadatos obligatorios y conexión con el motor."""
import json
import subprocess
import sys
from pathlib import Path

from video_engine import asset_library as al

REPO = Path(__file__).resolve().parents[2]
LIB = REPO / "assets" / "orynax"
REQUIRED = {"asset_id", "category", "subcategory", "title", "description", "visual_style", "period_fit", "usable_for", "animation_ready",
            "rigged", "has_variants", "allowed_combinations", "license_status", "source", "created_by", "last_reviewed", "notes"}


def test_library_files_match_factory():
    r = subprocess.run([sys.executable, "-m", "tools.asset_factory.build", "--check"], cwd=REPO, capture_output=True, text=True)
    assert r.returncode == 0, r.stdout + r.stderr


def test_manifests_have_required_metadata_and_files_exist():
    for name in ("props", "backgrounds", "characters", "ui"):
        items = json.loads((LIB / "manifests" / f"{name}.json").read_text(encoding="utf-8"))
        assert items, name
        for it in items:
            missing = REQUIRED - set(it)
            assert not missing, (it["asset_id"], missing)
            for f in [it.get("file")] + list((it.get("layers") or {}).values()):
                if f:
                    assert (LIB / f).exists(), f
    chars = json.loads((LIB / "manifests" / "characters.json").read_text(encoding="utf-8"))
    assert {"presentation", "skin_tone", "hair", "facial_hair", "clothing", "role", "poses_available", "animations_available"} <= set(chars[0])
    props = json.loads((LIB / "manifests" / "props.json").read_text(encoding="utf-8"))
    assert {"prop_type", "is_weapon", "can_grab", "multiple_views", "grips", "anchor"} <= set(props[0])


def test_documents_never_contain_readable_text():
    for f in (LIB / "props" / "documents").glob("*.svg"):
        assert "<text" not in f.read_text(encoding="utf-8"), f.name


def test_engine_connection():
    assert al.prop_for("he stole the diamonds")["asset_id"] == "jewels"
    assert al.prop_for("she hid the cyanide")["asset_id"] == "poison_bottle"
    sc = {"scene_id": "s1", "environment": {"location": "interrogation room"}, "visual_prompt": ""}
    sb = {"narration": {"segments": [{"scene_id": "s1", "text": "Detectives questioned him for hours."}]}}
    assert al.background_for(sb, sc, 1960) == "interrogation_room"
    assert al.background_for(sb, sc, 1910) is None                      # época que no encaja: no se usa
    sc2 = {"scene_id": "s1", "environment": {"location": "macro view of particles on moss"}, "visual_prompt": ""}
    assert al.background_for(sb, sc2, 2000) != "museum_hall"           # «art» no casa con «particle»
    from video_engine.providers import render3d as r3
    from video_engine.providers.base import VideoJob
    comp, props = r3.build_props(VideoJob(scene_id="s1", prompt="", duration_s=4, extra={
        "scene": {"staging": {"setting": "lib:interrogation_room"}}, "render_style": "illustrated_2d"}))
    assert props["lib_dir"] == "backgrounds/interiors/police/interrogation_room" and (LIB / props["lib_dir"] / "back.svg").exists()
    from video_engine.scene_catalog import nearest_setting
    assert nearest_setting("lib:interrogation_room") == "lib:interrogation_room"
    assert (REPO / "video_engine" / "render3d" / "public" / "orynax").resolve() == LIB.resolve()
