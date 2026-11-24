"""Verified speech drives actual Remotion evidence frames and physical cameras.

All tests pure / synthetic. No TTS, video generation, upload or network.
"""
from copy import deepcopy
from pathlib import Path

from video_engine import evidence_motion
from video_engine.narration_choreography import apply
from video_engine.evidence_narrative_design import compile_render_payload
from video_engine.tests.test_narration_visual_lock import julia_scene, anchor
from video_engine.tests.test_narrative_evidence_production import fixture
from video_engine.murder_case_sets import recipe_spec


def codes(report):
    return {x["code"] for x in report["blocking"]}


def chronology():
    sb = fixture("timeline_build")
    first, second = "First finding was documented.", "Second finding was documented."
    sb["claims"][0]["text"] = first
    sb["claims"][1]["text"] = second
    sb["narration"]["segments"] = [{
        "scene_id": "s01", "text": first + " " + second,
        "claim_ids": ["c1", "c2"]}]
    scene = sb["scenes"][0]
    scene["narration_visual_lock"] = {"beats": [
        {"quote": first, "claim_ids": ["c1"], "anchors": [
            anchor("physical_detail", "evidence_node", "n1", "c1")]},
        {"quote": second, "claim_ids": ["c2"], "anchors": [
            anchor("physical_detail", "evidence_node", "n2", "c2")]}
    ]}
    scene["board"]["narrative_v2"] = compile_render_payload(sb, scene)
    assert scene["board"]["narrative_v2"]["render_ready"]
    sb["provenance"] = {"narration_visual_lock_required": True}
    words = {"s01": [(.02, "First"), (.2, "finding"), (.4, "was"),
                    (.6, "documented."), (2.1, "Second"), (2.3, "finding"),
                    (2.5, "was"), (2.8, "documented.")]}
    return sb, words


def test_two_sentences_drive_different_real_card_frames_and_same_frame_sounds():
    sb, words = chronology()
    before = deepcopy(sb)
    out = apply(sb, words, {"s01": 5.5}, alignment_method="whisper",
                confirmed_by_scene={"s01": set(range(8))})
    assert out["ready_for_render"], out
    assert out["changed"] == 1
    v2 = sb["scenes"][0]["board"]["narrative_v2"]
    expected = [4, 67]
    assert [x["frame"] for x in v2["narration_cues"]] == expected
    assert [e["frame"] for e in evidence_motion.cues(sb["scenes"][0], 5.5)] == expected
    # Only timing metadata changed; sourced fact content and relations are untouched.
    assert v2["nodes"] == before["scenes"][0]["board"]["narrative_v2"]["nodes"]
    assert sb["claims"] == before["claims"]


def test_real_word_onset_not_percentage_and_not_fixed_six_seconds():
    sb, words = chronology()
    result = apply(sb, words, {"s01": 8.9}, alignment_method="whisper",
                   confirmed_by_scene={"s01": set(range(8))})
    assert result["ready_for_render"]
    assert [x["frame"] for x in sb["scenes"][0]["board"]["narrative_v2"]["narration_cues"]] == [4, 67]
    assert result["scenes"][0]["word_synced_events"] == 2


def test_one_sentence_two_ideas_need_separate_spoken_word_triggers():
    sb, words = chronology()
    phrase = "First finding was documented and second finding was documented."
    sc = sb["scenes"][0]
    sb["narration"]["segments"][0]["text"] = phrase
    sc["narration_visual_lock"] = {"beats": [{
        "quote": phrase, "claim_ids": ["c1", "c2"],
        "anchors": [
            {**anchor("physical_detail", "evidence_node", "n1", "c1"),
             "trigger": "First finding"},
            {**anchor("physical_detail", "evidence_node", "n2", "c2"),
             "trigger": "second finding"}
        ]}]}
    words = {"s01": [(.1,"First"),(.2,"finding"),(.3,"was"),
                     (.4,"documented"),(.5,"and"),(2.4,"second"),
                     (2.5,"finding"),(2.6,"was"),(2.9,"documented")]}
    result = apply(sb, words, {"s01": 5.8}, alignment_method="whisper",
                   confirmed_by_scene={"s01": set(range(9))})
    assert result["ready_for_render"], result
    assert [e["frame"] for e in sc["narration_choreography"]] == [7, 76]


def test_same_sentence_two_subjects_cannot_flash_at_same_unverified_moment():
    sb, words = chronology()
    phrase = "First finding was documented and second finding was documented."
    sc = sb["scenes"][0]
    sb["narration"]["segments"][0]["text"] = phrase
    sc["narration_visual_lock"] = {"beats": [{
        "quote": phrase, "claim_ids": ["c1", "c2"],
        "anchors": [
            anchor("physical_detail", "evidence_node", "n1", "c1"),
            anchor("physical_detail", "evidence_node", "n2", "c2"),
        ]}]}
    words = {"s01": [(.1,"First"),(.2,"finding"),(.3,"was"),
                     (.4,"documented"),(.5,"and"),(2.4,"second"),
                     (2.5,"finding"),(2.6,"was"),(2.9,"documented")]}
    before=deepcopy(sb)
    result = apply(sb, words, {"s01": 5.8}, alignment_method="whisper",
                   confirmed_by_scene={"s01": set(range(9))})
    assert "CHOREO_OVERLAP" in codes(result)
    assert sb == before


def test_unconfirmed_cue_fails_closed_without_any_partial_visual_changes():
    sb, words = chronology()
    before = deepcopy(sb)
    result = apply(sb, words, {"s01": 5.5}, alignment_method="whisper",
                   confirmed_by_scene={"s01": set(range(4))})
    assert "CHOREO_TRIGGER_UNCONFIRMED" in codes(result)
    assert sb == before


def test_proportional_alignment_must_not_fake_timed_visual_transitions():
    sb, words = chronology()
    before=deepcopy(sb)
    result=apply(sb,words,{"s01":5.5},alignment_method="proportional",
                 confirmed_by_scene={"s01":set(range(8))})
    assert "CHOREO_UNVERIFIED_AUDIO" in codes(result)
    assert sb == before


def test_pivot_too_close_to_cut_blocks_instead_of_showing_one_frame():
    sb, words = chronology()
    words["s01"][4] = (5.0, "Second")
    words["s01"][5] = (5.1, "finding")
    words["s01"][6] = (5.2, "was")
    words["s01"][7] = (5.3, "documented")
    result = apply(sb, words, {"s01": 5.5}, alignment_method="whisper",
                   confirmed_by_scene={"s01": set(range(8))})
    assert "CHOREO_NO_READING_HOLD" in codes(result)
    assert "narration_cues" not in sb["scenes"][0]["board"]["narrative_v2"]


def test_julia_wallace_real_document_becomes_visible_when_words_are_spoken():
    sb = julia_scene("s04", "Menlove Gardens East did not exist.", "c05", [
        {**anchor("nonexistent_address", "evidence_node", "n_address", "c05"),
         "trigger": "did not exist"}])
    sc=sb["scenes"][0]
    sc["board"]["narrative_v2"]=compile_render_payload(sb,sc)
    words={"s04":[(.1,"Menlove"),(.35,"Gardens"),(.62,"East"),
                  (2.15,"did"),(2.35,"not"),(2.6,"exist")]}
    result=apply(sb,words,{"s04":5.1},alignment_method="whisper",
                 confirmed_by_scene={"s04":set(range(6))})
    assert result["ready_for_render"],result
    expected=round((2.15+.12)*30)
    assert sc["board"]["narrative_v2"]["narration_cues"][0]["frame"]==expected
    assert expected in [x["frame"] for x in evidence_motion.cues(sc,5.1)]


def test_existing_phone_prop_gets_a_real_safe_camera_move_not_new_actor_action():
    sb = julia_scene("s01", "A phone call came before Wallace arrived.", "c12", [
        {**anchor("communication", "prop", "phone", "c12"),
         "trigger": "phone call"}])
    sc=sb["scenes"][0]
    sc["staging"].update({
        "setting":"generated","spec":recipe_spec("telephone_desk"),
        "brief":{"primary_subject":"phone"}})
    sc["animation"]={"version":2,"pattern":"drift",
                     "camera":[{"t":0,"zoom":1.1,"x":0,"y":0}],
                     "actions":[],"sfx":[]}
    words={"s01":[(.1,"A"),(.32,"phone"),(.49,"call"),(.8,"came"),
                  (.96,"before"),(1.14,"Wallace"),(1.34,"arrived")]}
    original_actions=deepcopy(sc["animation"]["actions"])
    result=apply(sb,words,{"s01":4.4},alignment_method="whisper",
                 confirmed_by_scene={"s01":set(range(7))})
    assert result["ready_for_render"],result
    keys=sc["animation"]["camera"]
    assert sc["animation"]["pattern"]=="narration_focused"
    assert len(keys)==4
    assert keys[1]["t"] == .44
    assert keys[2]["t"] == .86
    assert sc["animation"]["actions"]==original_actions
    assert keys[2]["zoom"]>keys[0]["zoom"]


def test_existing_authored_physical_camera_cannot_be_overwritten():
    sb = julia_scene("s01", "A phone call came before Wallace arrived.", "c12", [
        anchor("communication", "prop", "phone", "c12")])
    sc=sb["scenes"][0]
    sc["staging"].update({"setting":"generated",
                          "spec":recipe_spec("telephone_desk"),
                          "brief":{"primary_subject":"phone"}})
    sc["animation"]={"version":2,"pattern":"follow_actor",
                     "actions":[{"type":"actor_walk","at":.1}]}
    words={"s01":[(.1,"A"),(.3,"phone"),(.5,"call"),(.7,"came"),
                  (.9,"before"),(1.1,"Wallace"),(1.3,"arrived")]}
    result=apply(sb,words,{"s01":4.4},alignment_method="whisper",
                 confirmed_by_scene={"s01":set(range(7))})
    assert "CHOREO_PHYSICAL_CONFLICT" in codes(result)
    assert sc["animation"]["pattern"]=="follow_actor"


def test_multiple_separate_tts_segments_in_one_shot_are_not_guessed():
    sb,words=chronology()
    sb["narration"]["segments"]=[
        {"scene_id":"s01","text":"First finding was documented.","claim_ids":["c1"]},
        {"scene_id":"s01","text":"Second finding was documented.","claim_ids":["c2"]},
    ]
    result=apply(sb,words,{"s01":5.5},alignment_method="whisper",
                 confirmed_by_scene={"s01":set(range(8))})
    assert "CHOREO_MULTI_SEGMENT_TIMING" in codes(result)


def test_legacy_storyboard_is_completely_unmodified():
    sb,words=chronology()
    sb["provenance"]={}
    original=deepcopy(sb)
    result=apply(sb,words,{"s01":5.5},alignment_method="whisper",
                 confirmed_by_scene={"s01":set(range(8))})
    assert not result["required"]
    assert sb==original


def test_renderer_and_sfx_read_the_same_narration_cues():
    src=(Path(__file__).resolve().parents[1]/"render3d"/"src"/"NarrativeEvidence.tsx").read_text()
    audio=(Path(__file__).resolve().parents[1]/"evidence_motion.py").read_text()
    assert "narration_cues?:" in src
    assert "nodeRevealFrame" in src and "data.narration_cues?.find" in src
    assert 'v2.get("narration_cues")' in audio
    assert 'emit(node_frame(n, frame), "pin", .08)' in audio


def test_word_choreography_is_between_visual_compilation_and_scene_render():
    source=(Path(__file__).resolve().parents[1]/"generator.py").read_text()
    assert "apply_choreography(" in source
    # The helper definition appears earlier in the file than the actual
    # production call; inspect the invocation inside generator.run instead.
    assert source.index("word_choreography = apply_choreography(") < source.index(
        "    generate_scenes(sb, plan, provider, state, budget, refs, run_dir, log")


def connection():
    sb = fixture("real_connection_board")
    statements = [
        "A documented record was recovered.",
        "The documented event was recorded.",
        "Two records describe a specific connection.",
    ]
    for i in range(2):
        sb["claims"][i]["text"] = statements[i]
    for claim in sb["claims"]:
        if claim["claim_id"] == "cr":
            claim["text"] = statements[2]
    sc = sb["scenes"][0]
    sc["narration_visual_lock"] = {"beats": [
        {"quote": statements[0], "claim_ids": ["c1"], "anchors": [
            anchor("physical_detail", "evidence_node", "n1", "c1")]},
        {"quote": statements[1], "claim_ids": ["c2"], "anchors": [
            anchor("physical_detail", "evidence_node", "n2", "c2")]},
        {"quote": statements[2], "claim_ids": ["cr"], "anchors": [
            {**anchor("physical_detail", "evidence_relation", "n1:n2", "cr"),
             "trigger": "specific connection"}]}
    ]}
    sb["narration"]["segments"] = [{
        "scene_id": "s01", "text": " ".join(statements),
        "claim_ids": ["c1","c2","cr"]}]
    sc["board"]["narrative_v2"] = compile_render_payload(sb,sc)
    sb["provenance"] = {"narration_visual_lock_required":True}
    tokens = " ".join(statements).split()
    timing = [(.1+i*.22 if i<5 else 1.9+(i-5)*.23 if i<10
               else 4.2+(i-10)*.22, tok)
              for i,tok in enumerate(tokens)]
    return sb,{"s01":timing}


def test_actual_speech_times_the_connection_line_and_matching_pin_sound():
    sb,words=connection()
    result=apply(sb,words,{"s01":7.9},alignment_method="whisper",
                 confirmed_by_scene={"s01":set(range(len(words["s01"])))})
    assert result["ready_for_render"],result
    v2=sb["scenes"][0]["board"]["narrative_v2"]
    link=next(c for c in v2["narration_cues"] if c.get("relation_id"))
    assert link["relation_id"]=="n1:n2"
    assert link["frame"]>max(c["frame"] for c in v2["narration_cues"] if c.get("node_id"))
    assert any(e["frame"]==link["frame"] and e["sound"]=="pin"
               for e in evidence_motion.cues(sb["scenes"][0],7.9))


def test_no_relationship_link_can_appear_at_a_generic_fixed_time():
    sb,words=connection()
    sc=sb["scenes"][0]
    del sc["narration_visual_lock"]["beats"][2]["anchors"][0]
    original=deepcopy(sb)
    result=apply(sb,words,{"s01":7.9},alignment_method="whisper",
                 confirmed_by_scene={"s01":set(range(len(words["s01"])))})
    assert "NVL_NO_VISUAL" in codes(result)
    assert sb==original


def test_all_visible_evidence_nodes_must_have_spoken_word_anchors():
    sb,words=chronology()
    sc=sb["scenes"][0]
    # The second fact remains on the screen but its lock is deleted.
    sc["narration_visual_lock"]["beats"][1]["anchors"][0]["id"]="n1"
    result=apply(sb,words,{"s01":5.5},alignment_method="whisper",
                 confirmed_by_scene={"s01":set(range(8))})
    assert "NVL_NOT_RENDERED" in codes(result)


def test_screen_module_has_explicit_word_cue_for_both_node_and_relation():
    src=(Path(__file__).resolve().parents[1]/"render3d"/"src"/"NarrativeEvidence.tsx").read_text()
    assert "relation_id?:" in src
    assert "const cue=data.narration_cues?.find(c=>c.relation_id)" in src


def physical_action():
    phrase = "He walked into the room."
    claim_id = "c_walk"
    sc = {
        "scene_id": "s01", "order": 1, "shot_type": "reconstruction_3d",
        "evidence_basis": {"claim_ids": [claim_id]},
        "visual_requirements": {"actions": ["actor_walk"]},
        "staging": {"actor_action": {"type": "actor_walk"}},
        "narration_visual_lock": {"beats": [{
            "quote": phrase, "claim_ids": [claim_id],
            "anchors": [{**anchor("physical_detail", "actor_action", "actor_walk", claim_id),
                         "trigger": "walked"}]}]},
        "animation": {"version":2, "pattern":"follow_actor",
                      "actions": [{"type":"actor_walk","at":.36,"dur":1.9,
                                   "x":.25,"x2":.7,"cast_id":"person"}],
                      "sfx":[{"sound":"footstep_soft","at":.5}]},
    }
    sb = {"provenance": {"narration_visual_lock_required":True},
          "sources": [{"source_id":"src","url":"https://example.org/record"}],
          "claims": [{"claim_id": claim_id,"status":"verified_fact",
                      "source_ids":["src"],"text":phrase}],
          "narration": {"segments": [{
              "scene_id":"s01","text":phrase,"claim_ids":[claim_id]}]},
          "scenes":[sc]}
    words = {"s01":[(.10,"He"),(.30,"walked"),(.56,"into"),(.83,"the"),(1.05,"room")]}
    return sb,words


def test_existing_actor_walk_stays_physical_and_synchronized_without_camera_override():
    sb,words=physical_action()
    original=deepcopy(sb["scenes"][0]["animation"])
    report=apply(sb,words,{"s01":4.1},alignment_method="whisper",
                 confirmed_by_scene={"s01":set(range(5))})
    assert report["ready_for_render"],report
    assert sb["scenes"][0]["animation"]==original
    assert sb["scenes"][0]["narration_choreography"][0]["frame"] == round(.42*30)
    assert sb["scenes"][0]["animation"]["pattern"]=="follow_actor"


def test_actor_walk_delivered_two_seconds_late_blocks_without_desyncing_footsteps():
    sb,words=physical_action()
    sb["scenes"][0]["animation"]["actions"][0]["at"]=2.4
    before=deepcopy(sb)
    report=apply(sb,words,{"s01":4.1},alignment_method="whisper",
                 confirmed_by_scene={"s01":set(range(5))})
    assert "CHOREO_GESTURE_DESYNC" in codes(report)
    assert sb==before


def test_actor_action_without_real_authoring_is_not_visual_proof():
    sb,words=physical_action()
    sb["scenes"][0]["staging"].pop("actor_action")
    sb["scenes"][0]["animation"].pop("actions")
    before=deepcopy(sb)
    report=apply(sb,words,{"s01":4.1},alignment_method="whisper",
                 confirmed_by_scene={"s01":set(range(5))})
    assert "NVL_NOT_RENDERED" in codes(report)
    assert sb==before


def test_measured_reading_floor_and_missing_spoken_trigger():
    from video_engine.narration import measured_cue_holds

    storyboard = {
        "provenance": {"narration_visual_lock_required": True},
        "scenes": [{
            "scene_id": "s01",
            "narration_visual_lock": {"beats": [{
                "quote": "That street did not exist.",
                "anchors": [{"trigger": "did not exist"}],
            }]},
        }],
    }
    row = {
        "scene_id": "s01",
        "words": [[0.1, "That"], [0.3, "street"], [1.5, "did"],
                  [1.6, "not"], [1.8, "exist."]],
        "confirmed_indices": [0, 1, 2, 3, 4],
    }
    holds, missing = measured_cue_holds(storyboard, [row])
    assert round(holds["s01"], 2) == 2.59
    assert not missing

    row["confirmed_indices"].remove(3)
    assert measured_cue_holds(storyboard, [row]) == ({}, ["s01: did not exist"])
