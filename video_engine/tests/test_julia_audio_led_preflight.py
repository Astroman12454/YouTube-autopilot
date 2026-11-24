"""Review the new Julia Wallace 15-shot candidate WITHOUT starting video."""
import json
from pathlib import Path

from video_engine.preproduction_gate import check
from video_engine.narration_visual_lock import sentences
from video_engine.shot_pacing import reading_floor
from video_engine.evidence_narrative_design import compile_render_payload

ROOT=Path(__file__).resolve().parents[2]
STORY=ROOT / "storyboards/2026-11-24-julia-wallace-audio-led-preflight-en.json"


def candidate():
    return json.loads(STORY.read_text(encoding="utf-8"))


def test_revised_story_covers_all_words_via_actual_scene_specific_visual_anchors():
    sb=candidate()
    assert sb["timing"]=="audio_led"
    assert sb["provenance"]["test_only"] is True
    assert sb["provenance"]["publication_allowed"] is False
    assert sb["provenance"]["narration_visual_lock_required"] is True
    assert sb["target_duration_s"]<=60
    assert len(sb["scenes"])==15==len(sb["narration"]["segments"])
    assert len(sb["cast"])==1
    assert all(s["visual_requirements"]["sound_cues"] for s in sb["scenes"])
    assert reading_floor(sb, sb["scenes"][13]) >= 7
    assert all(sc["narration_visual_lock"]["beats"]
               for sc in sb["scenes"])
    for sc, segment in zip(sb["scenes"],sb["narration"]["segments"]):
        assert sc["scene_id"]==segment["scene_id"]
        assert [b["quote"] for b in sc["narration_visual_lock"]["beats"]] == sentences(segment["text"])


def test_two_different_questions_at_end_have_independent_source_backed_cards():
    sb=candidate()
    sc=sb["scenes"][-1]
    assertions=sc["narrative_evidence"]["nodes"]
    assert {n["claim_id"] for n in assertions} == {"c11","c14"}
    assert len(sc["narration_visual_lock"]["beats"])==3
    assert all(len(beat["anchors"]) == 1 for beat in sc["narration_visual_lock"]["beats"])
    assert {sc["narration_visual_lock"]["beats"][i]["anchors"][0]["trigger"] for i in (1,2)}=={
        "Who made the call","Who killed her"}
    payload=compile_render_payload(sb,sc)
    assert payload["render_ready"],payload
    assert len(payload["nodes"])==3


def test_distance_comparison_in_revised_script_is_a_source_compiled_non_map_graphic():
    sb=candidate()
    sc=sb["scenes"][11]
    assert sc["narrative_evidence"]["preferred_module"]=="distance_fact"
    compiled=compile_render_payload(sb,sc)
    assert compiled["render_ready"],compiled
    assert compiled["module"]=="distance_fact"
    assert compiled["draw_route"] is False
    assert compiled["nodes"][0]["meta"]["distance_label"]=="ABOUT 400 YARDS"


def test_private_candidate_cannot_start_until_complete_preproduction_check():
    sb=candidate()
    report=check(sb)
    assert report["scene_count"] == len(sb["scenes"])
    assert report["start_authorized"] is False
    assert report["publish_authorized"] is False
    # A failing preflight is a legitimate development report, never START.
    # This test intentionally requires all currently KNOWN dependencies.
    if report["blocking"]:
        issues=[
            {"scene":x.get("scene_id","episode"),"code":x.get("code"),
             "detail":str(x.get("detail",""))[:160]}
            for x in report["blocking"]
        ]
        raise AssertionError("AUDIT BLOCKED:\n"+json.dumps(issues,indent=2,ensure_ascii=False))
    assert report["status"]=="READY_FOR_OWNER_REVIEW"
    assert report["ready_for_start_authorization"] is True


def test_private_audio_led_delivers_all_four_source_backed_actor_actions_without_av3():
    """Rehearse the exact procedural mode used for Julia before spending TTS."""
    from video_engine.animation_director import direct
    from video_engine.production_contract import verify_delivered_actions

    sb = candidate()
    words = {}
    durs = {}
    for sc in sb["scenes"]:
        sid = sc["scene_id"]
        narration = next(s["text"] for s in sb["narration"]["segments"] if s["scene_id"] == sid)
        sc["_text"] = narration
        words[sid] = [[round(i * .24, 3), word] for i, word in enumerate(narration.split())]
        durs[sid] = sc["duration_s"]
    sb, report = direct(sb, durs, words, "mystery", av3_on=False)
    assert not report.get("actor2d_errors"), report.get("actor2d_errors")
    verified = verify_delivered_actions(sb)
    assert verified["ready_for_render"], verified["blocking"]
    expected = {"s06": "actor_write", "s07": "actor_walk",
                "s09": "actor_walk", "s13": "actor_sit"}
    for scene in sb["scenes"]:
        sid = scene["scene_id"]
        if sid not in expected:
            continue
        actions = (scene.get("animation") or {}).get("actions") or []
        matching = [a for a in actions if a.get("type") == expected[sid]]
        assert len(matching) == 1, (sid, actions)
        assert matching[0].get("cast_id") == "wallace_illustrative", sid
        if sid in ("s07", "s09"):
            a = matching[0]
            assert a.get("scroll") is True
            assert abs(a["x2"] - a["x"]) / a["dur"] >= .10
        if sid in ("s06", "s07", "s09"):
            sfx = (scene.get("animation") or {}).get("sfx") or []
            assert sfx, (sid, actions)


def test_preproduction_catches_missing_delivered_motion_before_voice(monkeypatch):
    """The old catalog-only preflight passed an episode with missing actions."""
    from video_engine import animation_director

    direct = animation_director.direct

    def broken_direct(*args, **kwargs):
        sb, report = direct(*args, **kwargs)
        scene = next(sc for sc in sb["scenes"] if sc["scene_id"] == "s07")
        scene["animation"]["actions"] = [
            a for a in (scene["animation"].get("actions") or [])
            if a.get("type") != "actor_walk"
        ]
        return sb, report

    monkeypatch.setattr(animation_director, "direct", broken_direct)
    result = check(candidate())
    assert result["status"] == "BLOCKED"
    assert not result["ready_for_start_authorization"]
    assert any(x["scene_id"] == "s07" and x["code"] == "ASSET_MISSING_MOTION"
               for x in result["blocking"]), result["blocking"]
    assert result["delivered_action_preflight"]["voice_credits_spent"] is False
    assert result["delivered_action_preflight"]["media_render_started"] is False


def test_private_sound_is_delivered_and_verified_before_voice():
    """A static inventory alone cannot approve inaudible/phantom evidence cues."""
    report = check(candidate())
    audio = report["delivered_action_preflight"].get("audio_qa") or {}
    assert audio.get("ready_for_render") is True, audio
    assert not audio.get("blocking")
    audible = {row["scene_id"]: row.get("audible") for row in audio.get("scenes", [])}
    assert {"paper", "pin"} <= set(audible["s04"])
    assert "footstep_stone" in audible["s07"]
    assert "footstep_soft" in audible["s09"]
    assert report["delivered_action_preflight"]["voice_credits_spent"] is False


def test_preproduction_rejects_missing_sound_model_before_voice():
    sb = candidate()
    sb["scenes"][3]["visual_requirements"]["sound_cues"] = ["unregistered_ghost_noise"]
    report = check(sb)
    assert report["status"] == "BLOCKED"
    assert any(e["scene_id"] == "s04" and e["code"] in
               ("ASSET_SOUND_UNDELIVERED", "AUDIO_UNRENDERABLE")
               for e in report["blocking"]), report["blocking"]


def test_preproduction_rejects_footsteps_from_wrong_surface_before_voice():
    sb = candidate()
    sb["scenes"][6]["visual_requirements"]["sound_cues"] = ["footstep_gravel"]
    report = check(sb)
    assert report["status"] == "BLOCKED"
    assert any(e["scene_id"] == "s07" and e["code"] in
               ("ASSET_SOUND_NO_ACTION", "AUDIO_PHANTOM_CONTACT")
               for e in report["blocking"]), report["blocking"]


def test_julia_writer_uses_real_desk_anchor_instead_of_floating_paper():
    from video_engine.actor_director import direct_scene, _anchors
    from video_engine.murder_case_sets import recipe_spec
    sb = candidate()
    scene = next(s for s in sb["scenes"] if s["scene_id"] == "s06")
    scene["staging"]["spec"] = recipe_spec("diary_desk")
    surface = next(a for a in _anchors(scene)["surface"] if a["type"] == "desk")
    anim = direct_scene(sb, scene, {"actions": []}, scene["duration_s"], [])
    writer = next(a for a in anim["actions"] if a["type"] == "actor_write")
    assert writer["ox"] == surface["x"]
    assert writer["oy"] == surface["y"]
    assert writer["y"] == surface["floor"]
    assert writer["desk"] is False
    assert abs(writer["x"] - (writer["ox"] - 250 * writer["scale"] / 1080)) < .0001


def test_composed_door_and_writer_projection_regressions():
    src = ROOT / "video_engine/render3d/src"
    composer = (src / "Composer.tsx").read_text()
    scene = (src / "Scene2D.tsx").read_text()
    assert 'const exteriorDoor = it.type === "door" && spec?.kind === "exterior"' in composer
    assert 'if (wy + 70 > rearGround - 30) return null' in composer
    assert 'width={3 * W} height={3 * H} fill="url(#orynax-subject-light)"' in composer
    assert 'if (writingSupport?.layer === "back") zoomFg = zoomBg' in scene
    assert 'else if (writingSupport?.layer === "mid") zoomFg = zoomMid' in scene


def test_reconstruction_does_not_invent_red_connection_from_keyword():
    from video_engine.animation_director import plan_scene
    scene = next(s for s in candidate()["scenes"] if s["scene_id"] == "s11")
    from video_engine.murder_case_sets import recipe_spec
    scene["staging"]["spec"] = recipe_spec("early_call_box_street")
    words = [(i * .25, w) for i, w in enumerate(
        "Police traced the call to a public telephone box".split())]
    anim = plan_scene(scene, words, 4.0, .12, "mystery", 0, {}, [], None)
    assert not any(a["type"] == "connect_line" for a in anim["actions"])
    assert not any(e["sound"] == "string_pull" for e in anim["sfx"])


def test_vehicle_footprint_matches_rendered_geometry():
    from video_engine.stage_guard import composer_solids
    from video_engine.physical_layout import SOLIDS_HALF
    for kind, half in (("car_sedan", 384), ("car_police", 384), ("van", 404)):
        (lo, hi, floor, label), = composer_solids({"items": [
            {"type": kind, "layer": "back", "x": .5, "scale": 1}]})
        assert label == kind
        assert abs((hi-lo) * 1080 / 2 - half) < 1e-6
        assert SOLIDS_HALF[kind] == half
    composer = (ROOT / "video_engine/render3d/src/Composer.tsx").read_text()
    assert 'const rearGround = GEN_GROUND - 115' in composer
    assert 'height={rearGround - top}' in composer
    assert composer.count('cy={-70} r={66}') == 2
