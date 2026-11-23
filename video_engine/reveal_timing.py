"""ORYNAX: source-verified, word-timed camera attention within a scene.

The visual object already exists throughout the shot. This module *does not*
hide or materialize evidence; it guides the viewer's attention at a spoken cue.
Only explicit physical prop IDs can drive the existing portrait camera. The
word onset comes from TTS/Whisper, never a guessed timestamp.

No mutation of authored actors, actions, SFX, scene geometry or factual claims.
New production plans opt in with provenance.reveal_timing_required=True.
"""
from __future__ import annotations

import re
import json
from pathlib import Path

from .camera_intent import subject_focus
from .animation_director import _safe_camera_keys
from .semantic_story import verified

MAX_BEATS = 2
MIN_GAP = 1.45
FOCUS_TRAVEL_S = 0.56
MIN_READABLE_HOLD_S = 0.35
MOVING_ACTOR_TYPES = frozenset({
    "actor_walk", "actor_run", "actor_take", "actor_stash",
    "actor_door", "actor_window", "figure_walk", "figures_cross",
})


def _normal(text) -> str:
    return " ".join(re.findall(r"[a-z0-9]+", str(text or "").lower()))


def _error(code, sid, detail, *, blocking=True):
    return {"code": code, "scene_id": sid, "detail": detail,
            "blocking": blocking}


def _narrations(sb):
    by_scene = {}
    for seg in (sb.get("narration") or {}).get("segments") or []:
        if isinstance(seg, dict):
            by_scene.setdefault(seg.get("scene_id"), []).append(seg)
    return by_scene


def _focus(scene, prop):
    """Get physical geometry through existing camera_intent, not made-up xy."""
    st = scene.get("staging") or {}
    if st.get("setting") != "generated" or not isinstance(prop, str):
        return None
    spec = st.get("spec") or {}
    items = spec.get("items") or []
    if not any(isinstance(i, dict) and i.get("type") == prop for i in items):
        return None
    clone = {"staging": {"setting": "generated", "spec": spec,
                         "brief": {"primary_subject": prop}}}
    actual = subject_focus(clone)
    return actual if actual and actual.get("type") == prop else None


def _beats(scene):
    visual = scene.get("visual_story") or {}
    return visual.get("reveal_beats") or []


def _check(sb):
    required = bool((sb.get("provenance") or {}).get("reveal_timing_required"))
    fact_ids = verified(sb)
    by_scene = _narrations(sb)
    failures = []
    found = 0
    registered = []
    for scene in sb.get("scenes") or []:
        sid = scene.get("scene_id", "?")
        beats = _beats(scene)
        if not beats:
            continue
        if not isinstance(beats, list) or len(beats) > MAX_BEATS:
            failures.append(_error("REVEAL_LIMIT", sid,
                                   "Use at most two intentional cues per shot."))
            continue
        scene_claims = (set((scene.get("evidence_basis") or {}).get("claim_ids") or [])
                        | {cid for seg in by_scene.get(sid, [])
                           for cid in seg.get("claim_ids") or []})
        spoken = _normal(" ".join(str(seg.get("text") or "")
                                  for seg in by_scene.get(sid, [])))
        seen = set()
        for b in beats:
            if not isinstance(b, dict):
                failures.append(_error("REVEAL_INVALID", sid, "Cue must be an object."))
                continue
            trigger = _normal(b.get("trigger"))
            subject = b.get("subject")
            claim = b.get("claim_id")
            mode = b.get("mode")
            if not trigger or len(trigger.split()) > 5 or not re.search(
                    r"\b" + re.escape(trigger) + r"\b", spoken):
                failures.append(_error(
                    "REVEAL_NOT_SPOKEN", sid,
                    "The exact cue phrase is absent from this scene's narrated text."))
                continue
            # A repeated spoken phrase is not a unique editorial event.
            # Do not arbitrarily focus on the first/last mention; require
            # an explicit 1-based occurrence chosen during research.
            occurrences = list(re.finditer(
                r"\b" + re.escape(trigger) + r"\b", spoken))
            ordinal = b.get("occurrence")
            if ordinal is None and len(occurrences) > 1:
                failures.append(_error(
                    "REVEAL_AMBIGUOUS_CUE", sid,
                    f"'{trigger}' occurs {len(occurrences)} times; specify occurrence."))
                continue
            if ordinal is not None and (
                    type(ordinal) is not int or not 1 <= ordinal <= len(occurrences)):
                failures.append(_error(
                    "REVEAL_OCCURRENCE", sid,
                    "occurrence must be a valid 1-based spoken phrase index."))
                continue
            ordinal = ordinal or 1
            if not isinstance(claim, str) or claim not in fact_ids or claim not in scene_claims:
                failures.append(_error(
                    "REVEAL_UNVERIFIED", sid, "The attention cue lacks a verified local fact."))
                continue
            if (not isinstance(subject, dict)
                    or subject.get("kind") != "prop"
                    or not isinstance(subject.get("id"), str)
                    or mode != "camera_attention"
                    or scene.get("shot_type") != "reconstruction_3d"):
                failures.append(_error(
                    "REVEAL_UNSUPPORTED", sid,
                    "Only explicitly authored camera attention to real 2D props is supported."))
                continue
            prop = subject["id"]
            point = _focus(scene, prop)
            if not point:
                failures.append(_error(
                    "REVEAL_NOT_DRAWABLE", sid,
                    f"{prop}: no unique safe visible subject position in Composer."))
                continue
            # A real object must already exist; zoom is not a genuine
            # first appearance, a red evidence circle or new fictional prop.
            sig = (trigger, prop, ordinal)
            if sig in seen:
                failures.append(_error("REVEAL_DUPLICATE", sid,
                                       "Identical narrated reveal repeated in one shot."))
                continue
            seen.add(sig)
            found += 1
            registered.append({"scene_id": sid, "trigger": trigger,
                               "occurrence": ordinal,
                               "subject": prop, "claim_id": claim, "x": point["x"],
                               "y": point["y"]})
    if required and found == 0:
        failures.append(_error("REVEAL_EPISODE_EMPTY", "episode",
                               "New timed-direction episode requires at least one sourced visual cue."))
    if not required:
        # Legacy episodes may be inspected but are never blocked by an
        # unrequested direction upgrade.
        for f in failures:
            f["blocking"] = False
    return required, registered, failures


def preflight(sb):
    required, cues, findings = _check(sb)
    blockers = [x for x in findings if x["blocking"]]
    return {"version": 1, "required": required, "planned": cues,
            "blocking": blockers,
            "review": [x for x in findings if not x["blocking"]],
            "ready_for_timing": not blockers,
            "requires_actual_word_timings": bool(required and cues),
            "publication_authorized": False}


def _onset(words, phrase, confirmed=None, occurrence=1):
    """Use exactly the selected spoken occurrence, not the next convenient hit.

    An interpolated occurrence is NOT replaced with a later confirmed one,
    because that would move a visual reveal to the wrong part of the story.
    """
    tokens = phrase.split()
    normal = [(_normal(w), float(t)) for t, w in words
              if isinstance(w, str) and isinstance(t, (int, float))]
    normal = [(w, t) for w, t in normal if w]
    matches = [i for i in range(len(normal) - len(tokens) + 1)
               if [w for w, _ in normal[i:i+len(tokens)]] == tokens]
    if type(occurrence) is not int or not 1 <= occurrence <= len(matches):
        return None
    idx = matches[occurrence - 1]
    if confirmed is not None and not all(
            j in confirmed for j in range(idx, idx + len(tokens))):
        return None
    return normal[idx][1]


def _camera_key(t, zoom, x, y, ease=None):
    return {"t": round(t, 3), "zoom": zoom,
            "x": round(x, 1), "y": round(y, 1),
            **({"ease": ease} if ease else {})}


def load_confirmed_indices(path):
    """Read independent Whisper match provenance, not guessed word marks."""
    try:
        doc = json.loads(Path(path).read_text(encoding="utf-8"))
        # Multiple narrated segments can share a scene. load_words() appends
        # their tokens; carry the confirmed-index offsets forward as well.
        merged, offsets = {}, {}
        if not isinstance(doc, list):
            return {}
        for entry in doc:
            if not isinstance(entry, dict):
                continue
            sid = entry.get("scene_id")
            indices = entry.get("confirmed_indices")
            words = entry.get("words")
            if (not isinstance(sid, str) or not isinstance(indices, list)
                    or not all(type(i) is int and i >= 0 for i in indices)):
                continue
            if not isinstance(words, list):
                words = []
            if any(i >= len(words) for i in indices) and words:
                continue
            offset = offsets.get(sid, 0)
            merged.setdefault(sid, set()).update(i + offset for i in indices)
            offsets[sid] = offset + len(words)
        return merged
    except (OSError, ValueError, TypeError, KeyError):
        return {}


def apply(sb, words_by_scene, durations, *, lead=0.12, protected_scene_ids=(),
          alignment_method=None, confirmed_by_scene=None):
    """Apply real word-timed camera keyframes *after* AV3 direction.

    A pre-existing actor-follow camera or documented physical action wins.
    The output changes camera only for opt-in scenes, never actions/SFX/props.
    Caller should fail closed on report.blocking before video generation.
    """
    preliminary = preflight(sb)
    result = {"version": 1, "required": preliminary["required"],
              "blocking": list(preliminary["blocking"]),
              "review": list(preliminary["review"]),
              "scenes": [], "changed": 0, "publication_authorized": False}
    if not preliminary["required"] or result["blocking"]:
        result["ready_for_render"] = not result["blocking"]
        return result
    # word_timings() can silently fall back to proportional positions.
    # Proportional marks are NOT measured speech and may mistime the reveal.
    if alignment_method != "whisper":
        result["blocking"].append(_error(
            "REVEAL_APPROXIMATE_ALIGN", "episode",
            "Narration has no verified Whisper word alignment; proportional timing is forbidden."))
        result["ready_for_render"] = False
        return result

    protected = set(protected_scene_ids or ())
    confirmed_by_scene = confirmed_by_scene or {}
    staged = []
    wanted = {}
    for beat in preliminary["planned"]:
        wanted.setdefault(beat["scene_id"], []).append(beat)
    for sc in sb.get("scenes") or []:
        sid = sc.get("scene_id")
        cues = wanted.get(sid, [])
        if not cues:
            continue
        duration = durations.get(sid, sc.get("duration_s", 4))
        try:
            duration = float(duration)
        except (ValueError, TypeError):
            duration = -1
        if not 2.2 <= duration <= 30:
            result["blocking"].append(_error(
                "REVEAL_DURATION", sid, "Invalid duration for a composed attention shift."))
            continue
        words = words_by_scene.get(sid) or []
        if not words:
            result["blocking"].append(_error(
                "REVEAL_NO_TIMINGS", sid,
                "No real aligned narration word timestamps; never fabricate cue times."))
            continue
        anim = sc.get("animation")
        if not isinstance(anim, dict):
            result["blocking"].append(_error(
                "REVEAL_NO_ANIMATION", sid, "Animation director returned no camera plan."))
            continue
        actions = anim.get("actions") or []
        if anim.get("pattern") == "follow_actor" or any(
                isinstance(a, dict) and a.get("type") in MOVING_ACTOR_TYPES
                for a in actions):
            result["blocking"].append(_error(
                "REVEAL_MOTION_CONFLICT", sid,
                "Existing physical actor action/follow camera must not be overwritten."))
            continue
        if sid in protected:
            result["blocking"].append(_error(
                "REVEAL_AUTHORED_CONFLICT", sid,
                "Manual camera choreography must be preserved."))
            continue

        cue_times = []
        for cue in cues:
            rough = _onset(words, cue["trigger"],
                           occurrence=cue.get("occurrence", 1))
            if rough is None:
                result["blocking"].append(_error(
                    "REVEAL_NO_MATCH", sid,
                    f"Word alignment does not contain '{cue['trigger']}' contiguously."))
                break
            actual = _onset(words, cue["trigger"],
                            confirmed_by_scene.get(sid, set()),
                            occurrence=cue.get("occurrence", 1))
            if actual is None:
                result["blocking"].append(_error(
                    "REVEAL_UNCONFIRMED_WORD", sid,
                    f"Whisper interpolated '{cue['trigger']}' instead of directly recognizing it."))
                break
            t = lead + actual
            if not 0.65 <= t <= duration - (FOCUS_TRAVEL_S + MIN_READABLE_HOLD_S):
                result["blocking"].append(_error(
                    "REVEAL_OUT_OF_WINDOW", sid,
                    "Cue leaves insufficient time to focus AND show the subject before the cut."))
                break
            cue_times.append((t, cue))
        if len(cue_times) != len(cues):
            continue
        cue_times.sort(key=lambda item: item[0])
        if any(b[0] - a[0] < MIN_GAP for a, b in zip(cue_times, cue_times[1:])):
            result["blocking"].append(_error(
                "REVEAL_CUE_COLLISION", sid,
                "Narration places two visual attention shifts too close together."))
            continue

        keys = [_camera_key(0, 1.07, 0, 0)]
        last_x, last_y, last_zoom = 0.0, 0.0, 1.07
        compiled = []
        for cue_at, cue in cue_times:
            target_x = (cue["x"] - .5) * 1080 * .43
            target_y = (cue["y"] - .55) * 1920 * .28
            # The camera holds until the word is ACTUALLY said; earlier
            # anticipation could visually spoil the reveal.
            keys.append(_camera_key(cue_at, last_zoom, last_x, last_y,
                                    "linear"))
            keys.append(_camera_key(cue_at + FOCUS_TRAVEL_S, 1.28, target_x, target_y,
                                    "inOut"))
            compiled.append({
                "subject": cue["subject"], "claim_id": cue["claim_id"],
                "trigger": cue["trigger"], "narrated_onset_s": round(cue_at, 3),
                "focus_settled_s": round(cue_at + FOCUS_TRAVEL_S, 3),
                "readable_hold_s": round(duration - cue_at - FOCUS_TRAVEL_S, 3)})
            last_x, last_y, last_zoom = target_x, target_y, 1.28
        keys.append(_camera_key(duration, last_zoom, last_x, last_y, "linear"))
        # The existing safe portrait camera clamps the pan to frame bounds.
        safe = _safe_camera_keys(keys, duration)
        if len(safe) != len(keys):
            result["blocking"].append(_error(
                "REVEAL_CAMERA_KEYS", sid, "Overlapping camera keys would cause a jump."))
            continue
        # Stage the edit. Any failure elsewhere in the episode must leave
        # every camera and storyboard scene unmodified (fail closed).
        staged.append((sc, anim, safe, compiled, sid))
    if result["blocking"]:
        result["discarded_prepared_scenes"] = len(staged)
    else:
        for sc, anim, safe, compiled, sid in staged:
            anim["camera"] = safe
            anim["pattern"] = "timed_attention"
            sc["timed_attention"] = compiled
            result["scenes"].append({"scene_id": sid, "events": compiled,
                                     "camera_keys": len(safe)})
        result["changed"] = len(staged)
    result["ready_for_render"] = not result["blocking"]
    return result
