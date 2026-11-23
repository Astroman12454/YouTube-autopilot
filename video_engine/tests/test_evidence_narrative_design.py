"""Option A design contract tests: never render invented evidence relationships."""
from copy import deepcopy

import pytest

from video_engine.evidence_narrative_design import contract, design_plan


def node(i, kind, **meta):
    return {"id": f"n{i}", "kind": kind, "label": f"Verified item {i}",
            "claim_id": f"c{i}", "meta": meta}


def relation(frm=1, to=2, kind="connected_to", label="Verified connection", claim="cRel", **attrs):
    return {"from": f"n{frm}", "to": f"n{to}", "type": kind, "claim_id": claim,
            "label": label, **attrs}


def story(nodes, relations=None, *, objective="explain", idea="This sourced evidence explains the story",
          status="unsolved", preference=None, claim_statuses=None):
    claims = [
        {"claim_id": f"c{i}", "text": n["label"], "status": (claim_statuses or {}).get(
            f"c{i}", "verified_fact"), "attribution": "Recorded source",
         "source_ids": [f"s{i}"], "impact": "medium"}
        for i, n in enumerate(nodes, 1)
    ]
    rel = relations or []
    claims += [
        {"claim_id": r["claim_id"], "text": r["label"], "status": "verified_fact",
         "source_ids": ["sRel"], "impact": "medium"}
        for r in rel
    ]
    sources = [{"source_id": f"s{i}", "url": f"https://archive.example/item-{i}",
                "accessed_at": "2026-11-22", "primary": True}
               for i in range(1, len(nodes) + 1)]
    sources.append({"source_id": "sRel", "url": "https://archive.example/relation",
                    "primary": True, "accessed_at": "2026-11-22"})
    claim_ids = [c["claim_id"] for c in claims]
    requested = {"objective": objective, "idea": idea, "nodes": nodes, "relations": rel}
    if preference:
        requested["preferred_module"] = preference
    sb = {
        "case": {"judicial_status": status, "judicial_status_source_ids": ["sRel"]},
        "claims": claims, "sources": sources,
        "narration": {"segments": [{"scene_id": "e1", "text": idea, "claim_ids": claim_ids}]},
        "scenes": [],
    }
    scene = {"scene_id": "e1", "shot_type": "evidence_board",
             "evidence_basis": {"claim_ids": claim_ids},
             "narrative_evidence": requested}
    return sb, scene


@pytest.mark.parametrize("expected,objective,nodes,relations,preference", [
    ("timeline_build", "sequence",
     [node(1, "event", order=0), node(2, "event", order=1)], [], None),
    ("map_route", "locate",
     [node(1, "place", place_label="A", location_approved=True),
      node(2, "place", place_label="B", location_approved=True)], [], None),
    ("document_reveal", "reveal",
     [node(1, "document", document_type="letter")], [], None),
    ("call_trace", "reveal",
     [node(1, "communication", channel="telephone")], [], None),
    ("object_reveal", "reveal",
     [node(1, "physical_object", significance_claim_id="c1")], [], None),
    ("layout_explain", "explain",
     [node(1, "layout_room", plan_source_id="s1"),
      node(2, "layout_room", plan_source_id="s2")],
     [relation(kind="spatial_relation", label="Room A adjoins room B")], None),
    ("real_connection_board", "connect",
     [node(1, "document"), node(2, "document")],
     [relation(kind="same_document", label="Both reference one letter")], None),
    ("contradiction_compare", "compare",
     [node(1, "statement"), node(2, "statement")],
     [relation(kind="contradicts", topic="time", label="Two different departure times")], None),
    ("media_escalation", "sequence",
     [node(1, "coverage", order=0, publication="Local paper", date_label="1931"),
      node(2, "coverage", order=1, publication="National paper", date_label="1932")], [], None),
    ("unsolved_questions", "close",
     [node(1, "unknown")], [], None)
])
def test_all_ten_semantic_modules_have_a_credible_valid_case(expected, objective,
                                                               nodes, relations, preference):
    sb, scene = story(nodes, relations, objective=objective, preference=preference)
    before = deepcopy((sb, scene))
    out = design_plan(sb, scene)
    assert out["status"] == "design_selected_not_renderable", out
    assert out["module"] == expected
    assert out["render_ready"] is False
    assert out["animation_beats"] and out["visual_output"]
    assert (sb, scene) == before


def test_all_eleven_modules_have_named_requirements_and_no_fake_screen_capture():
    cfg = contract()
    expected = {"timeline_build", "map_route", "distance_fact", "document_reveal", "call_trace",
                "object_reveal", "layout_explain", "real_connection_board",
                "contradiction_compare", "media_escalation", "unsolved_questions"}
    assert {m["id"] for m in cfg["modules"]} == expected
    assert cfg["status"] == "RENDERER_IMPLEMENTED_CLAIM_GATED_AWAITING_VISUAL_ACCEPTANCE"
    for m in cfg["modules"]:
        assert m["required"] and m["question"] and m["visual_output"]
        assert m["animation_beats"] and m["sfx"] and m["guards"] and m["fallback"]
        assert m["target_s"][0] < m["target_s"][1]
    assert cfg["pacing"]["max_core_ideas_per_scene"] == 1
    assert cfg["selection"]["on_no_eligible_module"].startswith("Reject the requested v2 module")


def test_two_unrelated_notes_and_numeric_string_are_not_a_relationship():
    nodes = [node(1, "document"), node(2, "document")]
    sb, scene = story(nodes, objective="connect")
    scene["board"] = {"items": [{"text": "A"}, {"text": "B"}], "links": [[0, 1]]}
    assert design_plan(sb, scene)["status"] == "no_eligible_module"
    scene["narrative_evidence"]["relations"] = [
        {"from": "n1", "to": "n2", "type": "connected_to", "label": "Related"}
    ]
    out = design_plan(sb, scene)
    assert out["status"] == "needs_editorial_input"
    assert "connection" in out["reason"].lower()


def test_no_interesting_dynamic_module_is_safest_when_facts_are_insufficient():
    sb, scene = story([node(1, "event")], objective="sequence")
    out = design_plan(sb, scene)
    assert out["module"] is None
    assert out["fallback"] == "single_sourced_fact_or_non_evidence_shot"


def test_an_unsourced_fact_or_a_disputed_fact_cannot_be_sneaked_in():
    sb, scene = story([node(1, "document", document_type="letter")], objective="reveal")
    sb["claims"][0]["source_ids"] = ["fake"]
    assert design_plan(sb, scene)["status"] == "needs_editorial_input"
    sb["claims"][0]["source_ids"] = ["s1"]
    sb["claims"][0]["status"] = "dramatic_reconstruction"
    assert design_plan(sb, scene)["status"] == "needs_editorial_input"


def test_no_guessed_route_when_two_places_are_verified():
    sb, scene = story([node(1, "place", place_label="Home", location_approved=True),
                       node(2, "place", place_label="Train station", location_approved=True)],
                      objective="locate")
    assert design_plan(sb, scene)["draw_route"] is False
    # A sourced movement and its own relationship label authorizes a route.
    scene["narrative_evidence"]["relations"] = [relation(kind="route_to", label="Recorded journey")]
    sb["claims"].append({"claim_id": "cRel", "status": "verified_fact",
                         "text": "Journey documented", "source_ids": ["sRel"]})
    scene["evidence_basis"]["claim_ids"].append("cRel")
    assert design_plan(sb, scene)["draw_route"] is True


def test_contradiction_requires_explicit_sourced_topic_not_visual_dissonance():
    r = relation(kind="contradicts", label="Accounts of the call differ")
    sb, scene = story([node(1, "statement"), node(2, "statement")],
                      [r], objective="compare")
    assert design_plan(sb, scene)["status"] == "no_eligible_module"
    scene["narrative_evidence"]["relations"][0]["topic"] = "call time"
    assert design_plan(sb, scene)["module"] == "contradiction_compare"


def test_attributed_allegations_are_not_presented_as_verified_physical_evidence():
    nodes = [node(1, "statement"), node(2, "statement")]
    r = relation(kind="contradicts", topic="location", label="Conflicting witness recollections")
    sb, scene = story(nodes, [r], objective="compare", claim_statuses={
        "c1": "reported_allegation", "c2": "reported_allegation"
    })
    assert design_plan(sb, scene)["module"] == "contradiction_compare"
    sb["claims"][0].pop("attribution")
    assert design_plan(sb, scene)["status"] == "needs_editorial_input"


def test_solved_case_never_automatically_becomes_unsolved():
    sb, scene = story([node(1, "unknown")], objective="close", status="convicted_final")
    out = design_plan(sb, scene)
    assert out["status"] == "no_eligible_module"


def test_no_module_selection_for_actor_action_shots():
    sb, scene = story([node(1, "document", document_type="letter")], objective="reveal")
    scene["shot_type"] = "reconstruction_3d"
    assert design_plan(sb, scene)["status"] == "out_of_scope"


def test_existing_legacy_board_is_not_pretended_to_be_narrative_v2():
    sb, scene = story([node(1, "document", document_type="letter")], objective="reveal")
    scene.pop("narrative_evidence")
    scene["board"] = {"items": [{"text": "Letter"}, {"text": "Identity"}],
                      "links": [[0, 1]]}
    assert design_plan(sb, scene)["status"] == "legacy_requires_migration"


def test_editor_preference_cannot_force_ineligible_module():
    sb, scene = story([node(1, "communication", channel="telephone")],
                      objective="reveal", preference="contradiction_compare")
    assert design_plan(sb, scene)["module"] == "call_trace"



def test_cosmetic_generic_link_is_rejected_even_with_a_source():
    sb, scene = story([node(1, "document"), node(2, "document")],
                      [relation(kind="same_document", label="RELATED")],
                      objective="connect")
    result = design_plan(sb, scene)
    assert result["status"] == "needs_editorial_input"
    scene["narrative_evidence"]["relations"][0]["label"] = "Both refer to the same letter"
    assert design_plan(sb, scene)["module"] == "real_connection_board"


def test_vague_connected_to_is_not_an_approved_relationship_type():
    sb, scene = story([node(1, "document"), node(2, "document")],
                      [relation(kind="connected_to", label="Two things are somehow linked")],
                      objective="connect")
    assert design_plan(sb, scene)["status"] == "needs_editorial_input"
