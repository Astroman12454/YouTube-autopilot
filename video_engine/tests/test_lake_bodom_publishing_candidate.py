"""Lake Bodom murder case: 45s real animated ORYNAX preview preflight.

No victim violence, no implied guilt for acquitted survivor, no publication.
"""
import json
from pathlib import Path

from video_engine.scene_catalog import preflight
from video_engine.validate import validate_storyboard
from video_engine.visual_gate import lint_storyboard, blocking

ROOT = Path(__file__).resolve().parents[2]
STORY = ROOT / "storyboards/2026-11-23-lake-bodom-1960-01-en.json"


def load():
    return json.loads(STORY.read_text(encoding="utf-8"))


def test_lake_bodom_source_gate_and_acquittal():
    sb = load()
    assert validate_storyboard(sb) == []
    assert sb["case"]["judicial_status"] == "unsolved"
    assert sb["case"]["judicial_status_source_ids"]
    assert sb["provenance"]["publication_allowed"] is False
    assert sb["provenance"]["test_only"] is True
    claims = {x["claim_id"]: x for x in sb["claims"]}
    sources = {x["source_id"]: x for x in sb["sources"]}
    assert len(sources) >= 2
    assert all(x["source_ids"] and set(x["source_ids"]) <= sources.keys()
               for x in claims.values())
    # Independent publications corroborate the missing weapon; the
    # preserved tent is also documented by the Finnish Police Museum itself.
    assert len({sources[s]["independence_group"] for s in claims["c06"]["source_ids"]}) >= 2
    assert any(sources[s].get("primary") for s in claims["c07"]["source_ids"])
    assert "police_museum_2023" in sources
    assert "acquitted" in sb["narration"]["full_text"].lower()
    assert "guilty" not in sb["narration"]["full_text"].lower()
    assert sb["style"]["violence_level"] == "none"


def test_nine_animatable_staged_shots_not_chess_or_slides():
    sb = load()
    assert len(sb["scenes"]) == 9
    assert sb["target_duration_s"] == 45
    assert sum(x["duration_s"] for x in sb["scenes"]) == 45
    assert all(x["shot_type"] == "reconstruction_3d" for x in sb["scenes"])
    assert all(x["staging"]["setting"] == "generated"
               and x["staging"]["spec_locked"] is True
               and len(x["staging"]["spec"]["items"]) >= 3
               for x in sb["scenes"])
    assert sum(x["staging"]["spec"]["kind"] == "exterior" for x in sb["scenes"]) >= 7
    assert len({x["staging"]["recipe_id"] for x in sb["scenes"]}) >= 4
    assert sum(any(f.get("walk_to") for f in x["staging"]["figures"])
               for x in sb["scenes"]) >= 4
    assert all(len(x["staging"]["figures"]) <= 2 for x in sb["scenes"])
    assert not any("chess" in (x["environment"]["location"] + " " + x["visual_prompt"]).lower()
                   for x in sb["scenes"])
    checked, _, warnings = preflight(sb)
    assert not any(str(w).startswith("BLOCKING") for w in warnings), warnings
    assert all(x["staging"]["spec_locked"] for x in checked["scenes"])


def test_retention_and_safety_gate():
    sb = load()
    issues = blocking(lint_storyboard(sb))
    assert not issues, issues
    script = sb["narration"]["full_text"].lower()
    assert "three were dead" in script
    assert "who attacked" in script
    assert not any(t in script for t in ["stabbed", "slashed", "bloody", "axe", "knife"])
    assert not any("attack" in x["character_action"].lower()
                   and "no" not in x["character_action"].lower()
                   for x in sb["scenes"])


def test_strict_preproduction_assets_are_ready_before_render():
    from video_engine.production_contract import prepare
    episode, report = prepare(load())
    assert report["required"] is True
    assert report["ready_for_render"], report["blocking"]
    assert len(report["scenes"]) == 9
    assert all(sc.get("visual_requirements", {}).get("evidence_claim_ids")
               for sc in episode["scenes"])
    assert sum(sc["staging"]["spec"]["kind"] == "exterior"
               for sc in episode["scenes"]) >= 7
    assert sum("actor_walk" in sc["actions"] for sc in report["scenes"]) == 4
