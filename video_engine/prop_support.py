"""Shared 2D support geometry for generated props.

All distances are in authored Composer.tsx world coordinates; avoid guessing
surface contact from a generic x-distance or different depth layer. Fixing a
misplaced tabletop prop is conservative: only its x coordinate may change,
only toward an existing same-layer physical support.
"""
from __future__ import annotations
from copy import deepcopy

LAYERS = {"back": (1384, 1.0), "mid": (1440, 1.25), "front": (1770, 1.6)}
LAYER_SCALE = {layer: scale for layer, (_, scale) in LAYERS.items()}
# Composer.tsx SUPPORTS / surfaceHalf, base local pixel dimensions.
SURFACES = {
    "interview_table": (188, 205),
    "table": (150, 170), "desk": (160, 200),
    "counter": (224, 320), "cabinet": (420, 110),
    "dummy_bed": (110, 200), "chess_table": (156, 220), "garage_workbench": (210, 300),
    "rustic_table": (180, 210),
}
FLOOR_OK = {"briefcase", "papers", "cash", "bottle", "ransom_note"}
TABLETOP = {
    "microscope", "document_tray",
    "phone", "typewriter", "desk_lamp", "computer_crt", "cash_register",
    "radio", "ashtray", "spoon_tools", "dummy_head", "ledger",
    "headphones", "magnifier", "sealed_envelope", "cipher_sheet",
    "period_diary", "written_message_envelope",
    "ticket_stub", "fingerprint_kit", "evidence_bag", "police_notebook",
}
INSET_PX = 12
MAX_NUDGE = .15


def _num(value, default=1.0):
    try:
        return float(value)
    except (ValueError, TypeError):
        return default


def _candidates(item: dict, items: list[dict]):
    x = _num(item.get("x"), .5) * 1080
    layer = item.get("layer")
    for host in items:
        if host is item or host.get("layer") != layer or host.get("type") not in SURFACES:
            continue
        height, half_width = SURFACES[host["type"]]
        hs = LAYER_SCALE[layer] * max(.5, min(1.8, _num(host.get("scale"))))
        center = _num(host.get("x"), .5) * 1080
        reach = max(0, half_width * hs - INSET_PX)
        if reach > 0:
            yield (abs(x - center), center, reach, height * hs, host)


def support_plan(spec: dict, *, repair: bool = True) -> tuple[dict, list[dict]]:
    """Return a copy and honest support QA findings for 2D generated scenes.

    Corrections never introduce new assets or alter furniture, people or depth.
    Unresolvable items remain untouched but receive an actionable QA failure.
    """
    out = deepcopy(spec)
    items = out.get("items") or []
    findings = []
    for i, prop in enumerate(items):
        if not isinstance(prop, dict) or prop.get("type") not in TABLETOP:
            continue
        layer = prop.get("layer")
        if layer not in LAYER_SCALE:
            findings.append({"index": i, "type": prop.get("type"), "code": "invalid_depth"})
            continue
        nearby = sorted(_candidates(prop, items), key=lambda c: c[0])
        if nearby and nearby[0][0] <= nearby[0][2]:
            continue  # Already resting within the actual support footprint.
        if not nearby:
            findings.append({"index": i, "type": prop["type"], "code": "missing_support",
                             "layer": layer})
            continue
        dist, center, reach, _height, host = nearby[0]
        old_x = _num(prop.get("x"), .5)
        min_x = (center - reach) / 1080
        max_x = (center + reach) / 1080
        new_x = round(min(max_x, max(min_x, old_x)), 4)
        if repair and abs(new_x - old_x) <= MAX_NUDGE and .08 <= new_x <= .92:
            prop["x"] = new_x
            findings.append({"index": i, "type": prop["type"], "code": "repaired",
                             "from_x": old_x, "to_x": new_x,
                             "support": host["type"], "layer": layer})
        else:
            findings.append({"index": i, "type": prop["type"], "code": "unsupported",
                             "layer": layer, "nearest": host["type"]})
    return out, findings
