"""Audio-driven shot choreography for ORYNAX source-locked true crime.

Turns each verified narration_visual_lock sentence/anchor into a real,
word-aligned cue, not a generic music-video timestamp.

- Evidence node: set its real Remotion animation/reveal frame (and matched SFX).
- Physical prop: safely move the EXISTING camera to the actual prop geometry.
- No speculative objects, actions, AI, editing of sourced claims, TTS or render.
- Require verified word alignment. Fail closed and edit *atomically*.
- Existing explicit actor action, tracked camera or manually authored motion
  always wins: report a conflict, never overwrite it.

This is within-shot editorial choreography, NOT an invented physical reenactment
or a claim to verify final pixels. The owner reviews the rendered MP4 separately.
"""
from __future__ import annotations

from collections import defaultdict
import math
import re

from .animation_director import _safe_camera_keys
from .camera_intent import subject_focus
from .narration_visual_lock import audit as audit_visual, sentences

FPS = 30
TRANSITION_S = 0.42
MIN_HOLD_S = 0.55
MIN_DIFFERENT_CUES_S = 0.53
MOVING_ACTORS = frozenset({
    "actor_walk", "actor_run", "actor_take", "actor_stash",
    "actor_door", "actor_window", "figure_walk", "figures_cross",
})
# The node id (not a guessed page position) is the only routing identifier.
SUPPORTED_MODULES = frozenset({
    "timeline_build", "map_route", "distance_fact", "document_reveal", "call_trace",
    "object_reveal", "layout_explain", "real_connection_board",
    "contradiction_compare", "media_escalation", "unsolved_questions",
})


def _problem(code: str, sid: str, detail: str) -> dict:
    return {"code": code, "scene_id": sid, "detail": detail}


def _tokens(value: object) -> list[str]:
    return re.findall(r"[a-z0-9]+", str(value or "").lower())


def _items(words) -> list[dict]:
    result = []
    for index, pair in enumerate(words):
        if not isinstance(pair, (list, tuple)) or len(pair) < 2:
            continue
        try:
            onset = float(pair[0])
        except (TypeError, ValueError):
            continue
        if not math.isfinite(onset) or onset < 0:
            continue
        for token in _tokens(pair[1]):
            result.append({"token": token, "t": onset, "word_index": index})
    return result


def _at(items: list[dict], phrase: str, *, after: int = 0):
    needed = _tokens(phrase)
    if not needed:
        return None
    for i in range(after, len(items)-len(needed)+1):
        if [x["token"] for x in items[i:i+len(needed)]] == needed:
            return i, i + len(needed)
    return None


def _camera_key(t: float, zoom: float, x: float, y: float, ease="linear") -> dict:
    return {"t": round(t, 3), "zoom": zoom, "x": round(x, 1),
            "y": round(y, 1), "ease": ease}


def _focus(scene: dict, prop: str) -> tuple[float, float] | None:
    st = scene.get("staging") or {}
    spec = st.get("spec") or {}
    if st.get("setting") != "generated":
        return None
    matches = [it for it in spec.get("items") or []
               if isinstance(it, dict) and it.get("type") == prop]
    if len(matches) != 1:
        return None
    focus = subject_focus({
        "staging": {"setting": "generated", "spec": spec,
                    "brief": {"primary_subject": prop}}})
    if not isinstance(focus, dict) or focus.get("type") != prop:
        return None
    x, y = focus.get("x"), focus.get("y")
    if not isinstance(x, (int, float)) or not isinstance(y, (int, float)):
        return None
    return float(x), float(y)


def apply(sb: dict, words_by_scene: dict, durations: dict, *,
          alignment_method: str | None, confirmed_by_scene: dict | None = None,
          lead: float = 0.12, fps: int = FPS,
          protected_scene_ids=(), native_scene_ids=()) -> dict:
    """Apply verified word-synced evidence entrances and safe physical camera.

    Do not infer temporal positions from words-per-minute or authored scene
    duration. Failed episode -> NO changes anywhere, including prior scenes.
    """
    from .fictional_simulation import enabled, timed_beats, audit
    fiction=enabled(sb)
    result = {"version": 1, "required": fiction or bool((sb.get("provenance") or {}).get(
                  "narration_visual_lock_required")),
              "policy": "spoken_word_controls_visible_event",
              "blocking": [], "review": [], "scenes": [], "changed": 0,
              "publication_authorized": False,
              "requires_actual_video_review": True}
    if not result["required"]:
        result["ready_for_render"] = True
        return result

    pre = {"blocking":[_problem("CHOREO_FICTION", "episode", e) for e in audit(sb)]} if fiction else audit_visual(sb, phase="delivered")
    if pre["blocking"]:
        result["blocking"].extend(pre["blocking"])
        result["ready_for_render"] = False
        return result
    if alignment_method != "whisper":
        result["blocking"].append(_problem(
            "CHOREO_UNVERIFIED_AUDIO", "episode",
            "Exact narration-to-video timing needs measured Whisper word positions."))
        result["ready_for_render"] = False
        return result
    confirmed_by_scene = confirmed_by_scene or {}
    protected = set(protected_scene_ids or ())
    native = set(native_scene_ids or ())
    by_scene = defaultdict(list)
    for seg in (sb.get("narration") or {}).get("segments") or []:
        if isinstance(seg, dict):
            by_scene[seg.get("scene_id")].append(seg)
    prepared = []
    for sc in sb.get("scenes") or []:
        sid = sc.get("scene_id")
        spans = [phrase for seg in by_scene.get(sid, [])
                 for phrase in sentences(seg.get("text"))]
        if not spans:
            continue
        # load_words combines multiple separately cut voice segments with a
        # guessed inter-segment gap. Do not pretend that is a measured onset.
        # A single narration segment may contain multiple sentences, so full
        # phrase-level choreography is still supported within one shot.
        if len(by_scene.get(sid, [])) != 1:
            result["blocking"].append(_problem(
                "CHOREO_MULTI_SEGMENT_TIMING", sid,
                "Several voice segments in one shot lack exact shared offsets; "
                "combine the narrated sentences in one segment or supply verified offsets."))
            continue
        cues = timed_beats(sc) if fiction else (sc.get("narration_visual_lock") or {}).get("beats") or []
        duration = durations.get(sid)
        try:
            duration = float(duration)
        except (TypeError, ValueError):
            duration = 0
        if not math.isfinite(duration) or not 2.2 <= duration <= 15:
            result["blocking"].append(_problem(
                "CHOREO_DURATION", sid, "Invalid measured audio-led shot duration."))
            continue
        items = _items(words_by_scene.get(sid) or [])
        confirmed = confirmed_by_scene.get(sid) or set()
        if not items or not confirmed:
            result["blocking"].append(_problem(
                "CHOREO_NO_WORDS", sid,
                "Missing direct measured audio word timestamps; no guessed cues."))
            continue
        cursor = 0
        events = []
        failed = False
        for phrase, beat in zip(spans, cues):
            match = _at(items, phrase, after=cursor)
            if match is None:
                result["blocking"].append(_problem(
                    "CHOREO_PHRASE_NOT_FOUND", sid,
                    "Full narrated sentence does not match the measured word transcript."))
                failed = True
                break
            start, end = match
            cursor = end
            for anchor in beat.get("anchors") or []:
                # Without an explicit sub-sentence trigger, show the
                # subject when the sentence STARTS. Requiring every word of
                # a long phrase to be a direct Whisper match would discard
                # perfectly measured first-word onsets unnecessarily.
                trigger = anchor.get("trigger")
                if trigger is None:
                    found = (start, start+1)
                    trigger = items[start]["token"]
                else:
                    found = _at(items[:end], trigger, after=start)
                if found is None or found[1] > end:
                    result["blocking"].append(_problem(
                        "CHOREO_TRIGGER_NOT_FOUND", sid,
                        f"Spoken trigger {trigger!r} is not measured in its own sentence."))
                    failed = True
                    break
                begin, stop = found
                # All trigger words must be independent direct audio matches.
                # Interpolated Whisper word timings are not reliable cut cues.
                if any(items[k]["word_index"] not in confirmed
                       for k in range(begin, stop)):
                    result["blocking"].append(_problem(
                        "CHOREO_TRIGGER_UNCONFIRMED", sid,
                        f"Word cue {trigger!r} was interpolated, not confirmed."))
                    failed = True
                    break
                at = lead + items[begin]["t"]
                if not 0 <= at <= duration-(TRANSITION_S+MIN_HOLD_S):
                    result["blocking"].append(_problem(
                        "CHOREO_NO_READING_HOLD", sid,
                        "Narrated cue leaves no time for its actual visual entrance and reading."))
                    failed = True
                    break
                events.append({
                    "at": round(at, 3),
                    "frame": max(0, math.floor(at*fps + .5)),
                    "claim_id": anchor["claim_id"],
                    "function": anchor["function"],
                    "kind": anchor["kind"],
                    "id": anchor["id"],
                    "trigger": trigger,
                    "spoken_phrase": phrase,
                })
            if failed:
                break
        if failed:
            continue
        events.sort(key=lambda x: (x["at"], x["kind"], x["id"]))
        for left, right in zip(events, events[1:]):
            if (right["at"]-left["at"] < MIN_DIFFERENT_CUES_S
                    and (left["kind"], left["id"]) != (right["kind"], right["id"])):
                result["blocking"].append(_problem(
                    "CHOREO_OVERLAP", sid,
                    "Two different visual subjects would enter too close together; "
                    "author separate spoken triggers or split the shot."))
                failed = True
                break
        if failed:
            continue

        v2 = (sc.get("board") or {}).get("narrative_v2") or {}
        physical = [e for e in events if e["kind"] == "prop"]
        gestures = [e for e in events if e["kind"] == "actor_action"]
        evidence = [e for e in events if e["kind"] == "evidence_node"]
        links = [e for e in events if e["kind"] == "evidence_relation"]
        proposed = {}
        if v2.get("module") in SUPPORTED_MODULES:
            # Never silently display extra source cards at an arbitrary 12%,
            # 38% or 65% timestamp. Every factual node must be voiced and
            # anchored. Otherwise the image can preempt the narrated claim.
            visible_nodes = {n.get("id") for n in v2.get("nodes") or []
                             if isinstance(n, dict)}
            voiced_nodes = {e["id"] for e in evidence}
            if visible_nodes - voiced_nodes:
                result["blocking"].append(_problem(
                    "CHOREO_UNSPOKEN_NODE", sid,
                    "Visible evidence has no spoken-word anchor: " +
                    ", ".join(sorted(visible_nodes - voiced_nodes)) +
                    ". Remove or give it an explicit narrated phrase."))
                continue
            voiced_claims = {cid for seg in by_scene.get(sid, [])
                             for cid in seg.get("claim_ids") or []}
            unsaid_links = [r.get("claim_id") for r in v2.get("relations") or []
                            if isinstance(r, dict) and r.get("claim_id") not in voiced_claims]
            if unsaid_links:
                result["blocking"].append(_problem(
                    "CHOREO_UNSPOKEN_RELATION", sid,
                    "A displayed factual connection is not in this scene's narration."))
                continue
            source_relations = {f"{r.get('from')}:{r.get('to')}"
                                for r in v2.get("relations") or []
                                if isinstance(r, dict)}
            timed_relations = {e["id"] for e in links}
            if source_relations - timed_relations:
                result["blocking"].append(_problem(
                    "CHOREO_UNTIMED_RELATION", sid,
                    "Every displayed connection needs a real narrated word cue: "
                    + ", ".join(sorted(source_relations-timed_relations))))
                continue
            if any(e["at"] <= max((n["at"] for n in evidence), default=-1)+.3
                   for e in links):
                result["blocking"].append(_problem(
                    "CHOREO_PREMATURE_RELATION", sid,
                    "The visible connection must follow the spoken source facts."))
                continue
        if evidence:
            if v2.get("module") not in SUPPORTED_MODULES:
                result["blocking"].append(_problem(
                    "CHOREO_MODULE", sid, "No renderer for these word-aligned evidence cues."))
                continue
            node_ids = {n.get("id") for n in v2.get("nodes") or []
                        if isinstance(n, dict)}
            if any(e["id"] not in node_ids for e in evidence):
                result["blocking"].append(_problem(
                    "CHOREO_MISSING_NODE", sid,
                    "A spoken evidence ID disappeared from the final Remotion source."))
                continue
            if v2.get("module") == "timeline_build":
                ordered = sorted(v2["nodes"],
                                 key=lambda n: (n.get("meta") or {}).get("order", 999))
                first_cue = {e["id"]: e["frame"] for e in evidence[::-1]}
                timeline_frames = [first_cue[n["id"]] for n in ordered]
                if timeline_frames != sorted(timeline_frames):
                    result["blocking"].append(_problem(
                        "CHOREO_TIMELINE_ORDER", sid,
                        "Timeline events are narrated in a different order "
                        "from their chronological card arrangement."))
                    continue
            proposed["narration_cues"] = [
                {"node_id": e["id"], "frame": e["frame"],
                 "function": e["function"], "claim_id": e["claim_id"]}
                for e in evidence]
        if links:
            proposed.setdefault("narration_cues", []).extend(
                {"relation_id": e["id"], "frame": e["frame"],
                 "function": e["function"], "claim_id": e["claim_id"]}
                for e in links)
        if gestures:
            # Actor motion is NOT a camera transition. Require the existing
            # renderer to contain precisely one matching action beginning
            # at the measured spoken verb. Do not shift a walk/take/run or
            # its real footstep/contact SFX after physics QA has passed.
            animation = sc.get("animation") or {}
            delivered = animation.get("actions") or []
            for e in gestures:
                matched = [a for a in delivered if isinstance(a, dict)
                           and a.get("type") == e["id"]]
                if sid in native and e["id"] in ("actor_walk","actor_run") and len(matched)>1:
                    # One spoken group verb can describe several distinct
                    # authored performers. Preserve each real trajectory and
                    # its small intentional start offset, not a single proxy.
                    figures=(sc.get("staging") or {}).get("figures") or []
                    expected={f.get("cast_id") for f in figures if f.get("walk_to") or f.get("path")}
                    ids={a.get("cast_id") for a in matched}
                    if expected and ids==expected and len(ids)==len(matched) and all(a.get("ensemble") for a in matched):
                        try:
                            first=min(float(a["at"]) for a in matched)
                            shift=float(e["at"])-first
                            if all(math.isfinite(float(a["at"])) and float(a["at"])+shift>=0 and float(a["at"])+shift+float(a.get("dur",.8))<=duration+.001 for a in matched):
                                proposed.setdefault("action_retimes",[]).extend((a,float(a["at"])+shift) for a in matched)
                                continue
                            # A staggered group can already be synchronized;
                            # the earliest actual onset anchors the group.
                            if abs(first-e["at"])<=.23:
                                continue
                        except (ValueError,TypeError,KeyError):
                            pass
                if len(matched) != 1:
                    result["blocking"].append(_problem(
                        "CHOREO_GESTURE_MISSING", sid,
                        f"Expected one real {e['id']} action, not an imagined gesture."))
                    break
                try:
                    actual = float(matched[0]["at"])
                except (TypeError, ValueError, KeyError):
                    actual = float("nan")
                if sid in native and sid not in protected and math.isfinite(actual):
                    # Reuse the director's actual action, not a guessed new
                    # gesture. The native compiler will generate the movement,
                    # paths and all contact sounds from this measured start.
                    action=matched[0]
                    length=float(action.get("dur",.8))
                    start=e["at"]
                    if length>0 and start+length<=duration+.001:
                        proposed.setdefault("action_retimes",[]).append((action,start))
                        continue
                if not math.isfinite(actual) or abs(actual-e["at"]) > .23:
                    result["blocking"].append(_problem(
                        "CHOREO_GESTURE_DESYNC", sid,
                        f"{e['id']} starts outside the directly recognized spoken word. "
                        "Fix the authored action timing before rendering; never "
                        "silently retime contact sounds or actor trajectories."))
                    break
            if result["blocking"]:
                continue
        if physical:
            animation = sc.get("animation")
            if not isinstance(animation, dict):
                result["blocking"].append(_problem(
                    "CHOREO_NO_ANIMATION", sid,
                    "The renderer has no physical camera animation to synchronize."))
                continue
            actions = animation.get("actions") or []
            if sid in native:
                # Native camera is built from 3D geometry after this pass.
                # Keep measured prop cues, do not overwrite legacy camera keys.
                prepared.append((sc, v2, proposed, events))
                continue
            if (sid in protected or animation.get("pattern") == "follow_actor"
                    or any(isinstance(a, dict) and a.get("type") in MOVING_ACTORS
                           for a in actions)):
                result["blocking"].append(_problem(
                    "CHOREO_PHYSICAL_CONFLICT", sid,
                    "Do not overwrite authored camera moves or actual actor movement."))
                continue
            already = sc.get("timed_attention") or []
            if already:
                # The older, separately verified word-timed camera is a
                # legitimate implementation ONLY if it covers these subjects.
                if not all(any(
                        old.get("subject") == e["id"]
                        and old.get("claim_id") == e["claim_id"]
                        and abs(old.get("narrated_onset_s", -99) - e["at"]) <= .35
                        for old in already) for e in physical):
                    result["blocking"].append(_problem(
                        "CHOREO_CAMERA_CONFLICT", sid,
                        "Existing authored word-timed camera covers different evidence."))
                    continue
            else:
                keys = [_camera_key(0, 1.07, 0, 0)]
                last = (0.0, 0.0, 1.07)
                bad = False
                for e in physical:
                    point = _focus(sc, e["id"])
                    if point is None:
                        result["blocking"].append(_problem(
                            "CHOREO_NO_FOCUS", sid,
                            f"{e['id']} has no unique safe physical camera position."))
                        bad = True
                        break
                    px, py = point
                    target_x, target_y = ((px-.5)*1080*.43, (py-.55)*1920*.28)
                    keys.append(_camera_key(e["at"], last[2], last[0], last[1]))
                    keys.append(_camera_key(e["at"]+TRANSITION_S, 1.28,
                                            target_x, target_y, "inOut"))
                    last = (target_x, target_y, 1.28)
                if bad:
                    continue
                keys.append(_camera_key(duration, last[2], last[0], last[1]))
                safe = _safe_camera_keys(keys, duration)
                if len(safe) != len(keys):
                    result["blocking"].append(_problem(
                        "CHOREO_CAMERA_KEYS", sid,
                        "Physical camera keyframes collide after portrait safety checks."))
                    continue
                proposed["camera"] = safe
        prepared.append((sc, v2, proposed, events))
    if result["blocking"]:
        result["discarded_prepared_scenes"] = len(prepared)
        result["ready_for_render"] = False
        return result
    for sc, v2, proposed, events in prepared:
        if "narration_cues" in proposed:
            v2["narration_cues"] = proposed["narration_cues"]
        for action,start in proposed.get("action_retimes",[]):
            action["at"]=start
        if "camera" in proposed:
            sc["animation"]["camera"] = proposed["camera"]
            sc["animation"]["pattern"] = "narration_focused"
        sc["narration_choreography"] = events
        result["scenes"].append({
            "scene_id": sc["scene_id"],
            "word_synced_events": len(events),
            "visuals": [(x["kind"], x["id"], x["frame"]) for x in events],
        })
    result["changed"] = len(prepared)
    result["ready_for_render"] = True
    return result
