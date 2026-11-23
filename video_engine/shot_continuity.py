"""ORYNAX step 9: conservative cross-shot cinematic continuity audit.

Never infer that two generic rooms are the same location. Explicit
staging.continuity_id is the only authority for set/geometry comparisons;
for cast identities, only repeated non-anonymous cast_ids are comparable.

Only identical, verified generated actor identities (look and seed) may be
repaired across consecutive shots in the same expressly linked set.
Authored/locked scenes and case props are never modified. All other
potentially meaningful contradictions are reported for human review.
"""
from __future__ import annotations

from copy import deepcopy
import math
import re


WARDROBE_CHANGE = re.compile(
    r"\b(?:chang(?:e|ed|ing) (?:his |her |their )?(?:clothes|outfit|uniform)|"
    r"disguis(?:e|ed|ing)|"
    r"(?:put|puts|putting) on (?:a |his |her |their |the )?(?:coat|uniform|jacket|hat)|"
    r"(?:took|takes|taking) off (?:his |her |their |the )?(?:coat|uniform|jacket|hat))\b",
    re.IGNORECASE,
)
LIGHT_CHANGE = re.compile(
    r"\b(?:lights? (?:went out|came on|turned (?:off|on)|was (?:switched|turned))|"
    r"(?:switched|turned) (?:off|on) (?:the )?(?:lights?|lamps?)|"
    r"sunrise|sunset|dawn|dusk|daylight|nightfall|morning|evening)\b",
    re.IGNORECASE,
)
FIXED_PROPS = frozenset({
    "table", "desk", "counter", "chair", "armchair", "sofa", "bed",
    "bookshelf", "cabinet", "safe", "bench", "podium", "vault_door",
    "farmhouse", "rustic_table", "stool", "rustic_chest", "streetlamp",
    "door", "window", "shutter_window", "bars", "barn_beam",
    "barn_crossbeam", "wall_shelf",
})
ACTOR_TYPES = frozenset({
    "actor_idle", "actor_walk", "actor_run", "actor_talk", "actor_phone",
    "actor_point", "actor_read", "actor_take", "actor_stash", "actor_write",
    "actor_work", "actor_look", "actor_sit", "actor_door", "actor_window",
    "actor_examine",
})


def _scene_text(storyboard: dict, scene: dict) -> str:
    sid = scene.get("scene_id")
    return " ".join(str(x.get("text", "")) for x in
                    (storyboard.get("narration") or {}).get("segments", [])
                    if isinstance(x, dict) and x.get("scene_id") == sid)


def _stage(scene: dict) -> dict:
    return scene.get("staging") or {}


def _continuity_id(scene: dict) -> str | None:
    st = _stage(scene)
    value = st.get("continuity_id")
    return value.strip() if isinstance(value, str) and value.strip() else None


def _specific_location(scene: dict) -> str | None:
    """A grounded same-location hint for *warnings*, never automatic rewrites.

    Only a literal, descriptive location authored in the storyboard qualifies.
    'Generated', 'interior night', 'house', 'street', etc. are generic categories,
    not proof that two separate scenes depict the same physical room.
    """
    location = (scene.get("environment") or {}).get("location")
    if not isinstance(location, str):
        return None
    words = re.findall(r"[a-z0-9]+", location.lower())
    if len(words) < 2 or len(location.strip()) < 12:
        return None
    generic = {"generic", "unknown", "interior", "exterior", "unspecified",
               "location", "night", "day", "street", "house", "room", "office"}
    if set(words) <= generic:
        return None
    return " ".join(words)


def _actual_cast(action: dict, cast: set[str]) -> str | None:
    cid = action.get("cast_id")
    # Generated generic-role figures (_investigator etc.) are not guaranteed
    # to be one historical individual between different shots.
    return cid if isinstance(cid, str) and cid and not cid.startswith("_") and cid in cast else None


def _cast_actions(scene: dict, cast: set[str]) -> list[dict]:
    return [a for a in ((scene.get("animation") or {}).get("actions") or [])
            if isinstance(a, dict) and a.get("type") in ACTOR_TYPES and _actual_cast(a, cast)]


def _setting_signature(scene: dict) -> dict:
    spec = _stage(scene).get("spec") or {}
    items = spec.get("items") or []
    fixed = sorted((i.get("type"), str(i.get("layer", "")),
                    round(float(i.get("x", .5)), 2))
                   for i in items if isinstance(i, dict) and i.get("type") in FIXED_PROPS
                   and _number(i.get("x", .5)))
    return {
        "setting": _stage(scene).get("setting"),
        "kind": spec.get("kind"),
        "wall": (spec.get("wall") or {}).get("style"),
        "floor": (spec.get("floor") or {}).get("style"),
        "backdrop": spec.get("backdrop"),
        "time": spec.get("time"),
        "weather": spec.get("weather"),
        "light": (spec.get("light") or {}).get("type"),
        "light_x": (spec.get("light") or {}).get("x"),
        "fixed": fixed,
    }


def _number(x) -> bool:
    try:
        return math.isfinite(float(x))
    except (ValueError, TypeError):
        return False


def _warn(issues: list[dict], scene_id: str, code: str, severity: str, detail: str,
          previous: str | None = None) -> None:
    result = {"scene_id": scene_id, "code": code, "severity": severity, "detail": detail}
    if previous:
        result["previous_scene_id"] = previous
    issues.append(result)


def audit_episode(sb: dict, *, authored_animation_ids: set[str] | None = None) -> dict:
    """Audit a complete episode after AV3 motion planning.

    Mutation is limited to repairing internally inconsistent, auto-generated
    appearance and animation seeds for a *known* cast member appearing in two
    consecutive shots explicitly declaring the same continuity_id.
    """
    authored_animation_ids = authored_animation_ids or set()
    issues: list[dict] = []
    repairs: list[dict] = []
    scenes = sb.get("scenes") or []
    cast = {c.get("cast_id") for c in sb.get("cast", []) if isinstance(c, dict)
            and isinstance(c.get("cast_id"), str)}
    earlier: dict[str, dict] = {}

    for idx, scene in enumerate(scenes):
        sid = scene.get("scene_id", "?")
        continuity_id = _continuity_id(scene)
        narration = _scene_text(sb, scene)
        current_actors = _cast_actions(scene, cast)
        locked = (_stage(scene).get("spec_locked") or sid in authored_animation_ids
                  or (scene.get("animation") or {}).get("locked"))
        previous_scene = scenes[idx - 1] if idx else None

        if previous_scene is not None and continuity_id and continuity_id == _continuity_id(previous_scene):
            past = _setting_signature(previous_scene)
            now = _setting_signature(scene)
            prev_sid = previous_scene.get("scene_id", "?")
            if past["setting"] != now["setting"] or past["kind"] != now["kind"]:
                _warn(issues, sid, "set_identity_conflict", "high",
                      "Explicitly continuous shots use different set definitions; verify before rendering.",
                      prev_sid)
            if past["fixed"] != now["fixed"] and past["fixed"] and now["fixed"]:
                _warn(issues, sid, "fixed_geometry_changed", "medium",
                      "Fixed furniture or architecture moved/changed between shots of the same set.",
                      prev_sid)
            if any(past[k] != now[k] for k in ("wall", "floor", "backdrop")):
                _warn(issues, sid, "material_discontinuity", "medium",
                      "Wall, floor or backdrop treatment differs within one locked location.",
                      prev_sid)
            if ((past["light"] != now["light"] or past["light_x"] != now["light_x"])
                    and not LIGHT_CHANGE.search(narration)):
                _warn(issues, sid, "light_source_jump", "medium",
                      "A source or its direction changes without an established light change.",
                      prev_sid)
            if past["time"] != now["time"] and not LIGHT_CHANGE.search(narration):
                _warn(issues, sid, "time_jump", "low",
                      "Time-of-day changes across adjacent linked shots without a narrated time cue.",
                      prev_sid)
            if past["weather"] != now["weather"]:
                _warn(issues, sid, "weather_jump", "low",
                      "Weather differs between consecutive shots of the same explicit set.",
                      prev_sid)

        # When there is no explicit continuity_id, exact repeated descriptive
        # locations warrant an informational check only. They may still be
        # different rooms or camera angles, so do not force shared geometry.
        if (previous_scene is not None and not continuity_id
                and not _continuity_id(previous_scene)
                and _specific_location(scene)
                and _specific_location(scene) == _specific_location(previous_scene)):
            past, now = _setting_signature(previous_scene), _setting_signature(scene)
            if (past["kind"] == now["kind"]
                    and (past["wall"], past["floor"], past["backdrop"])
                    != (now["wall"], now["floor"], now["backdrop"])
                    and any(x is not None for x in (past["wall"], past["floor"], past["backdrop"]))
                    and any(x is not None for x in (now["wall"], now["floor"], now["backdrop"]))):
                _warn(issues, sid, "possible_set_reset", "low",
                      "Repeated specific location has changed surface treatments; verify whether this is a new room.",
                      previous_scene.get("scene_id", "?"))

        handled_cast: set[str] = set()
        for actor in current_actors:
            cid = actor["cast_id"]
            if cid in handled_cast:
                continue
            handled_cast.add(cid)
            prev = earlier.get(cid)
            if prev and prev["index"] == idx - 1 and prev["continuity_id"] \
                    and prev["continuity_id"] == continuity_id:
                older = prev["actor"]
                old_look = older.get("look")
                new_look = actor.get("look")
                if (isinstance(old_look, dict) and isinstance(new_look, dict)
                        and old_look != new_look and not WARDROBE_CHANGE.search(narration)):
                    if not locked and not prev["locked"]:
                        actor["look"] = deepcopy(old_look)
                        repairs.append({"scene_id": sid, "cast_id": cid,
                                        "code": "restored_actor_look"})
                    else:
                        _warn(issues, sid, "actor_appearance_jump", "high",
                              "Known character changes appearance in authored/locked material.",
                              prev["scene_id"])
                old_seed, seed = older.get("seed"), actor.get("seed")
                if (isinstance(old_seed, int) and isinstance(seed, int)
                        and old_seed != seed):
                    if not locked and not prev["locked"]:
                        actor["seed"] = old_seed
                        repairs.append({"scene_id": sid, "cast_id": cid,
                                        "code": "restored_actor_seed"})
                    else:
                        _warn(issues, sid, "actor_identity_seed_jump", "medium",
                              "Character's animation identity changes across linked shots.",
                              prev["scene_id"])
                # Scroll walks have physical end positions too. Excluding
                # them previously hid jumps across adjacent linked shots.
                if (actor.get("type") in ("actor_walk", "actor_run")
                        and older.get("type") in ("actor_walk", "actor_run")
                        and not older.get("exit") and not actor.get("exit")):
                    earlier_end = older.get("x2")
                    next_start = actor.get("x")
                    if _number(earlier_end) and _number(next_start) and \
                            abs(float(earlier_end) - float(next_start)) > .30:
                        _warn(issues, sid, "possible_actor_teleport", "medium",
                              "Linked shots move the same person to a distant floor position: check camera axis and blocking.",
                              prev["scene_id"])
                    previous_dir = (float(older.get("x2")) - float(older.get("x"))
                                    if _number(older.get("x2")) and _number(older.get("x")) else 0)
                    current_dir = (float(actor.get("x2")) - float(actor.get("x"))
                                   if _number(actor.get("x2")) and _number(actor.get("x")) else 0)
                    if previous_dir * current_dir < -.005 and not re.search(
                            r"\\b(?:turned around|went back|reversed|returned|doubled back)\\b",
                            narration, re.I):
                        _warn(issues, sid, "possible_screen_direction_flip", "low",
                              "Walking direction reverses between linked shots without a narrated turn; inspect the camera axis.",
                              prev["scene_id"])
            elif (prev and idx - prev["index"] <= 2
                  and not (prev["continuity_id"] and continuity_id
                           and prev["continuity_id"] != continuity_id)
                  and not WARDROBE_CHANGE.search(narration)):
                older = prev["actor"]
                if (isinstance(older.get("look"), dict)
                        and isinstance(actor.get("look"), dict)
                        and older["look"] != actor["look"]):
                    _warn(issues, sid, "possible_wardrobe_jump", "low",
                          "A returning known character changes appearance without an explicit wardrobe cue.",
                          prev["scene_id"])
            # The first on-screen action is the next shot's continuity anchor.
            earlier[cid] = {
                "index": idx, "scene_id": sid, "actor": actor,
                "continuity_id": continuity_id, "locked": bool(locked)
            }

    return {"scenes_checked": len(scenes), "issues": issues,
            "repairs": repairs, "high_risk": sum(x["severity"] == "high" for x in issues)}



def blocking_findings(report: dict | None) -> list[dict]:
    """Publication gate: never approve unresolved high-risk continuity.

    Unlike routine QA warnings, a confirmed conflict in author-locked identity
    or explicitly continuous set definition must be reviewed before upload.
    """
    issues = (report or {}).get("issues") or []
    return [
        {"code": "C09", "scene_id": w["scene_id"], "severity": "blocking",
         "detail": f"continuidad cinematográfica ({w['code']}): {w['detail']}"}
        for w in issues if w.get("severity") == "high"
    ]
