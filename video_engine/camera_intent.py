"""Evidence-grounded camera framing for the existing 1080x1920 compositor.

Only the explicitly authored primary subject may be used as a camera target.
No text-keyword-only guessing, no invented objects, and no changes to actors
or scene geometry. Estimates match Composer.tsx placement conventions.
"""
from __future__ import annotations

import re

from .prop_support import LAYERS as LAYER, SURFACES
# Height of the visible object above its world-floor base in Composer.tsx.
# Conservative estimates for vertical point of interest, not collision hulls.
HEIGHT = {"farmhouse": 780, "farm_mattock": 310, "rustic_table": 180,
          "desk": 160, "table": 150, "bed": 210, "dummy_bed": 240,
          "safe": 260, "car_sedan": 260, "car_police": 280, "van": 300,
          "door": 520, "old_latch": 130, "clock": 140, "computer_crt": 180,
          "tv_crt": 360, "hay_bale": 170, "oil_lantern": 300,
          "period_diary": 178, "written_message_envelope": 165}
TOP = {"phone", "typewriter", "desk_lamp", "papers", "cash", "bottle",
       "computer_crt", "cash_register", "radio", "ashtray", "briefcase",
       "spoon_tools", "dummy_head", "ledger", "headphones", "magnifier",
       "ransom_note", "period_diary", "written_message_envelope", "sealed_envelope",
       "cipher_sheet", "ticket_stub", "fingerprint_kit", "evidence_bag", "police_notebook"}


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


# Camera protection uses the final, corrected actor positions (world pixels).
# These conservative silhouettes include hats, hands and walking feet.
def actor_bounds(actions: list[dict]) -> tuple[float, float, float, float] | None:
    boxes = []
    supported = {"actor_idle", "actor_walk", "actor_run", "actor_talk",
                 "actor_phone", "actor_point", "actor_read", "actor_write",
                 "actor_sit", "actor_look", "actor_examine", "actor_window",
                 "actor_react", "actor_raise_hands", "actor_crouch", "actor_exchange", "actor_meet", "actor_handshake", "actor_enter_vehicle", "actor_exit_vehicle", "actor_contact_reaction", "actor_offscreen_impact"}
    for a in actions:
        typ = a.get("type")
        if typ not in supported or a.get("exit"):
            continue
        s = max(.1, float(a.get("scale") or 1))
        x = float(a.get("x", .4)) * 1080
        y = float(a.get("y", .8)) * 1920
        radius = (250 if typ in ("actor_point", "actor_examine", "actor_raise_hands") or a.get("carry")
                  else 145) * s
        if typ in ("actor_enter_vehicle","actor_exit_vehicle"):
            radius = 420 * float(a.get("vehicle_scale") or .75)
        xs = [x]
        if typ in ("actor_walk", "actor_run", "actor_exchange", "actor_meet", "actor_handshake", "actor_contact_reaction"):
            xs.append(float(a.get("x2", a.get("x", .4))) * 1080)
        if typ == "actor_write":
            desk = float(a.get("ox", .3)) * 1080
            xs = [desk - 250 * s]
            # Include the tabletop, pen and supported document in the shot.
            boxes.append((desk - 220, y - 310, desk + 220, y + 20))
        if typ == "actor_window" and a.get("ox") is not None:
            wx, wy = float(a["ox"]) * 1080, float(a.get("oy", .42)) * 1920
            boxes.append((wx - 150*s, wy - 190*s, wx + 150*s, wy + 190*s))
        boxes.append((min(xs) - radius, y - 650*s, max(xs) + radius, y + 25*s))
    if not boxes:
        return None
    return (min(b[0] for b in boxes), min(b[1] for b in boxes),
            max(b[2] for b in boxes), max(b[3] for b in boxes))


def _fit_axis(low, high, pivot, screen_low, screen_high, scale, limit, preferred):
    # Solve the exact camera projection for the interval that fits the subject.
    lo = max(-limit, high - pivot - (screen_high - pivot) / scale)
    hi = min(limit, low - pivot - (screen_low - pivot) / scale)
    if lo <= hi:
        offset = max(lo, min(hi, preferred))
    else:
        offset = max(-limit, min(limit, (lo + hi) / 2))
    left = pivot + scale * (low - pivot - offset)
    right = pivot + scale * (high - pivot - offset)
    loss = max(0., screen_low - left) + max(0., right - screen_high)
    return offset, loss


def stickman_camera(anim: dict | None, duration: float) -> dict | None:
    """A content-led shot size, only on automatically directed actor shots.
    Keep the entire movement envelope; never zoom into unknown geometry.
    """
    if not anim or anim.get("pattern") != "actor":
        return anim
    actors = [a for a in anim.get("actions", []) if str(a.get("type", "")).startswith("actor_")]
    if len(actors) != 1:
        return anim
    a = actors[0]
    typ = a["type"]
    # Two performers and vehicles need context; a documented reaction or
    # conversation can use a closer, slowly tightening composition.
    if typ in ("actor_meet", "actor_exchange", "actor_handshake", "actor_enter_vehicle", "actor_exit_vehicle", "actor_contact_reaction"):
        return anim
    if typ not in ("actor_talk", "actor_react", "actor_look", "actor_idle"):
        return anim
    if duration < 2.5:
        return anim
    keys = anim.get("camera") or []
    if not keys or any(k.get("ease") == "linear" for k in keys):
        return anim
    # Preserve timing, direction and the camera director's existing keys.
    # The common fit below still protects the entire actor silhouette.
    # Preserve custom motion and word-locked keys. Only change the automatic
    # three-key actor camera: context, accent on the gesture, then a still hold.
    if len(keys) != 3 or typ == "actor_idle":
        return anim
    onset = max(0., min(duration, float(a.get("at") or 0.)))
    if duration - onset < 1.25:
        return anim
    if typ == "actor_talk" and onset < .4:
        return anim  # continuous speech needs a gentle original move
    first, middle, last = keys
    before = max(.12, onset-.12)
    accent = min(duration-.35, onset + (.62 if typ=="actor_react" else .85))
    if accent <= before+.2:
        return anim
    amount = .05 if typ=="actor_react" else .02
    target = {**last, "t": round(accent,3),
              "zoom": round(min(1.42,float(last.get("zoom",1.08))+amount),4),
              "ease":"inOut"}
    return {**anim, "camera":[
        {**first,"t":0.0},
        {**first,"t":round(before,3),"ease":"linear"},
        target,
        {**target,"t":round(duration,3),"ease":"linear"}]}


def fit_actor_camera(anim: dict | None, duration: float, hook: bool = False) -> dict | None:
    """Reframe the full action envelope without changing actions or their cues.

    Fit each authored key to the same swept bounds to avoid camera hunting.
    Prefer the original zoom, widen only as necessary, and keep background
    coverage. If the safe margins are impossible, minimize clipping instead
    of rejecting the shot or changing the choreography.
    """
    if not anim:
        return anim
    bounds = actor_bounds(anim.get("actions") or [])
    if bounds is None:
        return anim
    l, top, r, bottom = bounds
    keys = anim.get("camera") or [{"t": 0., "zoom": 1.08},
                                   {"t": duration, "zoom": 1.16, "ease": "inOut"}]
    result = []
    punch = 1.055 if hook else 1.025
    for key in keys:
        requested = max(1.02, min(1.8, float(key.get("zoom", 1.1))))
        # A fixed envelope means no per-frame zoom or abrupt subject chasing.
        candidates = [requested - (requested - 1.02) * i / 40 for i in range(41)]
        best = None
        for z in candidates:
            scale = (1 + (z - 1) * 1.25 + .02) * punch
            mx, my = 540 * (1 - 1/z), 864 * (1 - 1/z)
            desired_x = (l + r)/2 - 540
            desired_y = (top + bottom)/2 - 1056 + 100/scale
            x, dx = _fit_axis(l, r, 540, 68, 1012, scale, mx, desired_x)
            y, dy = _fit_axis(top, bottom, 1056, 180, 1650, scale, my, desired_y)
            score = dx + dy
            if best is None or score < best[0] - 1e-6:
                best = (score, z, x, y)
            if score <= 1e-6:
                break
        _, z, x, y = best
        result.append({**key, "zoom": round(z, 4), "x": round(x, 3), "y": round(y, 3)})
    return {**anim, "camera": result}
