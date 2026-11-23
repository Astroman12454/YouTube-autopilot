"""Source-aware selection and production compilation for ORYNAX evidence v2.

The pure semantic director is now wired to evidence_scenes.py, Board2D and
the ten animated Remotion components in NarrativeEvidence.tsx.
It validates sourced scene objectives and separately claimed relationships,
but never fetches media, invents facts or performs paid video rendering.
Publication still requires real-video review.

Unlike the current `evidence_duo`, a relation here MUST have a readable
semantic label and a separate cited relationship claim; [0, 1] is NOT
evidence of a link.
"""
from __future__ import annotations

from copy import deepcopy
import json
import re
from pathlib import Path
from typing import Any

CONTRACT_PATH = Path(__file__).with_name("NARRATIVE_EVIDENCE_MODULES.json")
VISUAL_SHOTS = frozenset({"evidence_board", "document", "timeline", "map", "calendar"})
OBJECTIVES = frozenset({"explain", "reveal", "compare", "connect", "locate", "sequence", "close"})
NODE_KINDS = frozenset({"event", "place", "document", "communication",
                        "physical_object", "layout_room", "statement", "coverage", "unknown"})
RELATIONS = frozenset({"calls", "message_about", "same_address",
                       "same_document", "contradicts", "route_to",
                       "located_in", "spatial_relation", "occurred_before",
                       "reported_by", "mentioned_in", "present_at"})
GENERIC_LINK_LABELS = frozenset({"related", "connected", "linked", "link",
                                "connection", "evidence", "clue", "unknown"})
UNSOLVED_STATUSES = frozenset({"investigation_open", "unsolved"})


def source_says_street_nonexistent(text: str) -> bool:
    """Tag an absent-address graphic only from the exact source-backed claim.

    A fictional destination must NEVER become a map pin or an actual route.
    Avoid inferring nonexistence merely from a title, narration or a reporter's
    speculation. One verified claim must itself say the address did not exist.
    """
    value = " ".join(str(text).lower().split())
    if re.search(r"\b(?:street|address|road|gardens|avenue|lane|drive)\b.{0,65}"
                 r"\b(?:did not exist|never existed|does not exist)\b", value):
        return True
    return bool(re.search(
        r"\b(?:there was no|no such)\s+(?:[a-z0-9'-]+\s+){0,5}"
        r"(?:street|address|road|gardens|avenue|lane|drive)\b", value))


def contract() -> dict:
    return json.loads(CONTRACT_PATH.read_text(encoding="utf-8"))


def _claims(sb: dict) -> dict[str, dict]:
    # Existing ORYNAX true-crime storyboards use claims[].id, whereas the
    # new source-first director uses claims[].claim_id. Both identify the
    # same documented claim; failing to accept the legacy key would make
    # every imported verified storyboard ineligible for v2 animations.
    result = {}
    for claim in sb.get("claims") or []:
        if not isinstance(claim, dict):
            continue
        cid = claim.get("claim_id") or claim.get("id")
        if isinstance(cid, str) and cid:
            if (claim.get("claim_id") and claim.get("id")
                    and claim["claim_id"] != claim["id"]):
                continue  # conflicting identities cannot bypass sourcing
            result[cid] = claim
    return result


def _sources(sb: dict) -> dict[str, dict]:
    return {s["source_id"]: s for s in sb.get("sources") or []
            if isinstance(s, dict) and isinstance(s.get("source_id"), str)
            and isinstance(s.get("url"), str) and s["url"].startswith(("https://", "http://"))}


def _scene_claim_ids(sb: dict, scene: dict) -> set[str]:
    ids = set((scene.get("evidence_basis") or {}).get("claim_ids") or [])
    for seg in (sb.get("narration") or {}).get("segments") or []:
        if isinstance(seg, dict) and seg.get("scene_id") == scene.get("scene_id"):
            ids.update(seg.get("claim_ids") or [])
    return {x for x in ids if isinstance(x, str)}


def _claim_is_grounded(cid: str | None, claims: dict, sources: dict, permitted: set[str],
                       *, factual: bool = True) -> bool:
    if not cid or cid not in permitted or cid not in claims:
        return False
    item = claims[cid]
    st = item.get("status")
    if factual and st != "verified_fact":
        return False
    if not factual and st not in {"verified_fact", "reported_allegation"}:
        return False
    if st == "reported_allegation" and not item.get("attribution"):
        return False
    ids = item.get("source_ids") or []
    if not isinstance(ids, list) or not ids or any(i not in sources for i in ids):
        return False
    if item.get("impact") == "high" and st == "verified_fact":
        linked = [sources[i] for i in ids]
        independent = {s.get("independence_group") or s["source_id"] for s in linked}
        if not any(s.get("primary") for s in linked) and len(independent) < 2:
            return False
    return True


def _relation_valid(r: dict, ids: set[str], claims: dict, sources: dict,
                    permitted: set[str], kind: str | None = None) -> bool:
    if not isinstance(r, dict) or r.get("from") not in ids or r.get("to") not in ids:
        return False
    if r["from"] == r["to"] or r.get("type") not in RELATIONS:
        return False
    if kind is not None and r.get("type") != kind:
        return False
    label = r.get("label")
    if (not isinstance(label, str) or not 2 <= len(label.strip()) <= 50
            or label.strip().lower() in GENERIC_LINK_LABELS):
        return False
    return _claim_is_grounded(r.get("claim_id"), claims, sources, permitted,
                              factual=r.get("type") != "contradicts")


def _all_nodes_valid(nodes: list[dict], claims: dict, sources: dict, permitted: set[str]) -> bool:
    if not nodes or len(nodes) > 5:
        return False
    seen = set()
    for n in nodes:
        if not isinstance(n, dict):
            return False
        nid, label, kind = n.get("id"), n.get("label"), n.get("kind")
        if not isinstance(nid, str) or not nid or nid in seen or kind not in NODE_KINDS:
            return False
        seen.add(nid)
        if not isinstance(label, str) or not 2 <= len(label.strip()) <= 85:
            return False
        if not isinstance(n.get("meta", {}), dict):
            return False
        # Two attributed contradictory accounts may be reported allegations;
        # all other evidence nodes need factual sources. A question is backed
        # by a verified statement that the answer remains unestablished.
        if not _claim_is_grounded(n.get("claim_id"), claims, sources, permitted,
                                  factual=kind != "statement"):
            return False
    return True


def _eligible(module_id: str, nodes: list[dict], valid_relations: list[dict],
              sb: dict, claims: dict, sources: dict, permitted: set[str]) -> bool:
    by_kind = lambda kind: [n for n in nodes if n["kind"] == kind]
    meta = lambda n: n.get("meta") or {}
    if module_id == "distance_fact":
        # Distance comparison is not a map. The verified claim supplies both
        # places and the unit; no invented route or endpoint positions.
        statements = by_kind("statement")
        if len(nodes) != 1 or len(statements) != 1 or valid_relations:
            return False
        sourced = str((claims.get(statements[0]["claim_id"]) or {}).get("text") or "")
        return bool(re.search(r"\\b(?:about|roughly|approximately)\\s+"
                              r"(\\d[\\d,.]*)\\s+(yards?|metres?|meters?)\\b",
                              sourced, re.I)
                    and re.search(r"\\b(?:phone|telephone)\\s+(?:call\\s+)?box\\b",
                                  sourced, re.I)
                    and re.search(r"\\b(?:Wallace|family|their)\\s+home\\b",
                                  sourced, re.I))
    if module_id == "timeline_build":
        events = by_kind("event")
        ordering = [meta(n).get("order") for n in events]
        return 2 <= len(events) <= 4 and all(type(x) is int and x >= 0 for x in ordering) and len(set(ordering)) == len(ordering)
    if module_id == "map_route":
        pts = by_kind("place")
        return 2 <= len(pts) <= 3 and all(
            isinstance(meta(n).get("place_label"), str) and meta(n)["place_label"].strip()
            and meta(n).get("location_approved") is True for n in pts)
    if module_id == "document_reveal":
        return len(by_kind("document")) == 1 and bool(meta(by_kind("document")[0]).get("document_type"))
    if module_id == "call_trace":
        cs = by_kind("communication")
        return len(cs) == 1 and meta(cs[0]).get("channel") in {"telephone", "telegram", "letter", "message"}
    if module_id == "object_reveal":
        obj = by_kind("physical_object")
        return len(obj) == 1 and _claim_is_grounded(meta(obj[0]).get("significance_claim_id"),
                  claims, sources, permitted)
    if module_id == "layout_explain":
        rooms = by_kind("layout_room")
        return (2 <= len(rooms) <= 3 and
                any(r["type"] == "spatial_relation" for r in valid_relations)
                and all(meta(n).get("plan_source_id") in sources for n in rooms))
    if module_id == "real_connection_board":
        # The existence of 2 notes, or a [0,1] UI link, is deliberately
        # insufficient. A separate semantic relationship must be sourced.
        return (2 <= len(nodes) <= 3 and any(r["type"] in {
            "calls", "message_about", "same_address", "same_document",
            "located_in", "reported_by", "mentioned_in", "present_at"
        } for r in valid_relations))
    if module_id == "contradiction_compare":
        return len(by_kind("statement")) == 2 and any(
            r["type"] == "contradicts" and
            isinstance(r.get("topic"), str) and r["topic"].strip()
            for r in valid_relations)
    if module_id == "media_escalation":
        reports = by_kind("coverage")
        ordering = [meta(n).get("order") for n in reports]
        return (2 <= len(reports) <= 3 and
                all(type(x) is int and x >= 0 and
                    isinstance(meta(n).get("publication"), str) and
                    meta(n)["publication"].strip() and
                    isinstance(meta(n).get("date_label"), str) and
                    meta(n)["date_label"].strip() for n, x in zip(reports, ordering))
                and len(set(ordering)) == len(ordering))
    if module_id == "unsolved_questions":
        issues = by_kind("unknown")
        official = (sb.get("case") or {}).get("judicial_status_source_ids") or []
        return (1 <= len(issues) <= 3 and
                (sb.get("case") or {}).get("judicial_status") in UNSOLVED_STATUSES
                and bool(official) and all(x in sources for x in official))
    return False


def design_plan(sb: dict, scene: dict) -> dict[str, Any]:
    """Pure, deterministic, non-rendering preview of an evidence-module choice.

    The production director calls compile_render_payload only after this
    validation succeeds. Explicit v2 data is required. Legacy boards without
    it never gain inferred links or fabricated relationships.
    """
    if scene.get("shot_type") not in VISUAL_SHOTS:
        return {"status": "out_of_scope", "module": None,
                "reason": "Actor/action shots are not changed by the evidence engine."}
    proposed = scene.get("narrative_evidence")
    if not isinstance(proposed, dict):
        return {"status": "legacy_requires_migration", "module": None,
                "reason": "The legacy board lacks narrative evidence input; do not infer links from indices."}
    requested = proposed.get("objective")
    idea = proposed.get("idea")
    if requested not in OBJECTIVES or not isinstance(idea, str) or not 8 <= len(idea.strip()) <= 160:
        return {"status": "needs_editorial_input", "module": None,
                "reason": "One coherent, explicit narrative objective is required."}
    claims, sources, permitted = _claims(sb), _sources(sb), _scene_claim_ids(sb, scene)
    nodes = proposed.get("nodes") or []
    if not isinstance(nodes, list) or not _all_nodes_valid(nodes, claims, sources, permitted):
        return {"status": "needs_editorial_input", "module": None,
                "reason": "Every visible evidence node needs a nonduplicated label and attributed source-backed scene claim."}
    ids = {n["id"] for n in nodes}
    provided = proposed.get("relations") or []
    if not isinstance(provided, list):
        return {"status": "needs_editorial_input", "module": None,
                "reason": "Relations must be an array of explicitly sourced, typed edges."}
    valid_relations = [r for r in provided if _relation_valid(r, ids, claims, sources, permitted)]
    # Invalid edges may not be silently dropped and redrawn as something else:
    if len(valid_relations) != len(provided):
        return {"status": "needs_editorial_input", "module": None,
                "reason": "A proposed connection has no valid named relationship and supporting claim."}
    config = contract()
    candidates = [m for m in config["modules"]
                  if requested in m["objectives"]
                  and _eligible(m["id"], nodes, valid_relations, sb, claims, sources, permitted)]
    if not candidates:
        return {"status": "no_eligible_module", "module": None,
                "reason": "No dynamic scene explains these sourced facts without an unsupported inference.",
                "fallback": "single_sourced_fact_or_non_evidence_shot"}
    # Strong semantic fit first. Editorial preference only resolves a tie;
    # no randomness, no source rewriting and no appearance-based scoring.
    choice = next((m for m in candidates if m["id"] == proposed.get("preferred_module")), candidates[0])
    output = {
        "status": "design_selected_not_renderable", "module": choice["id"],
        "objective": requested, "idea": idea.strip(),
        "node_ids": [n["id"] for n in nodes],
        "relation_labels": [r["label"].strip() for r in valid_relations],
        "visual_output": deepcopy(choice["visual_output"]),
        "animation_beats": deepcopy(choice["animation_beats"]),
        "sound_design": deepcopy(choice["sfx"]),
        "safety_rules": deepcopy(choice["guards"]),
        "disclosure": "ILLUSTRATIVE • NOT ORIGINAL EVIDENCE",
        "render_ready": False,
    }
    if choice["id"] == "map_route":
        output["draw_route"] = any(r["type"] == "route_to" for r in valid_relations)
    return output



def compile_render_payload(sb: dict, scene: dict) -> dict:
    """Compile the design selector into a source-backed Remotion v2 payload.

    Never trust a prefilled board.narrative_v2 from input. The only route into
    production is to revalidate the *entire* scene's claims and relationships
    with the original episode sources, then copy a bounded set of vetted data.
    Displayed document statements, takeaways and link labels are derived from
    cited claim text, never from decorative board fields or free-form ideas.
    """
    plan = design_plan(sb, scene)
    if plan.get("status") != "design_selected_not_renderable":
        return {"status": plan.get("status"), "reason": plan.get("reason", ""),
                "render_ready": False}

    proposed = scene["narrative_evidence"]
    claims, sources = _claims(sb), _sources(sb)
    permitted = _scene_claim_ids(sb, scene)
    allowed_meta = {"order", "date_label", "publication", "channel",
                    "document_type", "attribution", "source_label",
                    "object_kind", "place_label"}
    # Remotion modules have bounded on-phone text capacity. Refuse a
    # too-long documented sentence instead of truncating evidence silently.
    max_node_chars = {
        "timeline_build":90,"map_route":90,"distance_fact":130,"document_reveal":95,
        "call_trace":90,"object_reveal":90,"layout_explain":50,
        "real_connection_board":90,"contradiction_compare":70,
        "media_escalation":64,"unsolved_questions":90,
    }
    elements = []
    for n in proposed["nodes"][:5]:
        claim = claims[n["claim_id"]]
        meta = {k: v for k, v in (n.get("meta") or {}).items()
                if k in allowed_meta and isinstance(v, (str, int)) and type(v) is not bool}
        # The claim itself supplies the text shown on-screen. The node's
        # possibly unrelated display label never enters the visual payload.
        text = str(claim.get("text") or "").strip()
        if not text or len(text) > max_node_chars[plan["module"]]:
            return {"status": "needs_editorial_input", "render_ready": False,
                    "reason": "Source-backed claim text cannot fit the selected mobile visual without being cut."}
        if plan["module"] == "distance_fact" and n.get("kind") == "statement":
            # The text is source-derived, never editorial free text. This
            # module intentionally excludes geographic point locations.
            measure = re.search(r"\\b(about|roughly|approximately)\\s+"
                                r"(\\d[\\d,.]*)\\s+(yards?|metres?|meters?)\\b",
                                text, re.I)
            if measure:
                meta["distance_label"] = (
                    measure.group(1).upper() + " " + measure.group(2) +
                    " " + measure.group(3).upper())
                meta["from_label"] = "WALLACE HOME"
                meta["to_label"] = "PUBLIC TELEPHONE BOX"
        if (plan["module"] == "document_reveal" and n.get("kind") == "document"
                and claim.get("status") == "verified_fact"
                and source_says_street_nonexistent(text)):
            # Derived from the *verified claim*, not decorative authored text.
            meta["address_status"] = "nonexistent"
        elements.append({
            "id": n["id"], "kind": n["kind"], "label": text,
            "claim_id": n["claim_id"], "meta": meta,
        })
    relations = []
    for rel in proposed.get("relations") or []:
        linked = claims[rel["claim_id"]]
        factual = str(linked.get("text") or "").strip()
        if not factual or len(factual) > 75:
            return {"status": "needs_editorial_input", "render_ready": False,
                    "reason": "The verified relationship cannot fit the screen without being cut."}
        relations.append({
            "from": rel["from"], "to": rel["to"], "type": rel["type"],
            "claim_id": rel["claim_id"], "label": factual,
            **({"topic": rel["topic"][:55]} if isinstance(rel.get("topic"), str) else {}),
        })
    # Prefer a specifically authored takeaway only when it is itself a valid
    # sourced claim, otherwise the last cited relationship / first fact wins.
    takeaway_id = proposed.get("takeaway_claim_id")
    if not _claim_is_grounded(takeaway_id, claims, sources, permitted):
        takeaway_id = relations[0]["claim_id"] if relations else elements[0]["claim_id"]
    takeaway = str(claims[takeaway_id].get("text") or "").strip()
    if not takeaway or len(takeaway) > 110:
        return {"status": "needs_editorial_input", "render_ready": False,
                "reason": "The sourced explanatory caption is too long to read on mobile."}
    return {
        "status": "render_ready", "render_ready": True,
        "version": 2, "module": plan["module"], "objective": plan["objective"],
        "idea": takeaway, "nodes": elements, "relations": relations,
        "draw_route": bool(plan.get("draw_route", False)),
        "disclosure": "ILLUSTRATIVE - NOT ORIGINAL EVIDENCE",
    }
