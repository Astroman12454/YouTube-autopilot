"""ORYNAX phase 10: unified, deterministic release readiness audit.

Combines the independent visual / historical / lighting / physical and
cinematic-continuity checks. Runs BEFORE rendering and publishing. It never
changes the storyboard or invents evidence. A passing result means only that
pre-render code checks did not find a blocking defect; a real MP4 still needs
frame and independent editorial review.
"""
from __future__ import annotations

from typing import Any


def collect(manifest: dict[str, Any]) -> dict[str, Any]:
    """Normalize severity across existing subsystems; no expensive I/O."""
    blocking: list[dict] = []
    review: list[dict] = []
    seen: set[tuple[str, str, str, str]] = set()

    def add(*, scene_id=None, code: str, detail: str, source: str,
            severity: str = "review", subject: str = ""):
        issue = {"scene_id": scene_id, "code": code, "detail": detail,
                 "source": source, "severity": "blocking" if severity == "blocking" else "review"}
        if subject:
            issue["subject"] = subject
        key = (str(scene_id), code, source, subject)
        if key in seen:
            return
        seen.add(key)
        (blocking if severity == "blocking" else review).append(issue)

    visual = manifest.get("visual_qa") or {}
    for f in visual.get("fallbacks") or []:
        sev = f.get("severity")
        if sev not in {"high", "medium"} and not f.get("meaning_changed"):
            continue
        add(scene_id=f.get("scene_id"), code="R10_VISUAL_FALLBACK",
            source="visual_director", severity="blocking" if sev == "high" or f.get("meaning_changed") else "review",
            detail=f"Unresolved semantic replacement: {f.get('missing', 'unknown')}",
            subject=str(f.get("missing", "")))
    for q in visual.get("qa") or []:
        if q.get("severity") not in ("high", "medium"):
            continue
        add(scene_id=q.get("scene_id"), code="R10_VISUAL_QA",
            source="visual_director", severity="blocking" if q.get("severity") == "high" else "review",
            detail=str(q.get("detail") or q.get("code") or "Visual QA finding"),
            subject=str(q.get("code") or ""))
    historical = visual.get("historical") or {}
    for sc in historical.get("scenes") or []:
        for w in sc.get("warnings") or []:
            if w.get("severity") not in ("high", "medium"):
                continue
            add(scene_id=sc.get("scene_id"), code="R10_HISTORICAL",
                source="historical_sets", severity="blocking" if w["severity"] == "high" else "review",
                detail=str(w.get("detail") or w.get("code") or "Historical conflict"),
                subject=str(w.get("code") or ""))
    for q in historical.get("qa") or []:
        if q.get("severity") not in ("high", "medium"):
            continue
        add(scene_id=q.get("scene_id"), code="R10_SET_REUSE",
            source="historical_sets", severity="blocking" if q["severity"] == "high" else "review",
            detail=str(q.get("detail") or q.get("code") or "Historical location reuse"),
            subject=str(q.get("code") or ""))

    composition = manifest.get("composition") or {}
    for sc in composition.get("scenes") or []:
        sid = sc.get("scene_id")
        if sc.get("status") == "review":
            add(scene_id=sid, code="R10_COMPOSITION", source="composition_director",
                detail="Scene composition requires editorial review")
        light = sc.get("lighting") or {}
        for w in light.get("unresolved") or []:
            add(scene_id=sid, code="R10_LIGHT_SOURCE", source="light_consistency",
                severity="blocking",
                detail=f"Unresolved physical light source: {w.get('code') or w.get('type')}",
                subject=str(w.get("code") or w.get("type") or ""))
        for w in sc.get("physical_support") or []:
            if w.get("code") not in ("missing_support", "unsupported", "invalid_depth"):
                continue
            add(scene_id=sid, code="R10_PROP_SUPPORT", source="prop_support",
                severity="blocking",
                detail=f"Object has no valid physical support: {w.get('type')}",
                subject=str(w.get("type") or w.get("index") or ""))

    for w in (manifest.get("physical_layout") or {}).get("findings") or []:
        if w.get("code") not in ("PHYS_SUPPORT", "PHYS_OVERLAP"):
            continue
        add(scene_id=w.get("scene_id"), code="R10_PHYSICS",
            source="physical_layout",
            severity="blocking" if w.get("code") == "PHYS_SUPPORT" else "review",
            detail=str(w.get("detail") or "Object collision / support warning"),
            subject=str(w.get("object") or ""))

    animation = manifest.get("animation") or {}
    if animation.get("error"):
        add(scene_id=None, code="R10_ANIMATION_ENGINE",
            source="animation_director", severity="blocking",
            detail="Upgraded animation engine failed; do not silently publish a v1 fallback")
    for issue in (animation.get("continuity") or {}).get("issues") or []:
        if issue.get("severity") not in ("high", "medium", "low"):
            continue
        add(scene_id=issue.get("scene_id"), code="R10_CONTINUITY",
            source="shot_continuity",
            severity="blocking" if issue.get("severity") == "high" else "review",
            detail=str(issue.get("detail") or issue.get("code") or "Continuity warning"),
            subject=str(issue.get("code") or ""))

    return {"version": 1, "validation_level": "pre_render_only",
            "passed": len(blocking) == 0, "blocking": blocking, "review": review,
            "blocking_count": len(blocking), "review_count": len(review),
            "requires_actual_render_review": True}


def safe_to_render(report: dict[str, Any]) -> bool:
    """Avoid spending production credits on scenes already known to be defective."""
    return not report.get("blocking")


def blocking_for_gate(report: dict[str, Any]) -> list[dict]:
    """Adapt issues to generator.visual_gate without duplicating gate logic."""
    return [
        {"code": f["code"], "severity": "blocking", "scene_id": f["scene_id"],
         "detail": f["detail"]}
        for f in report.get("blocking") or []
    ]
