"""ORYNAX visual-story progression audit across the *whole* episode.

An attractive individual frame does not guarantee a compelling sequence.
Detect repeated compositions and stretches that add neither visual nor
sourced narrative information before voice, AI calls or rendering.

This module never invents historical facts, visual evidence, camera actions
or characters. It produces an actionable editorial edit map. Scores are
preproduction heuristics, NOT predictions of views, likes or retention.
"""
from __future__ import annotations

from collections import Counter
from copy import deepcopy


def _number(value, default=0.0):
    try:
        v = float(value)
        return v if -1e8 < v < 1e8 else default
    except (TypeError, ValueError):
        return default


def _identity(scene: dict) -> tuple:
    st = scene.get("staging") or {}
    spec = st.get("spec") or {}
    cam = scene.get("camera") or {}
    env = scene.get("environment") or {}
    items = spec.get("items") or []
    geometry = tuple(sorted(
        (str(it.get("type")), str(it.get("layer")),
         round(_number(it.get("x"), .5), 2),
         round(_number(it.get("y"), 0), 2),
         round(_number(it.get("scale"), 1), 2))
        for it in items if isinstance(it, dict)))
    cast = tuple(sorted(
        (str(f.get("cast_id")), tuple(f.get("start") or ()),
         tuple(f.get("walk_to") or ()))
        for f in st.get("figures") or [] if isinstance(f, dict)))
    board = scene.get("board") or {}
    # Changing only narration text is NOT a new visual. A different board
    # layout or evidence module is, if actual content is supplied.
    board_appearance = (
        board.get("narrative_v2", {}).get("module")
        if isinstance(board.get("narrative_v2"), dict) else
        (len(board.get("items") or []), len(board.get("lines") or []),
         len(board.get("events") or []), len(board.get("points") or [])))
    return (scene.get("shot_type", "reconstruction_3d"),
            st.get("recipe_id") or st.get("setting") or env.get("location"),
            spec.get("kind"), spec.get("time"), spec.get("weather"),
            spec.get("backdrop"), (spec.get("wall") or {}).get("style"),
            geometry, cast, str(cam.get("shot")),
            str(cam.get("movement") or st.get("camera")),
            str((st.get("brief") or {}).get("primary_subject") or ""),
            str(board_appearance))


def _stage(scene: dict) -> str:
    st = scene.get("staging") or {}
    spec = st.get("spec") or {}
    env = scene.get("environment") or {}
    return "|".join(str(x) for x in (
        st.get("recipe_id") or st.get("setting") or env.get("location") or "?",
        spec.get("time") or env.get("time") or "",
        spec.get("backdrop") or ""))


def _actions(scene: dict) -> set[str]:
    st = scene.get("staging") or {}
    req = scene.get("visual_requirements") or {}
    specified = req.get("actions") if isinstance(req, dict) else []
    actions = {str(x) for x in specified or [] if x}
    actor = st.get("actor_action")
    if isinstance(actor, dict) and actor.get("type"):
        actions.add(str(actor["type"]))
    special = st.get("visual_action")
    if isinstance(special, dict) and special.get("type"):
        actions.add(str(special["type"]))
    return actions


def _claims(scene: dict, narrator: dict) -> set[str]:
    ids = set((scene.get("evidence_basis") or {}).get("claim_ids") or [])
    for seg in narrator.get(scene.get("scene_id"), []):
        ids.update(seg.get("claim_ids") or [])
    return {str(x) for x in ids if x}


def _issue(code: str, scene_id: str, severity: str, detail: str, fix: str) -> dict:
    return {"code": code, "scene_id": scene_id, "severity": severity,
            "detail": detail, "next_edit": fix}


def _band(n: int) -> str:
    return "one" if n <= 1 else "two_three" if n <= 3 else "four_plus"


def audit(storyboard: dict) -> dict:
    """Return a non-mutating, case-aware 9:16 sequence edit plan.

    Only severe objectively identical runs block a strict production.
    Editorial choices stay review-only, never force arbitrary visual noise.
    """
    scenes = sorted(storyboard.get("scenes") or [],
                    key=lambda sc: _number(sc.get("order"), 0))
    strict = bool((storyboard.get("provenance") or {}).get(
        "asset_preflight_required"))
    by_scene: dict[str, list[dict]] = {}
    for seg in (storyboard.get("narration") or {}).get("segments") or []:
        by_scene.setdefault(seg.get("scene_id"), []).append(seg)

    issues: list[dict] = []
    beats: list[dict] = []
    seen_claims: set[str] = set()
    prev_identity = None
    prev_stage = None
    identical_run = 0
    factless_run = 0
    longest_identical = 0
    previous_actions = set()
    stages: list[str] = []
    camera_modes: list[str] = []
    active_count = 0
    exterior_count = 0

    for i, sc in enumerate(scenes):
        sid = str(sc.get("scene_id") or f"scene_{i+1}")
        identity = _identity(sc)
        stage = _stage(sc)
        st = sc.get("staging") or {}
        spec = st.get("spec") or {}
        cam = sc.get("camera") or {}
        camera_mode = str(cam.get("movement") or st.get("camera") or "unspecified")
        shot = str(sc.get("shot_type") or "reconstruction_3d")
        acts = _actions(sc)
        existing = _claims(sc, by_scene)
        fresh = existing - seen_claims
        seen_claims.update(existing)
        has_info = shot != "reconstruction_3d" and bool(
            sc.get("narrative_evidence") or
            any((sc.get("board") or {}).get(k) for k in (
                "items", "lines", "points", "events", "date")))
        change = identity != prev_identity
        setting_change = stage != prev_stage
        visible_motion = bool(acts) or camera_mode not in (
            "hold", "static", "none", "unspecified")
        if acts:
            active_count += 1
        if spec.get("kind") == "exterior":
            exterior_count += 1
        stages.append(stage)
        camera_modes.append(camera_mode)
        identical_run = 1 if change else identical_run + 1
        longest_identical = max(longest_identical, identical_run)
        if identical_run == 2:
            issues.append(_issue(
                "VSEQ_REPEAT", sid, "review",
                "Two consecutive scenes have the same set, geometry, cast and camera.",
                "Give the second claim a grounded new visual angle, subject or action."))
        elif identical_run == 3:
            issues.append(_issue(
                "VSEQ_TRIPLICATE", sid, "blocking" if strict else "review",
                "Three consecutive scenes have effectively identical imagery.",
                "Redesign one shot with a fact-supported different image; no generic cutaway."))
        # Reuse of a location is legitimate; *no change* in location, story
        # information, actions or visible format for a long stretch is not.
        factless = not fresh and not acts and not has_info and not setting_change
        factless_run = factless_run + 1 if factless else 0
        if factless_run == 3:
            issues.append(_issue(
                "VSEQ_STALL", sid, "review",
                "Three scenes add no new sourced fact, action, or visual location.",
                "Make the narrative advance or deliberately shorten the passage."))
        if i == 0 and shot == "reconstruction_3d":
            has_subject = bool(
                (spec.get("items") or []) or (st.get("figures") or []) or
                (st.get("brief") or {}).get("primary_subject"))
            if not has_subject and camera_mode in (
                    "hold", "static", "none", "unspecified"):
                issues.append(_issue(
                    "VSEQ_HOOK_IMAGE", sid, "review",
                    "Opening lacks a grounded visible subject or deliberate visual reveal.",
                    "Open on an existing case location, person or object with verified context."))
        beats.append({
            "scene_id": sid, "shot_type": shot, "stage": stage,
            "camera": camera_mode,
            "new_claims": sorted(fresh), "visible_actions": sorted(acts),
            "visual_change": change, "location_or_time_change": setting_change,
            "has_information_module": has_info,
            "goal": "new_fact" if fresh else
                    "physical_action" if acts else
                    "evidence_explanation" if has_info else
                    "atmosphere_or_transition",
        })
        prev_identity = identity
        prev_stage = stage
        previous_actions = acts

    n = len(scenes)
    # Long visually uniform passages are editorial review, not proof of a
    # problem: e.g. an extended quiet reconstruction can be artistically right.
    if n >= 5 and max(Counter(stages).values(), default=0) >= max(4, int(n * .72)):
        if active_count < max(2, n // 3):
            issues.append(_issue(
                "VSEQ_LOCATION_MONOTONY", str(scenes[-1].get("scene_id")),
                "review", "One place/time dominates without sufficient acting beats.",
                "Plan credible changes of perspective or a sourced second location."))
    if n >= 5 and len(set(camera_modes)) == 1 and camera_modes[0] != "unspecified":
        issues.append(_issue(
            "VSEQ_CAMERA_MONOTONY", str(scenes[-1].get("scene_id")),
            "review", "All scenes reuse the same camera intention.",
            "Alternate established wide/medium/detail coverage when framing allows it."))

    blockers = [x for x in issues if x["severity"] == "blocking"]
    exterior_share = exterior_count / n if n else 0
    act_share = active_count / n if n else 0
    features = {
        "exterior_mix": "mostly_exterior" if exterior_share >= .6 else
                        "mostly_interior" if exterior_share <= .2 else "mixed",
        "actor_action_mix": "action_led" if act_share >= .4 else "low_action",
        "location_mix": _band(len(set(stages))),
        "camera_mix": "varied" if len(set(camera_modes)) >= 3 else
                      "limited",
    }
    return {
        "version": 1, "validation_level": "storyboard_only",
        "strict": strict, "passed": not blockers, "blocking": blockers,
        "review": [x for x in issues if x["severity"] != "blocking"],
        "scene_count": n, "longest_identical_run": longest_identical,
        "new_claim_count": len(seen_claims), "beats": beats,
        "features": features,
        "score": max(0, 100 - 35 * len(blockers) -
                     10 * len(issues) + 10 * len(blockers)),
        "score_explanation": "Editorial structure heuristic only, not predicted engagement",
        "requires_actual_video_review": True,
        "publication_authorized": False,
    }
