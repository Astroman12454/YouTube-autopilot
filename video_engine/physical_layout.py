"""Conservative physical layout audit for ORYNAX generated 2D scenes.

Reports unsupported tabletop props and overlapping solid furniture; does not
invent support surfaces or move historical evidence. The renderer independently
enforces pixel-exact support contact.
"""
from __future__ import annotations

from .scene_director import TOP_TYPES

LAYERS = {"back": (1384, 1.), "mid": (1440, 1.25), "front": (1770, 1.6)}
SUPPORT_HEIGHTS = {"table": 150, "desk": 160, "counter": 224, "cabinet": 420, "dummy_bed": 110, "chess_table": 156, "garage_workbench": 210}
SUPPORT_HALF = {"table": 170, "desk": 200, "counter": 300, "cabinet": 110, "dummy_bed": 200, "chess_table": 220, "garage_workbench": 300}
SOLIDS_HALF = {"table": 170, "desk": 200, "counter": 300, "cabinet": 110,
               "bed": 300, "sofa": 260, "safe": 120, "crate": 100,
               "car_sedan": 280, "car_police": 280, "van": 300,
               "wood_cabin": 290, "period_shopfront": 330, "horse_cart": 300, "cinema_seats": 260, "diner_booth": 305,
               "church_pew": 300, "chess_table": 220, "garage_workbench": 300}
# A briefcase can be placed on the floor as a deliberate prop; a phone or
# typewriter on bare ground is a strong signal of an unsupported set.
SURFACE_REQUIRED = set(TOP_TYPES) - {"briefcase", "cash", "papers", "ransom_note", "bottle"}
W = 1080


def _num(item, field, default=1.):
    try:
        return float(item.get(field, default))
    except (TypeError, ValueError):
        return default


def _scale(item):
    layer = str(item.get("layer"))
    return LAYERS.get(layer, (0, 1.))[1] * min(1.8, max(.5, _num(item, "scale")))


def support_for(item: dict, items: list[dict]) -> dict | None:
    """Same bounds convention as the Composer.tsx render pass."""
    layer = item.get("layer")
    x = _num(item, "x", .5) * W
    candidates = []
    for host in items:
        if host is item or host.get("layer") != layer or host.get("type") not in SUPPORT_HEIGHTS:
            continue
        distance = abs(_num(host, "x", .5) * W - x)
        reach = max(0, SUPPORT_HALF[host["type"]] * _scale(host) - 12)
        if distance <= reach:
            candidates.append((distance, host))
    return min(candidates, key=lambda p: p[0])[1] if candidates else None


def audit_scene(scene: dict) -> list[dict]:
    st = scene.get("staging") or {}
    if st.get("setting") != "generated":
        return []
    spec = st.get("spec") or {}
    items = [it for it in (spec.get("items") or []) if isinstance(it, dict)]
    sid = scene.get("scene_id")
    findings = []
    for item in items:
        kind = str(item.get("type") or "")
        if kind in SURFACE_REQUIRED and item.get("layer") in LAYERS and not support_for(item, items):
            findings.append({"code": "PHYS_SUPPORT", "severity": "warning",
                             "scene_id": sid, "object": kind,
                             "detail": "Tabletop object has no real support at its x/layer; renderer grounds it"})
    # Flag real, same-depth furniture overlaps, but do not automatically move
    # pieces: a desk and chair may overlap intentionally in the illustration.
    for i, a in enumerate(items):
        if a.get("type") not in SOLIDS_HALF or a.get("layer") not in LAYERS:
            continue
        ax = _num(a, "x", .5) * W
        ar = SOLIDS_HALF[a["type"]] * _scale(a)
        for b in items[i + 1:]:
            if b.get("type") not in SOLIDS_HALF or b.get("layer") != a.get("layer"):
                continue
            bx = _num(b, "x", .5) * W
            br = SOLIDS_HALF[b["type"]] * _scale(b)
            overlap = ar + br - abs(ax - bx)
            if overlap > min(ar, br) * .85:
                findings.append({"code": "PHYS_OVERLAP", "severity": "warning",
                                 "scene_id": sid, "object": f"{a['type']} + {b['type']}",
                                 "detail": "Large same-depth furniture overlap; requires editorial review"})
    return findings


def audit(sb: dict) -> dict:
    findings = [f for sc in sb.get("scenes") or [] for f in audit_scene(sc)]
    return {"version": 1, "findings": findings,
            "scenes_to_review": sorted({f["scene_id"] for f in findings if f.get("scene_id")})}
