"""No-video tests for grounded within-scene narrated attention pivots."""
from copy import deepcopy
from video_engine.reveal_timing import preflight, apply


def episode(two=False):
    beats=[{"mode":"camera_attention","trigger":"tent",
            "subject":{"kind":"prop","id":"tent"},"claim_id":"c01"}]
    if two:
        beats.append({"mode":"camera_attention","trigger":"rock",
                      "subject":{"kind":"prop","id":"rock"},"claim_id":"c01"})
    return {
        "provenance":{"reveal_timing_required":True},
        "sources":[{"source_id":"newspaper","url":"https://example.org/report"}],
        "claims":[{"claim_id":"c01","status":"verified_fact","source_ids":["newspaper"]}],
        "narration":{"segments":[{"scene_id":"s01",
                                  "text":"Investigators found the tent near a rock.",
                                  "claim_ids":["c01"]}]},
        "scenes":[{"scene_id":"s01","duration_s":5,"shot_type":"reconstruction_3d",
                   "evidence_basis":{"claim_ids":["c01"]},
                   "staging":{"setting":"generated",
                              "spec":{"kind":"exterior","backdrop":"water",
                                      "items":[{"type":"tent","layer":"mid","x":.35},
                                               {"type":"rock","layer":"mid","x":.68}]}},
                   "visual_story":{"role":"discovery",
                                   "claim_ids":["c01"],
                                   "subject":{"kind":"prop","id":"tent"},
                                   "why_this_image":"The tent relates directly to the documented investigation.",
                                   "reveal_beats":beats},
                   "animation":{"version":1,"pattern":"drift",
                                "camera":[{"t":0,"zoom":1.06,"x":0,"y":0}],
                                "actions":[],"sfx":[{"sound":"water_lap","at":.2}],
                                "ambient":["water_shimmer"],"bed":"water_bed"},
                   }],
    }


def aligned(two=False):
    return {"s01":[(.05,"Investigators"),(.3,"found"),(.8,"the"),
                   (1.0,"tent"),(1.4,"near"),(1.8,"a"),(3.0,"rock.")]}


def codes(report):
    return {x["code"] for x in report["blocking"]+report["review"]}


def test_reveal_is_actual_camera_keyframe_change_not_report_only():
    sb=episode()
    before=deepcopy(sb)
    ready=preflight(sb)
    assert ready["ready_for_timing"]
    assert sb==before
    status=apply(sb,aligned(),{"s01":5.},alignment_method="whisper",confirmed_by_scene={"s01":set(range(7))})
    assert status["ready_for_render"],status
    assert status["changed"]==1
    cam=sb["scenes"][0]["animation"]
    assert cam["pattern"]=="timed_attention"
    assert len(cam["camera"])==4
    assert cam["camera"][0]["t"]==0
    assert cam["camera"][-1]["t"]==5.
    assert sb["scenes"][0]["timed_attention"][0]["narrated_onset_s"]==1.12
    assert cam["actions"]==before["scenes"][0]["animation"]["actions"]
    assert cam["sfx"]==before["scenes"][0]["animation"]["sfx"]
    assert sb["scenes"][0]["staging"]==before["scenes"][0]["staging"]


def test_two_cues_shift_attention_to_distinct_existing_objects():
    sb=episode(two=True)
    report=apply(sb,aligned(),{"s01":5},alignment_method="whisper",confirmed_by_scene={"s01":set(range(7))})
    assert report["ready_for_render"],report
    assert sb["scenes"][0]["animation"]["camera"][-2]["x"]>0
    assert len(sb["scenes"][0]["animation"]["camera"])==6
    assert [e["subject"] for e in report["scenes"][0]["events"]]==["tent","rock"]


def test_gapped_and_missing_word_timings_fail_closed_not_guessed():
    sb=episode()
    result=apply(sb,{},{"s01":5},alignment_method="whisper",confirmed_by_scene={"s01":set(range(7))})
    assert "REVEAL_NO_TIMINGS" in codes(result)
    assert sb["scenes"][0]["animation"]["pattern"]=="drift"
    sb=episode()
    result=apply(sb,{"s01":[(.3,"tentative"),(.9,"forest")]},{"s01":5},alignment_method="whisper",confirmed_by_scene={"s01":set(range(7))})
    assert "REVEAL_NO_MATCH" in codes(result)


def test_unverified_cue_claim_and_absent_prop_block_before_any_tts():
    sb=episode()
    sb["claims"][0]["status"]="unverified"
    assert "REVEAL_UNVERIFIED" in codes(preflight(sb))
    sb=episode()
    sb["scenes"][0]["visual_story"]["reveal_beats"][0]["subject"]["id"]="murder_weapon"
    assert "REVEAL_NOT_DRAWABLE" in codes(preflight(sb))


def test_narration_must_contain_verbatim_phrase():
    sb=episode()
    sb["scenes"][0]["visual_story"]["reveal_beats"][0]["trigger"]="the damaged tent"
    assert "REVEAL_NOT_SPOKEN" in codes(preflight(sb))


def test_actor_follow_camera_and_real_motion_always_win():
    sb=episode()
    sb["scenes"][0]["animation"]["pattern"]="follow_actor"
    out=apply(sb,aligned(),{"s01":5},alignment_method="whisper",confirmed_by_scene={"s01":set(range(7))})
    assert "REVEAL_MOTION_CONFLICT" in codes(out)
    assert sb["scenes"][0]["animation"]["pattern"]=="follow_actor"
    sb=episode()
    sb["scenes"][0]["animation"]["actions"]=[{"type":"actor_walk","at":.3}]
    assert "REVEAL_MOTION_CONFLICT" in codes(apply(sb,aligned(),{"s01":5},alignment_method="whisper",confirmed_by_scene={"s01":set(range(7))}))


def test_two_cues_must_not_conflict_with_each_other():
    sb=episode(two=True)
    compressed={"s01":[(.02,"Investigators"),(.3,"found"),(.5,"the"),
                      (1,"tent"),(1.2,"near"),(1.4,"a"),(1.7,"rock")]}
    report=apply(sb,compressed,{"s01":5},alignment_method="whisper",confirmed_by_scene={"s01":set(range(7))})
    assert "REVEAL_CUE_COLLISION" in codes(report)
    assert sb["scenes"][0]["animation"]["pattern"]=="drift"


def test_ambiguous_duplicate_rendered_subject_is_rejected():
    sb=episode()
    spec=sb["scenes"][0]["staging"]["spec"]
    spec["items"].append({"type":"tent","layer":"back","x":.52})
    assert "REVEAL_NOT_DRAWABLE" in codes(preflight(sb))


def test_legacy_storyboards_are_not_modified_by_opt_in_feature():
    sb=episode()
    sb["provenance"]={}
    before=deepcopy(sb)
    report=apply(sb,aligned(),{"s01":5},alignment_method="whisper",confirmed_by_scene={"s01":set(range(7))})
    assert report["required"] is False
    assert sb==before


def test_opening_timing_too_close_to_cut_rejected():
    sb=episode()
    words={"s01":[(.1,"tent"),(.2,"Investigators")]}
    report=apply(sb,words,{"s01":5},alignment_method="whisper",confirmed_by_scene={"s01":set(range(7))})
    assert "REVEAL_OUT_OF_WINDOW" in codes(report)


def test_no_reveal_creates_a_fake_document_or_new_actor():
    sb=episode()
    before=deepcopy(sb["scenes"][0])
    apply(sb,aligned(),{"s01":5},alignment_method="whisper",confirmed_by_scene={"s01":set(range(7))})
    assert sb["scenes"][0]["staging"]==before["staging"]
    assert sb["scenes"][0]["animation"]["ambient"]==before["animation"]["ambient"]
    assert sb["scenes"][0]["animation"]["bed"]==before["animation"]["bed"]
    assert "evidence_highlight" not in str(sb["scenes"][0]["animation"]["actions"])


def test_proportional_word_timing_never_drives_a_reveal():
    sb=episode()
    report=apply(sb,aligned(),{"s01":5},alignment_method="proportional")
    assert "REVEAL_APPROXIMATE_ALIGN" in codes(report)
    assert sb["scenes"][0]["animation"]["pattern"]=="drift"


def test_authored_director_camera_is_never_overwritten():
    sb=episode()
    result=apply(sb,aligned(),{"s01":5},alignment_method="whisper",confirmed_by_scene={"s01":set(range(7))},
                 protected_scene_ids=["s01"])
    assert "REVEAL_AUTHORED_CONFLICT" in codes(result)
    assert sb["scenes"][0]["animation"]["pattern"]=="drift"


def test_word_alignment_must_match_entire_two_word_phrase():
    sb=episode()
    sb["scenes"][0]["visual_story"]["reveal_beats"][0]["trigger"]="the tent"
    assert preflight(sb)["ready_for_timing"]
    report=apply(sb,aligned(),{"s01":5},alignment_method="whisper",confirmed_by_scene={"s01":set(range(7))})
    assert report["ready_for_render"],report
    assert sb["scenes"][0]["timed_attention"][0]["narrated_onset_s"]==.92


def test_opted_in_story_with_no_sourced_attention_cue_fails_before_tts():
    sb=episode()
    sb["scenes"][0]["visual_story"]["reveal_beats"]=[]
    report=preflight(sb)
    assert "REVEAL_EPISODE_EMPTY" in codes(report)
    assert not report["ready_for_timing"]


def test_story_builder_transfers_reveal_contract_to_final_storyboard():
    from video_engine.story_builder import build
    script={
        "case_id":"example-lake",
        "case":{"title":"Example Lake","event_date":"1960-06-04",
                "judicial_status_checked_at":"2026-11-23"},
        "sources":[{"source_id":"archive","url":"https://example.org/archival",
                    "title":"Archive","publisher":"Archive"}],
        "claims":[{"claim_id":"c01","status":"verified_fact",
                   "source_ids":["archive"],"text":"A tent appeared in a record."}],
        "sentences":[{"text":"The report mentioned a tent by the lake.",
                      "claim_ids":["c01"]}],
    }
    plan={
        "episode_id":"2026-11-23-example-lake-01-en",
        "direction_contract_version":2,
        "reveal_contract_version":1,
        "shots":{"s01":{
            "recipe":"lake_campsite",
            "visual_story":{
                "role":"orientation",
                "subject":{"kind":"prop","id":"tent"},
                "claim_ids":["c01"],
                "why_this_image":"A real tent illustrates the documented camp.",
                "reveal_beats":[{
                    "mode":"camera_attention","trigger":"tent",
                    "subject":{"kind":"prop","id":"tent"},"claim_id":"c01"
                }]}}}
    }
    storyboard=build(script,plan)
    assert storyboard["provenance"]["reveal_timing_required"] is True
    assert storyboard["scenes"][0]["visual_story"]["reveal_beats"][0]["trigger"]=="tent"
    assert preflight(storyboard)["ready_for_timing"]


def test_two_cues_on_same_spoken_word_are_rejected():
    sb=episode(two=True)
    sb["scenes"][0]["visual_story"]["reveal_beats"][1]["trigger"]="tent"
    report=apply(sb,aligned(),{"s01":5},alignment_method="whisper",confirmed_by_scene={"s01":set(range(7))})
    assert "REVEAL_CUE_COLLISION" in codes(report)


def test_incorrect_render_provider_does_not_bypass_missing_word_alignment():
    sb=episode()
    assert "REVEAL_APPROXIMATE_ALIGN" in codes(
        apply(sb,aligned(),{"s01":5},alignment_method=None))


def test_whisper_interpolated_word_cannot_trigger_a_camera_event():
    sb=episode()
    proof={"s01":{0,1,2,4,5,6}}  # tent index 3 was interpolated
    result=apply(sb,aligned(),{"s01":5},alignment_method="whisper",
                 confirmed_by_scene=proof)
    assert "REVEAL_UNCONFIRMED_WORD" in codes(result)
    assert sb["scenes"][0]["animation"]["pattern"]=="drift"


def test_confirmed_word_provenance_file_roundtrip(tmp_path):
    import json
    from video_engine.reveal_timing import load_confirmed_indices
    path=tmp_path/"words.json"
    path.write_text(json.dumps([{"scene_id":"s01",
                                 "words":[[0.1,"the"],[0.2,"tent"]],
                                 "confirmed_indices":[0,1]}]))
    assert load_confirmed_indices(path)=={"s01":{0,1}}
    path.write_text(json.dumps([{"scene_id":"s01","confirmed_indices":[-1]}]))
    assert load_confirmed_indices(path)=={}


def test_repeated_spoken_phrase_must_choose_an_explicit_occurrence():
    sb=episode()
    sb["narration"]["segments"][0]["text"] = (
        "Investigators found the tent, and later returned to the tent.")
    report=preflight(sb)
    assert "REVEAL_AMBIGUOUS_CUE" in codes(report)
    sb["scenes"][0]["visual_story"]["reveal_beats"][0]["occurrence"]=2
    report=preflight(sb)
    assert report["ready_for_timing"],report


def test_selected_second_mention_cannot_slide_back_to_first_confirmed_one():
    sb=episode()
    sb["narration"]["segments"][0]["text"] = (
        "Investigators found the tent, and later returned to the tent.")
    sb["scenes"][0]["visual_story"]["reveal_beats"][0]["occurrence"]=2
    words={"s01":[(.1,"Investigators"),(.2,"found"),(.4,"the"),
                  (1.,"tent"),(1.3,"and"),(1.6,"later"),
                  (1.8,"returned"),(2.1,"to"),(2.3,"the"),(2.6,"tent")]}
    report=apply(sb,words,{"s01":5.},alignment_method="whisper",
                 confirmed_by_scene={"s01":set(range(9))})
    assert "REVEAL_UNCONFIRMED_WORD" in codes(report)
    assert sb["scenes"][0]["animation"]["pattern"]=="drift"
    report=apply(sb,words,{"s01":5.},alignment_method="whisper",
                 confirmed_by_scene={"s01":set(range(10))})
    assert report["ready_for_render"],report
    assert sb["scenes"][0]["timed_attention"][0]["narrated_onset_s"]==2.72


def test_camera_does_not_leave_initial_composition_before_word_onset():
    sb=episode()
    report=apply(sb,aligned(),{"s01":5},alignment_method="whisper",
                 confirmed_by_scene={"s01":set(range(7))})
    assert report["ready_for_render"],report
    keys=sb["scenes"][0]["animation"]["camera"]
    assert keys[0]["t"]==0
    assert keys[1]["t"]==1.12
    assert keys[0]["x"]==keys[1]["x"]
    assert keys[0]["y"]==keys[1]["y"]
    assert keys[0]["zoom"]==keys[1]["zoom"]
    assert keys[2]["t"] > keys[1]["t"]


def test_a_bad_later_scene_rolls_back_every_prepared_reveal():
    sb=episode()
    second=deepcopy(sb["scenes"][0])
    second["scene_id"]="s02"
    second["evidence_basis"]["claim_ids"]=["c01"]
    sb["scenes"].append(second)
    sb["narration"]["segments"].append({
        "scene_id":"s02","text":"Investigators found the tent near a rock.",
        "claim_ids":["c01"]})
    before=deepcopy(sb)
    # s01 is perfectly aligned, but s02 has no word timing. No partial edits.
    report=apply(sb,aligned(),{"s01":5.,"s02":5.},
                 alignment_method="whisper",
                 confirmed_by_scene={"s01":set(range(7))})
    assert "REVEAL_NO_TIMINGS" in codes(report)
    assert report["changed"]==0
    assert report["discarded_prepared_scenes"]==1
    assert sb==before


def test_confirmed_indices_accumulate_across_multiple_segments_in_one_scene(tmp_path):
    import json
    from video_engine.reveal_timing import load_confirmed_indices
    path=tmp_path/"words.json"
    path.write_text(json.dumps([
        {"scene_id":"s01","words":[[.1,"the"],[.3,"tent"]],
         "confirmed_indices":[0,1]},
        {"scene_id":"s01","words":[[.2,"by"],[.5,"lake"]],
         "confirmed_indices":[1]},
        {"scene_id":"s02","words":[[.4,"rock"]],
         "confirmed_indices":[0]},
    ]))
    result=load_confirmed_indices(path)
    assert result=={"s01":{0,1,3},"s02":{0}}


def test_occurrence_rejects_noninteger_or_out_of_range_input():
    sb=episode()
    sb["scenes"][0]["visual_story"]["reveal_beats"][0]["occurrence"]=True
    assert "REVEAL_OCCURRENCE" in codes(preflight(sb))
    sb["scenes"][0]["visual_story"]["reveal_beats"][0]["occurrence"]=2
    assert "REVEAL_OCCURRENCE" in codes(preflight(sb))


def test_late_camera_reveal_must_stay_readable_before_cut():
    sb=episode()
    # At 4.15 + 0.12 seconds in a 5s scene, the camera would settle
    # with fewer than 0.35 seconds for the viewer to inspect the real tent.
    words={"s01":[(.1,"Investigators"),(.3,"found"),(.5,"the"),
                  (4.15,"tent"),(4.3,"near"),(4.4,"a"),(4.5,"rock")]}
    prior=deepcopy(sb)
    result=apply(sb,words,{"s01":5.},alignment_method="whisper",
                 confirmed_by_scene={"s01":set(range(7))})
    assert "REVEAL_OUT_OF_WINDOW" in codes(result)
    assert result["changed"]==0
    assert sb==prior


def test_successful_reveal_reports_minimum_readable_hold():
    sb=episode()
    result=apply(sb,aligned(),{"s01":5},alignment_method="whisper",
                 confirmed_by_scene={"s01":set(range(7))})
    assert result["ready_for_render"],result
    cue=result["scenes"][0]["events"][0]
    assert cue["readable_hold_s"]>=.35
    assert cue["focus_settled_s"]<5
