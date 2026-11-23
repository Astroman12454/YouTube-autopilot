"""Scene-by-scene semantic direction linked to real artwork and sourced facts.

Complements visual_progression: changing a pan is not meaningful visual
storytelling. This module never creates props, people, evidence or movement.
Only explicit, verified physical subjects become the compositor's focus.
"""
from __future__ import annotations
from collections import Counter
from copy import deepcopy

ROLES = frozenset(("orientation", "approach", "action", "absence", "discovery",
                   "investigation", "evidence", "contrast", "aftermath",
                   "judicial", "turning_point", "unresolved", "transition"))
BOARD_KEYS = ("items", "lines", "events", "points", "date", "text", "narrative_v2")


def issue(code, sid, detail, fix, blocking=True):
    return {"code": code, "scene_id": sid, "detail": detail, "next_edit": fix,
            "severity": "blocking" if blocking else "review"}


def available(sc):
    st = sc.get("staging") or {}
    spec = st.get("spec") or {}
    board = sc.get("board") or {}
    return {
        "prop": {it["type"] for it in spec.get("items") or []
                 if isinstance(it, dict) and it.get("type")},
        "cast": {f["cast_id"] for f in st.get("figures") or []
                 if isinstance(f, dict) and f.get("cast_id")},
        "environment": {str(v) for v in (spec.get("backdrop"),
                         (spec.get("wall") or {}).get("style"))
                        if v and v != "none"},
        "board": {key for key in BOARD_KEYS if board.get(key)},
    }


def verified(sb):
    src = {s.get("source_id") for s in sb.get("sources") or []
           if isinstance(s, dict) and str(s.get("url") or "").startswith("https://")}
    return {c.get("claim_id") for c in sb.get("claims") or []
            if isinstance(c, dict) and c.get("status") == "verified_fact"
            and src.intersection(c.get("source_ids") or [])}


def direct(sb):
    output = deepcopy(sb)
    strict = bool((output.get("provenance") or {}).get(
        "visual_story_direction_required"))
    good_claims = verified(output)
    cast = {c.get("cast_id") for c in output.get("cast") or []
            if isinstance(c, dict)}
    narration = {}
    for s in (output.get("narration") or {}).get("segments") or []:
        narration.setdefault(s.get("scene_id"), set()).update(s.get("claim_ids") or [])
    issues, shots, signatures = [], [], []
    focus_count, role_counts = 0, Counter()
    for sc in sorted(output.get("scenes") or [], key=lambda s: s.get("order", 0)):
        sid = str(sc.get("scene_id") or "?")
        present = available(sc)
        options = [{"kind": typ, "id": key}
                   for typ, keys in present.items() for key in sorted(keys)]
        visual = sc.get("visual_story")
        if not isinstance(visual, dict):
            if strict:
                issues.append(issue("STORY_VISUAL_MISSING", sid,
                                    "Shot lacks a sourced narrative visual intention.",
                                    "Set role, visible subject, claim_ids and why_this_image."))
            shots.append({"scene_id": sid, "status": "NEEDS_DIRECTION",
                          "available_subjects": options})
            signatures.append(None)
            continue
        role = visual.get("role")
        subject = visual.get("subject") or {}
        if not isinstance(subject, dict):
            subject = {}
        kind, target = subject.get("kind"), subject.get("id")
        ids = set(visual.get("claim_ids") or [])
        allowed = (set((sc.get("evidence_basis") or {}).get("claim_ids") or [])
                   | narration.get(sid, set())) & good_claims
        if role not in ROLES:
            issues.append(issue("STORY_ROLE", sid, f"Unknown dramatic role {role!r}.",
                                "Choose a documented dramatic role."))
        else:
            role_counts[role] += 1
        why = visual.get("why_this_image")
        if not isinstance(why, str) or len(why.strip()) < 18:
            issues.append(issue("STORY_PURPOSE", sid,
                                "Missing useful explanation of why this picture matters.",
                                "Explain what the visible subject contributes to this fact."))
        if not ids or ids - allowed:
            issues.append(issue("STORY_CLAIM", sid,
                                "Visual motive lacks verified claims from this narration.",
                                "Use only claim IDs supported by this scene and sources."))
        # Untrusted/generated JSON may contain arrays or objects as identifiers:
        # reject them as unsupported, never raise TypeError during preflight.
        valid = (isinstance(kind, str) and isinstance(target, str)
                 and kind in present and target in present[kind])
        if kind == "cast" and target not in cast:
            valid = False
        if kind == "board" and sc.get("shot_type") == "reconstruction_3d":
            valid = False
        if kind == "negative_space":
            valid = role in ("absence", "unresolved", "transition") and bool(
                present["environment"] or present["prop"])
        if not valid:
            issues.append(issue("STORY_SUBJECT_NOT_RENDERED", sid,
                                f"Subject {kind}:{target} is not present in renderer.",
                                "Pick an existing physically rendered subject; never invent evidence."))
        if kind == "negative_space" and role in ("evidence", "discovery", "judicial"):
            issues.append(issue("STORY_UNSUPPORTED_VISUAL", sid,
                                "An evidential image requires an actual visible subject.",
                                "Choose a sourced document or rendered physical subject."))
        if strict and valid and kind == "prop" and ids and ids <= allowed:
            staging = sc.setdefault("staging", {})
            prior = (staging.get("brief") or {}).get("primary_subject")
            if prior and prior != target:
                issues.append(issue("STORY_FOCUS_CONFLICT", sid,
                                    f"Compositor focuses {prior}, director chose {target}.",
                                    "Resolve the conflict without replacing the actual prop."))
            else:
                staging.setdefault("brief", {})["primary_subject"] = target
                focus_count += 1
        signatures.append((role, kind, target) if valid else None)
        shots.append({"scene_id": sid, "role": role,
                      "subject": {"kind": kind, "id": target},
                      "status": "FOCUS_CONFIRMED" if valid else "NEEDS_DIRECTION",
                      "claim_ids": sorted(ids), "available_subjects": options})
    for i in range(2, len(signatures)):
        if signatures[i] is not None and signatures[i-2] == signatures[i-1] == signatures[i]:
            issues.append(issue(
                "STORY_REPETITIVE_MEANING", shots[i]["scene_id"],
                "Three cuts repeat the same role and subject despite camera differences.",
                "Give the next shot a different sourced narrative function or subject.",
                blocking=strict))
    if strict and len(shots) >= 5 and role_counts and max(role_counts.values()) == len(shots):
        issues.append(issue(
            "STORY_SINGLE_PURPOSE", shots[-1]["scene_id"],
            "Every scene uses the same storytelling function.",
            "Consider a verified discovery, contrast or consequence, if relevant.",
            blocking=False))
    # Older/partially migrated stories remain inspectable, never blocked by
    # a contract they did not explicitly opt into.
    if not strict:
        for finding in issues:
            finding["severity"] = "review"
    blockers = [x for x in issues if x["severity"] == "blocking"]
    return output, {
        "version": 1, "required": strict, "passed": not blockers,
        "blocking": blockers,
        "review": [x for x in issues if x["severity"] == "review"],
        "shot_map": shots, "role_counts": dict(role_counts),
        "focused_prop_count": focus_count, "publication_allowed": False,
        "requires_render_review": True,
    }
