"""Evidence-grounded camera framing for the existing 1080x1920 compositor.

Only the explicitly authored primary subject may be used as a camera target.
No text-keyword-only guessing, no invented objects, and no changes to actors
or scene geometry. Estimates match Composer.tsx placement conventions.
"""
from __future__ import annotations

import re

LAYER = {"back": (1384, 1.0), "mid": (1440, 1.25), "front": (1770, 1.6)}
# Height of the visible object above its world-floor base in Composer.tsx.
# Conservative estimates for vertical point of interest, not collision hulls.
HEIGHT = {"farmhouse": 780, "farm_mattock": 310, "rustic_table": 180,
          "desk": 160, "table": 150, "bed": 210, "dummy_bed": 240,
          "safe": 260, "car_sedan": 260, "car_police": 280, "van": 300,
          "door": 520, "old_latch": 130, "clock": 140, "computer_crt": 180,
          "tv_crt": 360, "hay_bale": 170, "oil_lantern": 300}
SURFACES = {"table": (150, 170), "desk": (160, 200),
            "counter": (224, 300), "cabinet": (420, 110),
            "dummy_bed": (110, 200)}
TOP = {"phone", "typewriter", "desk_lamp", "papers", "cash", "bottle",
       "computer_crt", "cash_register", "radio", "ashtray", "briefcase",
       "spoon_tools", "dummy_head", "ledger", "headphones", "magnifier",
       "ransom_note"}


def _tokens(s: object) -> set[str]:
    return set(re.findall(r"[a-z0-9]+", str(s or "").lower().replace("_", " ")))


def subject_focus(scene: dict) -> dict | None:
    """Resolve the primary narrative subject to an actual illustrated object.

    Only authored primary_subject + present compositor item count. Reject an
    ambiguous match, unsafe side framing, or a tabletop item with no host.
    """
    st = scene.get("staging") or {}
    if st.get("setting") != "generated":
        return None
    brief = st.get("brief") or {}
    wanted = _tokens(brief.get("primary_subject"))
    if not wanted:
        return None
    items = (st.get("spec") or {}).get("items") or []
    ranked = []
    for i, item in enumerate(items):
        if not isinstance(item, dict) or item.get("layer") not in LAYER and item.get("layer") != "wall":
            continue
        typ = _tokens(item.get("type"))
        if not typ or not typ.issubset(wanted):
            continue
        try:
            x = float(item["x"])
            sc = max(.5, min(1.8, float(item.get("scale", 1))))
        except (ValueError, TypeError, KeyError):
            continue
        if not .16 <= x <= .84:
            continue
        ranked.append((len(typ), i, item, x, sc))
    if not ranked:
        return None
    ranked.sort(key=lambda r: -r[0])
    if len(ranked)>1 and ranked[0][0] == ranked[1][0]:
        return None
    _, idx, item, x, sc = ranked[0]
    typ = str(item["type"])
    layer = item["layer"]
    if layer == "wall":
        try:
            y = (420 + max(0., min(1., float(item.get("y", .45)))) * (1390 - 900)) / 1920
        except (TypeError, ValueError):
            return None
    else:
        ground, ls = LAYER[layer]
        scale = ls * sc
        lift = 0.
        if typ in TOP:
            # A tabletop focal item needs a compatible real surface.
            support_options = []
            for host in items:
                if host is item or host.get("layer") != layer or host.get("type") not in SURFACES:
                    continue
                try:
                    host_x = float(host["x"])
                    host_scale = ls * max(.5, min(1.8, float(host.get("scale", 1))))
                except (KeyError, ValueError, TypeError):
                    continue
                h, half = SURFACES[host["type"]]
                dist = abs(host_x - x)*1080
                if dist <= half*host_scale-12:
                    support_options.append((dist, h*host_scale))
            if not support_options:
                return None
            lift = min(support_options)[1]
        y = (ground - lift - HEIGHT.get(typ, 180) * scale * .42)/1920
    if not .18 <= y <= .83:
        return None
    return {"x": round(x, 4), "y": round(y, 4),
            "type": typ, "index": idx, "source": "authored_primary_subject"}
