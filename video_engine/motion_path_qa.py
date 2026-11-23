"""Pre-render spatial QA for ORYNAX actor trajectories.

Checks actual ActorActions movement rather than the script's stated intent.
A solid obstacle is a BLOCK only when an authored walk crosses its complete
estimated footprint at the same physical depth. Near contacts and ambiguous
2D overlaps request human review. No characters/props are moved automatically.
"""
from __future__ import annotations

import math

from .physical_layout import SOLIDS_HALF, LAYERS, W
from .stage_guard import COMPOSER_HALF, COMPOSER_LAYER, constrain

H = 1920
GROUND = 1390
STRIDE = 4 * 278 * math.sin(math.radians(22))
RUN_STRIDE = 4 * 278 * math.sin(math.radians(38)) * .92

# Distinctive architectural silhouettes not treated as movable furniture;
# sizes are deliberately conservative horizontal collision footprints.
PATH_SOLIDS = {**SOLIDS_HALF, **COMPOSER_HALF}
MAX_DEPTH_GAP_PX = 95


def _num(v, default=None):
    try:
        x = float(v)
        return x if math.isfinite(x) else default
    except (ValueError, TypeError):
        return default


def root_x(action: dict, t: float) -> float | None:
    """Mirror ActorActions.actorWalkX and ActorMore.actorRun in 0..1 units."""
    typ = action.get("type")
    x = _num(action.get("x"))
    dest = _num(action.get("x2"))
    at = _num(action.get("at"), 0)
    if x is None or dest is None or at is None:
        return None
    if typ not in ("actor_walk", "actor_run"):
        return None
    speed_t = max(0.0, t - at)
    direction = 1 if dest >= x else -1
    scale = _num(action.get("scale"), .95)
    if scale is None or scale <= 0:
        return None
    if typ == "actor_walk":
        period = _num(action.get("period"), 1.05)
        amp = _num(action.get("amp"), 1.0)
        if period is None or period <= 0 or amp is None or amp <= 0:
            return None
        if action.get("scroll") is True:
            duration = _num(action.get("dur"), 4)
            if duration is None or duration <= 0:
                return None
            fraction = min(1, max(0, speed_t / duration))
            return x + (dest - x) * fraction
        speed = STRIDE * scale * amp / (period * W)
    else:
        period = _num(action.get("period"), .62)
        if period is None or period <= 0:
            return None
        speed = RUN_STRIDE * scale / (period * W)
    current = x + direction * speed * speed_t
    return min(current, dest) if direction > 0 else max(current, dest)


def _solids(scene: dict) -> list[dict]:
    st = scene.get("staging") or {}
    if st.get("setting") != "generated":
        return []
    items = (st.get("spec") or {}).get("items") or []
    found = []
    for item in items:
        if not isinstance(item, dict):
            continue
        typ, layer = item.get("type"), item.get("layer")
        if typ not in PATH_SOLIDS or layer not in ("back", "mid"):
            continue
        x = _num(item.get("x"))
        scale = _num(item.get("scale"), 1)
        if x is None or scale is None or scale <= 0:
            continue
        center = x * W
        floor, layer_scale = COMPOSER_LAYER[layer]
        half = PATH_SOLIDS[typ] * layer_scale * min(1.8, max(.5, scale))
        found.append({"type": typ, "floor": floor, "left": center - half,
                      "right": center + half, "layer": layer})
    return found


def audit(sb: dict, durations: dict[str, float]) -> dict:
    issues = []
    scenes = []
    strict = bool((sb.get("provenance") or {}).get("asset_preflight_required"))
    for scene in sb.get("scenes") or []:
        sid = scene.get("scene_id", "?")
        anim = scene.get("animation") or {}
        actions = (anim.get("actions") or [])
        solids = _solids(scene)
        dur = _num(durations.get(sid), _num(scene.get("duration_s"), 4))
        results = []
        for action in actions:
            if not isinstance(action, dict) or action.get("type") not in ("actor_walk", "actor_run"):
                continue
            typ = action["type"]
            at = _num(action.get("at"), 0)
            duration = _num(action.get("dur"), 4)
            if at is None or duration is None or duration <= 0:
                issues.append({"code": "PATH_INVALID_TIMING", "scene_id": sid,
                               "severity": "blocking" if strict else "review",
                               "detail": f"Invalid timing for {typ}"})
                continue
            stop = min(dur or 4, at + duration)
            start = root_x(action, at)
            end = root_x(action, stop)
            if start is None or end is None or not (-.25 <= start <= 1.25 and -.25 <= end <= 1.25):
                issues.append({"code": "PATH_INVALID_GEOMETRY", "scene_id": sid,
                               "severity": "blocking" if strict else "review",
                               "detail": f"Invalid character coordinates in {typ}"})
                continue
            y = _num(action.get("y"), .724)
            if y is None:
                y = .724
            feet = y * H
            crossed = []
            for solid in solids:
                # Only treat actors and props at nearly the same foot plane
                # as a potential physical collision. Background silhouettes
                # can visually overlap foreground without intersecting.
                # Match the actual Composer stage guardian. Actors drawn
                # clearly in front of furniture may overlap by perspective;
                # actors behind the furniture cannot walk through its base.
                if feet >= solid["floor"] + .012 * H:
                    continue
                lo, hi = min(start, end)*W, max(start, end)*W
                if lo < solid["left"] - 16 and hi > solid["right"] + 16:
                    crossed.append(solid["type"])
                    issues.append({
                        "code": "PATH_SOLID_CROSSING", "scene_id": sid,
                        "severity": "blocking" if strict else "review",
                        "detail": f"{typ} crosses {solid['type']} at obstructed floor depth",
                        "fix": "Route around the obstacle or use a distinct depth plane."})
                elif (solid["left"] + 32 < start*W < solid["right"] - 32
                      and solid["left"] + 32 < end*W < solid["right"] - 32
                      and abs(start-end) >= .04):
                    crossed.append(solid["type"])
                    issues.append({
                        "code": "PATH_INSIDE_SOLID", "scene_id": sid,
                        "severity": "blocking" if strict else "review",
                        "detail": f"{typ} walks inside the projected footprint of {solid['type']}",
                        "fix": "Move the character into a foreground lane, or design a physically distinct approach."})
            # Follow-cam eligibility mirrors _follow_actor_camera. A missed
            # track cannot be inferred from camera movement alone; explicitly
            # authored edits may intentionally choose a static angle.
            follow_eligible = (typ == "actor_walk" and action.get("scroll") is True
                               and not action.get("exit") and abs(end-start) >= .06
                               and dur is not None and dur >= 1.5)
            if follow_eligible and anim.get("pattern") != "follow_actor":
                issues.append({
                    "code": "PATH_CAMERA_NOT_TRACKING", "scene_id": sid,
                    "severity": "review", "detail": "Authored walking actor is not followed by camera",
                    "fix": "Inspect intentional framing; enable physical follow only when it serves the story."})
            results.append({"type": typ, "cast_id": action.get("cast_id"),
                            "start_x": round(start, 3), "end_x": round(end, 3),
                            "same_depth_crossings": crossed})
        # The final renderer calls stage_guard.constrain immediately before
        # drawing. If it silently changes x/x2, the precomputed audio onset
        # and actor-follow camera become wrong. Catch that BEFORE rendering.
        if strict and actions:
            stage = scene.get("staging") or {}
            altered, notes = constrain(anim, str(stage.get("setting") or ""),
                                       stage.get("spec"), sid=sid)
            old = [a for a in actions if isinstance(a, dict) and a.get("type") in (
                "actor_walk", "actor_run", "figure_walk")]
            new = [a for a in (altered or {}).get("actions") or []
                   if isinstance(a, dict) and a.get("type") in (
                       "actor_walk", "actor_run", "figure_walk")]
            if len(old) != len(new):
                issues.append({"code": "PATH_STAGE_GUARD_REWRITE", "scene_id": sid,
                               "severity": "blocking",
                               "detail": "The renderer silently removed a planned moving actor.",
                               "fix": "Resolve stage overlap before directing voice, camera or sound."})
            for before, after in zip(old, new):
                for field in ("x", "x2"):
                    origin = _num(before.get(field))
                    result = _num(after.get(field))
                    if origin is not None and result is not None and abs(origin-result) > .035:
                        issues.append({
                            "code": "PATH_STAGE_GUARD_REWRITE", "scene_id": sid,
                            "severity": "blocking",
                            "detail": f"Renderer would silently move {field} from {origin:.3f} to {result:.3f}.",
                            "fix": "Author an unobstructed route/depth; recalculate synced audio and camera."})
        scenes.append({"scene_id": sid, "movements": results})
    blocking = [x for x in issues if x["severity"] == "blocking"]
    return {"version": 1, "checked": strict, "scenes": scenes,
            "blocking": blocking, "review": [x for x in issues if x["severity"] != "blocking"],
            "safe_for_render": not blocking, "automatic_repairs": 0,
            "requires_actual_frame_review": True}
