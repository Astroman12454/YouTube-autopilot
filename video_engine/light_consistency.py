"""ORYNAX step 6: physical-source-consistent lighting for generated 2D sets.

Never manufacture a practical lamp, neon sign, police beacon, spotlight or
window to justify a color treatment. Scene mood may tint the scene, but a
directional beam / hard shadow must have a believable source. A locked
storyboard is audited but not rewritten.
"""
from __future__ import annotations

from copy import deepcopy
import math

PRACTICALS: dict[str, tuple[str, ...]] = {
    "lamp": ("floor_lamp", "desk_lamp", "oil_lantern", "streetlamp", "gas_streetlamp"),
    "window": ("window", "shutter_window", "blinds"),
    "blinds": ("blinds", "window", "shutter_window"),
    "tv": ("tv_crt", "computer_crt", "monitors"),
    "police": ("car_police",),
    "neon": ("marquee",),
}
WALL_ONLY = {"window", "shutter_window", "blinds", "monitors"}
NATURAL = {"sun", "moon"}
DIRECTIONAL = set(PRACTICALS) | {"spot", "overhead", "sun", "moon"}
OFFSCREEN = ("offscreen", "off-screen", "ceiling", "flashlight", "searchlight",
             "torch", "headlights", "spotlight", "visible source")


def _x(value, default=.5):
    try:
        val = float(value)
        return max(.05, min(.95, val)) if math.isfinite(val) else default
    except (ValueError, TypeError):
        return default


def _sources(items, light_type):
    allowed = PRACTICALS.get(light_type, ())
    return [
        o for o in items if isinstance(o, dict)
        and o.get("type") in allowed
        and ((o.get("layer") == "wall") if o.get("type") in WALL_ONLY
             else o.get("layer") in ("back", "mid", "front"))
    ]


def audit(spec: dict, brief: dict | None = None, *, repair=True) -> tuple[dict, dict]:
    out = deepcopy(spec)
    brief = brief or {}
    findings = []
    kind = out.get("kind")
    time = out.get("time", "day")
    items = out.get("items") or []
    current = out.get("light") or {}
    typ = current.get("type")
    locked = not repair
    if not typ:
        # Outdoor sunlight / moonlight can originate outside the frame.
        # Inside, derive a practical light ONLY when the prop actually exists.
        candidate = ("sun" if time == "day" else "moon") if kind == "exterior" else None
        for t in ("lamp", "window", "tv", "police", "neon"):
            if kind == "interior" and candidate is None and _sources(items, t):
                candidate = t
        if candidate is None:
            candidate = "ambient"
        findings.append({"code": "ambient_or_environment_default", "type": candidate})
        if repair:
            out["light"] = {"type": candidate, "x": _x(
                _sources(items, candidate)[0].get("x") if _sources(items, candidate) else .5),
                "shadow": "soft", "haze": False}
        typ = candidate
        current = out.get("light") or {"type": typ, "x": .5}

    mismatch = (
        typ == "sun" and time == "night"
        or typ == "moon" and time == "day"
        or typ in NATURAL and kind == "interior"
             and not _sources(items, "window")
        or typ == "overhead" and kind != "interior"
    )
    if mismatch:
        replacement = ("moon" if time == "night" else "sun") if kind == "exterior" else "ambient"
        findings.append({"code": "time_or_set_mismatch", "type": typ,
                         "suggested": replacement, "resolved": repair})
        if repair:
            out["light"] = {**current, "type": replacement, "shadow": "soft",
                            "haze": False}
            typ = replacement
            current = out["light"]

    if typ in PRACTICALS:
        hosts = _sources(items, typ)
        if not hosts:
            setup = str(brief.get("lighting_setup") or "").lower()
            allowed_offscreen = any(word in setup for word in OFFSCREEN)
            if not allowed_offscreen:
                findings.append({"code": "source_not_visible", "type": typ,
                                 "resolved": repair})
                if repair:
                    out["light"] = {**current, "type": "ambient", "shadow": "soft",
                                    "haze": False}
                    typ = "ambient"
                    current = out["light"]
        else:
            # Keep existing light direction when supported, but attach it to
            # the closest actual emitter rather than an arbitrary side.
            best = min(hosts, key=lambda o: abs(_x(o.get("x")) - _x(current.get("x"))))
            true_x = _x(best.get("x"))
            old_x = _x(current.get("x"))
            if abs(true_x-old_x) > .035:
                findings.append({"code": "source_position_mismatch",
                                 "type": typ, "from_x": old_x, "to_x": true_x,
                                 "resolved": repair})
                if repair:
                    out["light"] = {**current, "x": true_x}
                    current = out["light"]
    elif typ == "spot":
        setup = str(brief.get("lighting_setup") or "").lower()
        if not any(x in setup for x in ("searchlight", "flashlight", "spotlight", "torch", "headlights")):
            findings.append({"code": "unmotivated_spotlight", "resolved": repair})
            if repair:
                out["light"] = {**current, "type": "ambient", "shadow": "soft",
                                "haze": False}
                typ = "ambient"
    elif typ not in NATURAL | {"overhead", "ambient"}:
        findings.append({"code": "unknown_light_source", "type": typ,
                         "resolved": repair})
        if repair:
            out["light"] = {"type": "ambient", "x": .5, "shadow": "soft",
                            "haze": False}
            typ = "ambient"

    if repair and isinstance(out.get("light"), dict):
        l = out["light"]
        l["x"] = _x(l.get("x"))
        if l.get("type") == "ambient":
            l["shadow"] = "soft"
            l["haze"] = False

    return out, {"type": (out.get("light") or {}).get("type", typ),
                 "findings": findings,
                 "unresolved": [a for a in findings if a.get("resolved") is False],
                 "repaired": sum(a.get("resolved") is True for a in findings),
                 "locked": locked}
