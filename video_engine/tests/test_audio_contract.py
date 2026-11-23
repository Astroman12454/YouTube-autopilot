"""No-video tests for ORYNAX research-driven soundtrack guarantees."""
import numpy as np
from video_engine import synced_audio
from video_engine.audio_contract import enforce
from video_engine.actor_director import _floor_sound
from video_engine.sound_design import EVENTS, SR, render_scene


def scene(*, backdrop="water", cues=None, actions=None, sfx=None, floor="grass"):
    return {
        "scene_id": "s01",
        "shot_type": "reconstruction_3d",
        "environment": {"location": "Lake Bodom shore" if backdrop == "water"
                        else "Windowless archive room"},
        "staging": {"setting": "generated", "spec": {
            "kind": "exterior" if backdrop == "water" else "interior",
            "backdrop": backdrop, "floor": {"style": floor},
        }},
        "visual_requirements": {"sound_cues": cues or []},
        "animation": {"version": 1, "actions": actions or [],
                      "sfx": sfx or [], "bed": None},
    }


def episode(shot):
    return {"provenance": {"asset_preflight_required": True}, "scenes": [shot]}


def codes(report):
    return {x["code"] for x in report["blocking"]}


def test_lakeshore_has_real_audio_source_and_continuous_bed():
    shot = scene(cues=["water_lap"])
    report = enforce(episode(shot), {"s01": 5.0})
    assert report["ready_for_render"], report
    assert shot["animation"]["bed"] == "water_bed"
    assert [e["sound"] for e in shot["animation"]["sfx"]] == ["water_lap"]
    assert len(report["added"]) == 1
    left, right = render_scene(shot["animation"], 5.0)
    assert len(left) == len(right) == 5 * SR
    assert np.max(np.abs(left)) > 0.0001
    enforce(episode(shot), {"s01": 5.0})
    assert len(shot["animation"]["sfx"]) == 1  # no duplicate ambient effects


def test_water_effect_is_blocked_when_the_landscape_has_no_water():
    shot = scene(backdrop="none", cues=["water_lap"])
    report = enforce(episode(shot), {"s01": 5})
    assert "AUDIO_WRONG_ENVIRONMENT" in codes(report)
    assert not shot["animation"]["sfx"]


def test_film_score_swell_is_at_cut_end_and_only_once():
    shot = scene(cues=["tension_swell"])
    report = enforce(episode(shot), {"s01": 5})
    assert report["ready_for_render"]
    assert shot["animation"]["sfx"][0]["at"] == 3.2
    assert shot["animation"]["sfx"][0]["sound"] in EVENTS


def test_historical_paper_does_not_rustle_without_visible_contact():
    shot = scene(cues=["paper_slide"], sfx=[{"sound": "paper_slide", "at": 1, "gain_db": -15}])
    assert "AUDIO_PHANTOM_CONTACT" in codes(enforce(episode(shot), {"s01": 5}))
    # No sound request alone can materialize moving paperwork.
    shot["animation"]["sfx"] = []
    assert "AUDIO_PHANTOM_CONTACT" in codes(enforce(episode(shot), {"s01": 5}))


def test_walk_footsteps_match_the_actual_phase_and_stop_at_arrival():
    action = {"type": "actor_walk", "at": .1, "x": .28, "x2": .55, "period": 1,
              "scale": .96, "amp": 1, "footstep_sound": "footstep_soft"}
    fx = synced_audio.events_for_action(action, 5)
    shot = scene(actions=[action], sfx=fx)
    result = enforce(episode(shot), {"s01": 5})
    assert result["ready_for_render"], result
    assert fx[-1]["at"] < synced_audio._movement_end(action, 5, False)
    # Shift just one cue by more than a frame: pre-render QC must catch it.
    shot["animation"]["sfx"][0]["at"] += .14
    assert "AUDIO_DESYNC" in codes(enforce(episode(shot), {"s01": 5}))


def test_all_event_onsets_must_be_inside_real_scene_duration():
    shot = scene(sfx=[{"sound": "water_lap", "at": 5, "gain_db": -18}])
    assert "AUDIO_OUT_OF_SHOT" in codes(enforce(episode(shot), {"s01": 5}))


def test_generated_sets_sound_like_actual_soil_stone_and_wood():
    assert _floor_sound("generated", {"floor": {"style": "grass"}}) == "footstep_soft"
    assert _floor_sound("generated", {"floor": {"style": "dirt"}, "weather": "clear"}) == "footstep_soft"
    assert _floor_sound("generated", {"floor": {"style": "dirt"}, "weather": "rain"}) == "footstep_mud"
    assert _floor_sound("generated", {"floor": {"style": "concrete"}}) == "footstep_stone"
    assert _floor_sound("generated", {"floor": {"style": "wood"}}) == "footstep_wood"
    assert all(_floor_sound("generated", {"floor": {"style": typ}}) in EVENTS
               for typ in ("grass", "dirt", "concrete", "wood"))


def test_legacy_mode_leaves_audio_unmodified():
    shot = scene(cues=["water_lap"])
    sb = {"provenance": {}, "scenes": [shot]}
    report = enforce(sb, {"s01": 5})
    assert report["checked"] is False
    assert not shot["animation"]["sfx"]
