"""ORYNAX composition director v1: deterministic 9:16 editorial layout assessment.

The scene and narrated facts are authoritative. Do not hallucinate objects,
people or links; never move a locked scene, cast actor, or supported evidence.
Composition repairs are deliberately limited to isolated generated floor props,
where placement is a reversible x-coordinate correction in an existing layer.
"""
from __future__ import annotations

import copy
import re

# Normalized portrait zones. Bottom area is left for subtitles + social UI;
# the title band is also avoided for a small, isolated dominant prop.
SUBJECT_X = (0.14, 0.86)
CROP_X = (0.07, 0.93)
LARGE_FLOOR = {
    "farmhouse": .31, "car_sedan": .26, "car_police": .26, "van": .29,
    "bed": .29, "table": .17, "desk": .19, "safe": .13,
    "tree": .14, "bookshelf": .14, "cabinet": .12,
    "farm_mattock": .16, "rustic_table": .22,
}
SUBJECT_WORDS = ("farm_mattock", "farmhouse", "safe", "bed", "door",
                 "car_sedan", "car_police", "van", "clock", "desk", "table")


def _words(text: object) -> list[str]:
    return re.findall(r"[a-z0-9]+", str(text or "").lower().replace("_", " "))


def _target(scene: dict, items: list[dict]) -> tuple[int | None, str]:
    """Prefer the subject explicitly designated by the art director.

    Otherwise make only a non-mutating assessment: a guessed subject must
    not be repositioned as if editorially approved.
    """
    st = scene.get("staging") or {}
    brief = st.get("brief") or {}
    preferred = set(_words(brief.get("primary_subject")))
    if not preferred:
        return None, "unverified"
    ranked = []
    for i, item in enumerate(items):
        tokens = set(_words(item.get("type")))
        coverage = len(tokens & preferred)
        if coverage:
            ranked.append((coverage / max(len(tokens), 1), coverage, i))
    if not ranked:
        return None, "subject_not_in_compositor"
    ranked.sort(reverse=True)
    return ranked[0][2], "brief"


def _mode(scene: dict) -> str:
    shot = scene.get("shot_type", "reconstruction_3d")
    if shot == "evidence_board":
        return "document_board_sparse" if len((scene.get("board") or {}).get("items") or []) <= 3 else "document_board_dense"
    if shot in ("calendar", "timeline", "document", "map"):
        return "information_reveal"
    st = scene.get("staging") or {}
    spec = st.get("spec") or {}
    figures = st.get("figures") or []
    if figures:
        return "character_reveal" if len(figures) == 1 else "group_reconstruction"
    if spec.get("kind") == "exterior":
        return "empty_tension_exterior" if not spec.get("items") else "location_establishing"
    return "single_evidence_focus" if (st.get("brief") or {}).get("primary_subject") else "environment_detail"


def _position(item: dict) -> tuple[float, float]:
    try:
        return float(item.get("x", .5)), float(item.get("scale", 1))
    except (ValueError, TypeError):
        return .5, 1.


def _safe_span(item: dict) -> tuple[float, float]:
    """Approximate 2D bbox of a composed floor prop after layer scaling."""
    x, scale = _position(item)
    layer_scale = {"back": 1., "mid": 1.25, "front": 1.6}.get(item.get("layer"), 1.)
    half = LARGE_FLOOR.get(item.get("type"), .11) * scale * layer_scale
    return x - half, x + half


def _score(items: list[dict], focal: int | None, scene: dict) -> tuple[int, list[str]]:
    issues = []
    if focal is None:
        issues.append("primary_subject_unverified")
    else:
        x, _ = _position(items[focal])
        if not SUBJECT_X[0] <= x <= SUBJECT_X[1]:
            issues.append("primary_subject_outside_portrait_zone")
    for i, it in enumerate(items):
        if it.get("layer") not in ("back", "mid", "front") or it.get("type") not in LARGE_FLOOR:
            continue
        a, b = _safe_span(it)
        if a < CROP_X[0] or b > CROP_X[1]:
            issues.append(f"possible_crop:{i}:{it.get('type')}")
    if not items and not (scene.get("staging") or {}).get("figures"):
        issues.append("empty_compositor")
    # Preserve negative space by design. Low density is not itself a defect.
    cost = sum(17 if x.startswith("possible_crop") else 20 for x in issues)
    return max(0, 100 - min(cost, 100)), issues


def assess(scene: dict, *, repair: bool = True) -> tuple[dict, dict]:
    sc = copy.deepcopy(scene)
    st = sc.get("staging") or {}
    mode = _mode(sc)
    report = {"scene_id": sc.get("scene_id"), "mode": mode, "portrait": "9:16",
              "safe_x": list(SUBJECT_X), "repairs": [], "issues": []}
    spec = st.get("spec") or {}
    items = spec.get("items") if st.get("setting") == "generated" else None
    if not isinstance(items, list):
        report.update(score=None, status="no_generated_geometry")
        return sc, report
    focal, source = _target(sc, items)
    report["primary_source"] = source
    before, earlier = _score(items, focal, sc)
    report["score_before"] = before

    # Only move an explicitly selected *isolated* prop. Avoid any changes to
    # hosts/supports, cast figures, movement paths or stage-locked compositions.
    locked = bool(st.get("spec_locked") or st.get("figures") or st.get("required_props"))
    if repair and focal is not None and not locked:
        it = items[focal]
        x, scale = _position(it)
        if it.get("type") in LARGE_FLOOR and it.get("layer") in ("back", "mid", "front"):
            a, b = _safe_span(it)
            # Do not break support relationships. Top props depend on nearest
            # furniture, and a wall element may refer to the same landmark.
            has_dependents = any(
                j != focal and abs(_position(other)[0] - x) < .25
                and (other.get("layer") == it.get("layer")
                     or other.get("layer") == "wall")
                for j, other in enumerate(items)
            )
            # A constrained nudge only, when the object is in danger of cropping.
            if not has_dependents and (a < CROP_X[0] or b > CROP_X[1]):
                half = (b - a) / 2
                low, high = CROP_X[0] + half, CROP_X[1] - half
                if low < high:
                    new_x = round(min(high, max(low, x)), 4)
                    if abs(new_x - x) <= .18 and abs(new_x - x) > .001:
                        it["x"] = new_x
                        report["repairs"].append({"kind": "protect_crop", "type": it["type"],
                                                  "from_x": x, "to_x": new_x})
    after, issues = _score(items, focal, sc)
    report.update(score=after, issues=issues, issues_before=earlier,
                  status="review" if after < 65 else "accepted")
    # Never silently block publishing merely because the subject is unknown;
    # report low-confidence assessment for optional editorial review.
    return sc, report


def direct(sb: dict) -> tuple[dict, dict]:
    out = copy.deepcopy(sb)
    reports = []
    from .prop_support import support_plan
    from .light_consistency import audit as audit_light
    for i, scene in enumerate(out.get("scenes") or []):
        out["scenes"][i], report = assess(scene)
        st = out["scenes"][i].get("staging") or {}
        if st.get("setting") == "generated" and isinstance(st.get("spec"), dict):
            # Locked scenes are never repositioned automatically, but their
            # unsupported objects still show up in pre-render review.
            st["spec"], qa = support_plan(st["spec"], repair=not st.get("spec_locked"))
            report["physical_support"] = qa
            report["support_errors"] = sum(q["code"] in ("missing_support", "unsupported", "invalid_depth") for q in qa)
            st["spec"], lighting = audit_light(st["spec"], st.get("brief"), repair=not st.get("spec_locked"))
            report["lighting"] = lighting
            report["light_errors"] = len(lighting["unresolved"])
            if report["support_errors"] or report["light_errors"]:
                report["status"] = "review"
        reports.append(report)
    return out, {"version": 1, "portrait": "9:16", "scenes": reports,
                 "repairs": sum(len(r["repairs"]) for r in reports),
                 "review": [r["scene_id"] for r in reports if r.get("status") == "review"]}
