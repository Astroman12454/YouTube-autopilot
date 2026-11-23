"""ORYNAX owner-controlled script -> materials -> START workflow.

Zero-video, zero-TTS, zero-provider checks; all authorizations are fixtures.
"""
from copy import deepcopy
import json
from pathlib import Path

import pytest

from video_engine import preproduction_gate as gate
from video_engine.production_contract import prepare
from video_engine.tests.test_production_contract import sample


def hypothetical_ready(monkeypatch):
    """The gate contract tests need not call real expensive catalog validators."""
    monkeypatch.setattr(
        gate, "readiness_run",
        lambda _sb: ({}, {"ready_for_render": True,
                         "blocking": [], "review": [], "scenes": []}))


def complete_script():
    sb = sample()
    sb["episode_id"] = "orynax-preproduction-test-01"
    sb["narration"]["full_text"] = sb["narration"]["segments"][0]["text"]
    return sb


def errors(report):
    return {x.get("code") for x in report["blocking"]}


def test_all_real_true_crime_renders_need_check_including_private_previews():
    sb = complete_script()
    assert gate.requires_check(sb,"render3d")
    assert gate.requires_check(sb,"veo-3.1-lite")
    sb["provenance"]["test_only"] = True
    assert gate.requires_check(sb,"render3d")
    assert not gate.requires_check(sb,"render3d", plan_only=True)
    assert not gate.requires_check(sb,"mock")


def test_check_is_cost_free_and_reports_each_scenes_materials_not_approval(monkeypatch):
    hypothetical_ready(monkeypatch)
    sb = complete_script()
    frozen=deepcopy(sb)
    report=gate.check(sb)
    assert sb == frozen
    assert report["status"] == "READY_FOR_OWNER_REVIEW"
    assert report["ready_for_start_authorization"] is True
    assert report["start_authorized"] is False
    assert report["publish_authorized"] is False
    assert report["scenes"][0]["requirements"]["objects"] == ["pine","tent"]
    assert report["scenes"][0]["requirements"]["animations"] == ["actor_walk"]
    assert report["scenes"][0]["requirements"]["sounds"] == ["water_lap"]
    assert report["scenes"][0]["status"] == "CHECKED"
    assert report["engine_sha256"]
    assert report["storyboard_sha256"]


def test_check_reports_missing_actionable_sound_and_geometry_in_real_validator():
    sb = complete_script()
    sc=sb["scenes"][0]
    sc["visual_requirements"]["props"].append("fabricated_unknown_prop")
    sc["visual_requirements"]["cast_ids"].append("missing_character")
    sc["visual_requirements"]["actions"].append("actor_teleports")
    sc["visual_requirements"]["sound_cues"].append("sound_that_does_not_exist")
    report=gate.check(sb)
    assert report["status"] == "BLOCKED"
    assert report["ready_for_start_authorization"] is False
    assert report["start_authorized"] is False
    scene=report["scenes"][0]
    assert scene["status"] == "BLOCKED"
    codes={m["code"] for m in scene["missing"]}
    assert {"ASSET_MISSING_MODEL","ASSET_ACTOR","ASSET_ACTION","ASSET_SOUND"} <= codes
    assert any(m["fix"] for m in scene["missing"])


def test_finished_script_is_required_not_just_an_empty_case_plan(monkeypatch):
    hypothetical_ready(monkeypatch)
    sb=complete_script()
    sb["narration"]["segments"]=[]
    report=gate.check(sb)
    assert "PREPRODUCTION_SCRIPT_MISSING" in errors(report)
    assert not report["ready_for_start_authorization"]


def test_real_evidence_sound_in_inventory_must_actually_be_generated():
    from video_engine.tests.test_narrative_evidence_production import fixture
    sb=fixture("document_reveal")
    scene=sb["scenes"][0]
    scene["visual_requirements"]={
        "props":[],"cast_ids":[],"actions":[],
        "sound_cues":["phone_ring"],
        "evidence_claim_ids":["c1"],
    }
    _,out=prepare(sb,strict=True)
    assert "ASSET_SOUND_UNDELIVERED" in {e["code"] for e in out["blocking"]}
    scene["visual_requirements"]["sound_cues"]=["paper"]
    _,out=prepare(sb,strict=True)
    assert "ASSET_SOUND_UNDELIVERED" not in {e["code"] for e in out["blocking"]}


def test_authorize_requires_explicit_owner_action(monkeypatch):
    hypothetical_ready(monkeypatch)
    sb=complete_script()
    report=gate.check(sb)
    with pytest.raises(ValueError,match="CONFIRMATION"):
        gate.authorize(sb,report,"")
    with pytest.raises(ValueError,match="CONFIRMATION"):
        gate.authorize(sb,report,"YES")
    permit=gate.authorize(sb,report,"INICIAR")
    assert permit["status"]==gate.APPROVAL_MARKER
    assert permit["publish_authorized"] is False
    assert permit["permission"]=="EPISODE_RENDER_ONLY"


def test_real_start_requires_owner_receipt_not_just_passed_static_tests(monkeypatch):
    hypothetical_ready(monkeypatch)
    sb=complete_script()
    report=gate.check(sb)
    assert not gate.validate_launch(sb,None)["approved"]
    assert "PREPRODUCTION_START_BLOCKED" in gate.validate_launch(sb,None)["errors"][0]
    assert report["start_authorized"] is False


def test_unmodified_checked_script_and_engine_accept_same_owner_receipt(monkeypatch,tmp_path):
    hypothetical_ready(monkeypatch)
    sb=complete_script()
    approval=gate.authorize(sb,gate.check(sb),"INICIAR")
    token=tmp_path/"start.json"
    token.write_text(json.dumps(approval),encoding="utf-8")
    good=gate.validate_launch(sb,token)
    assert good["approved"] is True
    assert good["resource_check"]["scene_count"] == 1
    assert good["publication_authorized"] is False


def test_any_changed_script_or_required_sound_invalidates_owner_receipt(monkeypatch,tmp_path):
    hypothetical_ready(monkeypatch)
    sb=complete_script()
    approval=gate.authorize(sb,gate.check(sb),"INICIAR")
    path=tmp_path/"approved.json"
    path.write_text(json.dumps(approval),encoding="utf-8")
    sb["scenes"][0]["visual_requirements"]["sound_cues"]=["new_unapproved_sound"]
    response=gate.validate_launch(sb,path)
    assert not response["approved"]
    assert "PREPRODUCTION_START_BLOCKED" in response["errors"][0]


def test_renderer_or_sound_library_change_invalidates_receipt(monkeypatch,tmp_path):
    hypothetical_ready(monkeypatch)
    sb=complete_script()
    approval=gate.authorize(sb,gate.check(sb),"INICIAR")
    path=tmp_path/"approved.json"
    path.write_text(json.dumps(approval),encoding="utf-8")
    monkeypatch.setattr(gate,"engine_signature",lambda *_a,**_k:"new-engine-version")
    response=gate.validate_launch(sb,path)
    assert response["approved"] is False
    assert "PREPRODUCTION_START_BLOCKED" in response["errors"][0]


def test_unready_script_cannot_be_authorized_even_with_an_approval_word():
    sb=complete_script()
    sb["scenes"][0]["visual_requirements"]["props"].append("unknown_prop")
    blocked=gate.check(sb)
    with pytest.raises(ValueError,match="NOT_READY_OR_STALE"):
        gate.authorize(sb,blocked,"INICIAR")


def test_modified_checked_report_cannot_be_approved(monkeypatch):
    hypothetical_ready(monkeypatch)
    sb=complete_script()
    report=gate.check(sb)
    report["status"]="BLOCKED"
    with pytest.raises(ValueError,match="NOT_READY_OR_STALE"):
        gate.authorize(sb,report,"INICIAR")


def test_missing_authorization_file_never_fails_open():
    result=gate.validate_launch(complete_script(),"/does/not/exist/preflight.json")
    assert not result["approved"]
    assert result["errors"]


def test_production_entry_checks_receipt_before_any_tts_paid_ai_or_scene_render():
    src=(Path(__file__).resolve().parents[1]/"generator.py").read_text()
    assert src.index("permit = validate_launch(sb, start_authorization)") < src.index(
        "    # Imágenes de referencia: se reservan en el presupuesto antes de generarse")
    assert src.index("permit = validate_launch(sb, start_authorization)") < src.index(
        "    generate_scenes(sb, plan, provider, state, budget, refs, run_dir, log")
    assert 'ap.add_argument("--start-authorization"' in src


def test_existing_sound_without_corresponding_physical_action_is_missing_resource():
    sb=complete_script()
    req=sb["scenes"][0]["visual_requirements"]
    req["sound_cues"]=["metal_scrape"]  # supported, but a tent walk never scrapes metal
    _,report=prepare(sb,strict=True)
    assert "ASSET_SOUND_NO_ACTION" in {e["code"] for e in report["blocking"]}
    req["actions"].append("grate_open")
    _,report=prepare(sb,strict=True)
    assert "ASSET_SOUND_NO_ACTION" not in {e["code"] for e in report["blocking"]}


def test_water_sound_requires_an_actual_visible_water_source():
    sb=complete_script()
    sc=sb["scenes"][0]
    sc["environment"]["location"]="Interior records archive"
    sc["staging"]["setting"]="generated"
    sc["staging"]["recipe_id"]="police_archive"
    from video_engine.murder_case_sets import recipe_spec
    sc["staging"]["spec"]=recipe_spec("police_archive")
    sc["staging"]["spec_locked"]=True
    _,report=prepare(sb,strict=True)
    assert "ASSET_SOUND_SOURCE" in {e["code"] for e in report["blocking"]}


def test_renderer_cannot_start_without_approval_even_if_all_other_tests_are_mocked(monkeypatch,tmp_path):
    from video_engine import generator
    sb=complete_script()
    monkeypatch.setattr(generator, "load_storyboard", lambda _path: sb)
    monkeypatch.setattr(generator, "validate_storyboard", lambda _sb: [])
    def forbidden(*_a,**_k):
        pytest.fail("Video/voice/provider must never be reached without approved inventory")
    monkeypatch.setattr(generator, "get_provider", forbidden)
    monkeypatch.setattr(generator, "build_narration", forbidden)
    monkeypatch.setattr(generator, "generate_scenes", forbidden)
    m=generator.run("no-render.json", "render3d", str(tmp_path),None,
                    use_whisper=False,allow_voice_fallback=False,plan_only=False)
    assert m["status"] == "review_required"
    assert not m["preproduction_start"]["approved"]
    assert any("PREPRODUCTION_START_BLOCKED" in e for e in m["errors"])
    assert m["ready_for_publish"] is False


def test_invalid_visual_requirements_are_reported_not_crashed(monkeypatch):
    hypothetical_ready(monkeypatch)
    sb=complete_script()
    sb["scenes"][0]["visual_requirements"]["props"]=[{"not_a_real_object":"wrong"}]
    report=gate.check(sb)
    assert report["scenes"][0]["requirements"]["objects"]==[]
    assert report["start_authorized"] is False


def test_current_julia_wallace_script_cannot_start_with_unprepared_scene_assets():
    path=Path(__file__).resolve().parents[2] / "storyboards" / (
        "2026-11-23-julia-wallace-telephone-01-en.json")
    sb=json.loads(path.read_text(encoding="utf-8"))
    frozen=deepcopy(sb)
    report=gate.check(sb)
    assert sb==frozen
    assert report["status"]=="BLOCKED"
    assert report["start_authorized"] is False
    assert report["scene_count"] == 8
    assert all(sc["not_declared"] for sc in report["scenes"])
    assert "ASSET_BRIEF" in errors(report)
    assert any(e.get("code")=="NVL_MISSING" for e in report["blocking"])
