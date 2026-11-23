"""Ten *real* Remotion evidence modules: scene planner -> provider -> SFX.

Fixtures are deliberately fictional, locally constructed, and do not assert
that their text is authentic historical material. All animation / media tests
are zero-credit and use neither AI tools nor external networks.
"""
from copy import deepcopy
from pathlib import Path

import pytest

from video_engine import evidence_motion, evidence_scenes, sfx, story_builder
from video_engine.providers.render3d import build_props
from video_engine.providers.base import VideoJob


ROOT = Path(__file__).resolve().parents[1]
MODULES = [
    "timeline_build", "map_route", "document_reveal", "call_trace",
    "object_reveal", "layout_explain", "real_connection_board",
    "contradiction_compare", "media_escalation", "unsolved_questions",
]


def fixture(module):
    def n(i, kind, **meta):
        return {"id": f"n{i}", "kind": kind, "claim_id": f"c{i}",
                "label": "UNVERIFIED DECORATIVE WORDS MUST NOT BE RENDERED",
                "meta": meta}
    def rel(kind, label="Documented relationship", **other):
        return {"from": "n1", "to": "n2", "type": kind, "claim_id": "cr",
                "label": label, **other}
    templates = {
        "timeline_build": ("sequence", [n(1, "event", order=0, date_label="1900"),
                                        n(2, "event", order=1, date_label="1901")], []),
        "map_route": ("locate", [n(1, "place", place_label="Town A", location_approved=True),
                                n(2, "place", place_label="Town B", location_approved=True)], []),
        "document_reveal": ("reveal", [n(1, "document", document_type="official note")], []),
        "call_trace": ("reveal", [n(1, "communication", channel="telephone")], []),
        "object_reveal": ("reveal", [n(1, "physical_object", significance_claim_id="c1",
                                     object_kind="key")], []),
        "layout_explain": ("explain", [n(1, "layout_room", plan_source_id="s1"),
                                      n(2, "layout_room", plan_source_id="s2")],
                           [rel("spatial_relation", "A room adjoins another")]),
        "real_connection_board": ("connect", [n(1, "document"), n(2, "event")],
                                  [rel("message_about", "Message refers to an event")]),
        "contradiction_compare": ("compare", [n(1, "statement"), n(2, "statement")],
                                  [rel("contradicts", "Accounts disagree", topic="reported time")]),
        "media_escalation": ("sequence", [
            n(1, "coverage", order=0, publication="Paper A", date_label="1931"),
            n(2, "coverage", order=1, publication="Paper B", date_label="1932")], []),
        "unsolved_questions": ("close", [n(1, "unknown")], []),
    }
    goal, nodes, links = templates[module]
    ids = [f"c{i}" for i in range(1, len(nodes) + 1)]
    claims = [{"claim_id": cid, "text": f"Sourced, synthetic test claim {i+1}",
               "status": "verified_fact", "source_ids": [f"s{i+1}"], "impact": "medium"}
              for i, cid in enumerate(ids)]
    if links:
        claims.append({"claim_id": "cr", "text": "Two records describe a specific connection.",
                       "status": "verified_fact", "source_ids": ["sr"]})
    sources = [{"source_id": f"s{i+1}", "url": f"https://example.org/source/{i+1}",
                "accessed_at": "2026-11-22", "primary": True}
               for i in range(len(nodes))]
    sources.append({"source_id": "sr", "url": "https://example.org/source/relation",
                    "accessed_at": "2026-11-22", "primary": True})
    all_ids = ids + (["cr"] if links else [])
    scene = {
        "scene_id": "s01", "shot_type": "evidence_board",
        "evidence_basis": {"claim_ids": all_ids},
        "board": {"title": "ILLUSTRATIVE TEST", "links": [[0,1]], "items": [
            {"type": "note", "text": "LEGACY UNSOURCED STRING"},
            {"type": "note", "text": "LEGACY NOT HISTORY"},
        ]},
        "narrative_evidence": {
            "objective": goal, "idea": "An alleged test narrative idea, not a verified claim",
            "preferred_module": module, "nodes": nodes, "relations": links,
        },
    }
    sb = {"episode_id": "v2-fictional-test-episode", "case": {
        "case_id": "synthetic-example", "title": "Synthetic Unit Test",
        "judicial_status": "unsolved", "judicial_status_source_ids": ["sr"]},
        "sources": sources, "claims": claims,
        "narration": {"segments": [{"scene_id": "s01", "text": "Example sentence",
                                    "claim_ids": all_ids}]},
        "scenes": [scene]}
    return sb


@pytest.mark.parametrize("module", MODULES)
def test_all_ten_modules_reach_actual_remotion_composition(module):
    episode = fixture(module)
    original_sources = deepcopy(episode["sources"])
    evidence_scenes.direct_evidence(episode)
    scene = episode["scenes"][0]
    assert episode["sources"] == original_sources
    assert scene["board"]["narrative_v2"]["module"] == module
    assert scene["board"]["narrative_v2"]["version"] == 2
    comp, props = build_props(VideoJob(scene_id="s01", prompt="", duration_s=4.3,
                                        extra={"scene": scene}))
    assert comp == "Board2D"
    assert props["narrative_v2"]["module"] == module
    assert props["links"] == []   # never visualise legacy index-only red strings
    assert props["narrative_v2"]["nodes"]
    assert props["narrative_v2"]["disclosure"].startswith("ILLUSTRATIVE")
    assert "UNVERIFIED DECORATIVE" not in repr(props["narrative_v2"])
    assert "an alleged test narrative idea" not in repr(props["narrative_v2"]).lower()


@pytest.mark.parametrize("module", MODULES)
def test_every_module_has_visible_frame_matched_audio_not_a_fake_soundtrack(module):
    episode = fixture(module)
    evidence_scenes.direct_evidence(episode)
    scene = episode["scenes"][0]
    length = 4.3
    events = evidence_motion.cues(scene, length)
    assert 1 <= len(events) <= 24
    assert [e["frame"] for e in events] == sorted(e["frame"] for e in events)
    assert all(e["frame"] == round(e["at"] * 30) for e in events)
    assert all(e["sound"] in ("paper","pin","stamp") for e in events)
    assert all(0 <= e["frame"] < 129 for e in events)
    effects = sfx.effects_for_scene(scene, length)
    assert len(effects) == len(events)
    assert all(abs(at - cue["at"]) < 1e-6 for (at, _),cue in zip(effects,events))


def test_v2_story_builder_passes_authored_goal_and_compiles_real_verified_sources():
    episode = fixture("real_connection_board")
    src = episode["scenes"][0]
    script = {
        "case_id": "fictional-verified-demo", "title": "Synthetic case",
        "case": episode["case"], "sources": episode["sources"],
        "claims": episode["claims"],
        "sentences": [{"text": "The facts describe a documented link.",
                       "claim_ids": src["evidence_basis"]["claim_ids"]}]
    }
    plan = {"episode_id": "v2-fictional-demo-2026-11-22-01",
            "shots": {"s01": {"shot_type": "evidence_board",
                              "narrative_evidence": src["narrative_evidence"],
                              "board": src["board"]}}}
    out = story_builder.build(script, plan)
    before = deepcopy(out)
    assert out["scenes"][0]["narrative_evidence"]["preferred_module"] == "real_connection_board"
    evidence_scenes.direct_evidence(out)
    assert out["scenes"][0]["board"]["narrative_v2"]["module"] == "real_connection_board"
    assert before["scenes"][0]["board"].get("narrative_v2") is None
    assert len(out["scenes"][0]["board"]["narrative_v2"]["relations"]) == 1


def test_missing_relation_provenance_blocks_render_instead_of_drawing_hollow_strings():
    sb = fixture("real_connection_board")
    sb["claims"] = [c for c in sb["claims"] if c["claim_id"] != "cr"]
    with pytest.raises(ValueError, match="narrative evidence rejected"):
        evidence_scenes.direct_evidence(sb)


def test_invalid_render_payload_from_authored_board_is_discarded():
    sb = fixture("call_trace")
    sb["scenes"][0]["board"]["narrative_v2"] = {
        "version": 2, "module": "real_connection_board",
        "nodes": [{"id": "fake", "label": "Guilty suspect"}]}
    evidence_scenes.direct_evidence(sb)
    assert sb["scenes"][0]["board"]["narrative_v2"]["module"] == "call_trace"
    assert "Guilty suspect" not in repr(sb["scenes"][0]["board"]["narrative_v2"])


def test_legacy_number_link_does_not_trigger_two_note_conspiracy_board():
    sb = {"episode_id": "legacy", "scenes": [{
        "scene_id": "s1", "shot_type": "evidence_board",
        "board": {"title": "case", "items": [{"type": "note", "text": "fact A"},
                                          {"type": "note", "text": "fact B"}],
                  "links": [[0, 1]]}
    }]}
    evidence_scenes.direct_evidence(sb)
    assert sb["scenes"][0]["board"]["evidence_family"] == "case_file"
    _, props = build_props(VideoJob(scene_id="s1",prompt="",duration_s=4,
                                    extra={"scene": sb["scenes"][0]}))
    assert props["links"] == []


def test_visually_distinct_ten_exported_components_have_live_animation_and_safe_area():
    ts = (ROOT / "render3d" / "src" / "NarrativeEvidence.tsx").read_text(encoding="utf-8")
    board = (ROOT / "render3d" / "src" / "Board2D.tsx").read_text(encoding="utf-8")
    names = ["TimelineBuild","MapRoute","DocumentReveal","CallTrace","ObjectReveal",
             "LayoutExplain","RealConnectionBoard","ContradictionCompare",
             "MediaEscalation","UnsolvedQuestions"]
    assert len(names) == 10
    for name in names:
        assert f"export const {name}:React.FC<Props>" in ts
    for key in MODULES:
        assert f"{key}:" in ts
    assert "useCurrentFrame()" in ts
    assert "narrativeBeatFrames" in ts
    assert "1710" in ts and "1435" in ts  # subtitle-safe position
    assert 'props.narrative_v2?.version === 2' in board
    assert "<NarrativeEvidence data={props.narrative_v2}" in board


def test_claims_are_used_as_text_not_a_fabricated_narrative_caption():
    sb = fixture("document_reveal")
    sb["scenes"][0]["narrative_evidence"]["idea"] = "The suspect confessed on the spot."
    evidence_scenes.direct_evidence(sb)
    plan = sb["scenes"][0]["board"]["narrative_v2"]
    assert "The suspect confessed" not in plan["idea"]
    assert plan["idea"] == "Sourced, synthetic test claim 1"
    assert plan["nodes"][0]["label"] == "Sourced, synthetic test claim 1"



@pytest.mark.parametrize("module", MODULES)
def test_legacy_blank_board_gate_and_preflight_preserve_valid_v2_scene(module):
    from video_engine.scene_catalog import preflight
    from video_engine.visual_gate import lint_storyboard
    sb=fixture(module)
    sb["scenes"][0]["board"]={}
    sb["style"]={"render_style":"illustrated_2d","hook_text":"Synthetic Test"}
    # Other episode-level violations may still be flagged, but a real v2
    # payload must not be called empty solely for lacking board.items.
    assert not [w for w in lint_storyboard(sb)
                if w["code"]=="V09" and w.get("scene_id")=="s01"]
    out, notes, warnings=preflight(sb)
    assert out["scenes"][0]["shot_type"]=="evidence_board"
    assert out["scenes"][0]["narrative_evidence"]==sb["scenes"][0]["narrative_evidence"]
    assert not [w for w in warnings if "sin datos" in w]
    evidence_scenes.direct_evidence(out)
    assert out["scenes"][0]["board"]["narrative_v2"]["module"]==module


def test_production_generator_validates_v2_before_spending_and_independent_of_actor_animation():
    generator=(ROOT/"generator.py").read_text(encoding="utf-8")
    assert generator.index("compile_render_payload(sb, sc)") < generator.index(
        "from .image_scenes import generate as gen_images")
    assert generator.index("compile_render_payload(sb, sc)") < generator.index(
        "provider = get_provider(provider_name, cfg)")
    assert 'return finish("invalid")' in generator
    assert 'from .evidence_scenes import direct_evidence' in generator
    assert 'direct_evidence(sb, history_path=' in generator



def test_source_backed_long_statement_is_rejected_not_silently_truncated():
    sb=fixture("contradiction_compare")
    sb["claims"][0]["text"]="A very long documented statement, " + ("with precise wording " * 6)
    from video_engine.evidence_narrative_design import compile_render_payload
    got=compile_render_payload(sb,sb["scenes"][0])
    assert got["render_ready"] is False
    assert "cut" in got["reason"]


def test_real_legacy_claim_id_is_accepted_for_source_verified_v2():
    sb=fixture("call_trace")
    for claim in sb["claims"]:
        claim["id"]=claim.pop("claim_id")
    from video_engine.evidence_narrative_design import compile_render_payload
    got=compile_render_payload(sb,sb["scenes"][0])
    assert got["render_ready"] and got["module"]=="call_trace"



def test_unsolved_scene_first_true_question_and_pin_sound_start_same_frame():
    sb=fixture("unsolved_questions")
    evidence_scenes.direct_evidence(sb)
    events=evidence_motion.cues(sb["scenes"][0],4.3)
    total=round(4.3*30)
    first=max(1,max(3,int(total*.12+.5))-4)
    assert events[0]["frame"]==first
    assert abs(events[0]["at"]-first/30)<1e-9
    assert len(events)==1
    ts=(ROOT/"render3d/src/NarrativeEvidence.tsx").read_text(encoding="utf-8")
    assert "i===0 ? Math.max(1,marks[0]-4)" in ts



def test_evidence_ring_guard_is_real_executable_ts_not_a_comment():
    """Real MP4 caught a decorative ring around no verified prop."""
    import re
    src=(ROOT/"render3d"/"src"/"Living.tsx").read_text(encoding="utf-8")
    assert 'a.evidence_verified !== true' in src
    assert 'a.target_type' in src
    assert re.search(r'^[ \t]*if \(a\.type !== "evidence_highlight" '
                     r'\|\| a\.evidence_verified !== true',src,re.M)
    assert not re.search(r'//.*if \(a\.type !== "evidence_highlight"',src)


def test_three_event_timeline_uses_real_reading_time_and_synchronized_sounds():
    # Regression from the owner-reviewed 2026-11-23 Lake Bodom film:
    # its actual speech-led chronology lasted 4.87s, with dates formerly
    # appearing every 13 frames (0.43s), too quickly to read.
    scene = {"scene_id": "s08", "shot_type": "timeline", "board": {
        "narrative_v2": {"version": 2, "module": "timeline_build",
                         "nodes": [{"id": "y1960"}, {"id": "y2005"}, {"id": "now"}]}}}
    total = round(4.87 * 30)
    from video_engine.evidence_motion import timeline_reveal_frames
    frames = timeline_reveal_frames(total, 3)
    assert frames == [15, 53, 91]
    assert min(b-a for a,b in zip(frames,frames[1:])) >= 36  # >=1.2s between facts
    assert total - frames[-1] >= 51  # >=1.7s to reread the whole chronology
    cues = evidence_motion.cues(scene, 4.87)
    assert [c["frame"] for c in cues] == frames
    assert all(c["sound"] == "pin" for c in cues)


def test_timeline_visuals_keep_previous_facts_readable_and_do_not_cover_with_caption():
    ts = (ROOT / "render3d" / "src" / "NarrativeEvidence.tsx").read_text(encoding="utf-8")
    section = ts.split("export const TimelineBuild:React.FC<Props>=")[1].split(
        "export const MapRoute:React.FC<Props>=")[0]
    assert "timelineRevealFrames(durationInFrames, events.length)" in section
    assert "const t = sec(revealFrames[i])" in section
    assert "opacity: .5" not in section
    assert "<Caption" not in section
    assert "marks[0]+i*13" not in section
    assert "timelineRevealFrames" in ts
