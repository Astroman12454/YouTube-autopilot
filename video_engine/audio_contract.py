"""ORYNAX audio acceptance: audible sound must match real visual intent.

Runs after AV3/actor direction and before the first Remotion render.
No phantom foley: paper, tools, doors and footsteps are never generated
merely because a storyboard mentions them. Environmental/water atmospheres
are permissible when the actual illustrated setting contains their source.
"""
from __future__ import annotations

import math

from .synced_audio import events_for_action

# The visible location can motivate these independent atmospheric/editorial
# cues. Contact sounds must instead originate from a rendered action.
SCENIC_CUES = {"water_lap", "tension_swell", "low_hum"}
SYNC_ACTIONS = {
    "actor_walk", "actor_run", "actor_write", "actor_work",
    "actor_take", "actor_stash", "actor_door",
}
MAX_ONSET_DELTA_S = 0.035  # approx. one 30fps output frame


def _error(code: str, sid: str, reason: str) -> dict:
    return {"code": code, "scene_id": sid, "detail": reason}


def _sound_source_valid(sound: str, scene: dict) -> bool:
    spec = ((scene.get("staging") or {}).get("spec") or {})
    place = str((scene.get("environment") or {}).get("location") or "").lower()
    if sound == "water_lap":
        # An authored/generated set has authoritative visible geometry:
        # do not accept a lake mentioned in narration behind a blank wall.
        if "backdrop" in spec:
            return spec["backdrop"] == "water"
        return any(x in place for x in ("lake", "river", "shore", "water", "sea"))
    return True


def _has_audio(events: list[dict], sound: str, when: float | None = None) -> bool:
    for event in events:
        if not isinstance(event, dict) or event.get("sound") != sound:
            continue
        if when is None:
            return True
        try:
            at = float(event.get("at", -100))
        except (TypeError, ValueError):
            continue
        if math.isfinite(at) and abs(at - when) <= MAX_ONSET_DELTA_S:
            return True
    return False


def enforce(sb: dict, durations: dict[str, float]) -> dict:
    """Add safe contextual cues, validate contact/action sync against frames.

    Mutates only sb[*].animation.sfx and .bed for approved contextual sounds.
    It cannot make a silent missing actor action appear: motion has an
    independent fail-closed gate.
    """
    from .sound_design import EVENTS
    from .animation_director import ACTION_SOUND
    strict = bool((sb.get("provenance") or {}).get("asset_preflight_required"))
    report = {"checked": strict, "scenes": [], "added": [], "blocking": [],
              "ready_for_render": True}
    if not strict:
        return report

    for sc in sb.get("scenes") or []:
        sid = sc.get("scene_id", "?")
        req = sc.get("visual_requirements") or {}
        if not isinstance(req, dict):
            continue
        dur = float(durations.get(sid) or sc.get("duration_s") or 4.0)
        anim = sc.get("animation")
        if not isinstance(anim, dict):
            report["blocking"].append(_error(
                "AUDIO_NO_ANIMATION", sid, "Animation director produced no audio-capable scene."))
            continue
        fx = anim.setdefault("sfx", [])
        if not isinstance(fx, list):
            report["blocking"].append(_error("AUDIO_BAD_PLAN", sid, "sfx is not a list."))
            continue
        planned = req.get("sound_cues") or []

        # Source-compiled Board2D evidence has an independent real mixer:
        # evidence_motion.cues -> sfx.effects_for_scene (paper, pin, stamp).
        # These are UI/card reveal ticks tied to VISIBLE Remotion frames,
        # not actor contact events in animation.sfx or sound_design.EVENTS.
        # Treating them as actor foley previously rejected valid documentary
        # scenes only AFTER the narrated WAV had already been paid for.
        board = sc.get("board") or {}
        v2 = board.get("narrative_v2")
        if (board.get("evidence_family") and isinstance(v2, dict)
                and v2.get("version") == 2):
            from .evidence_motion import cues as evidence_cues
            from . import sfx as evidence_sfx
            legacy = {"paper": evidence_sfx.paper,
                      "pin": evidence_sfx.pin,
                      "stamp": evidence_sfx.stamp,
                      "typewriter_key": evidence_sfx.type_key}
            timed = evidence_cues(sc, dur)
            for sound in planned:
                if sound not in legacy:
                    report["blocking"].append(_error(
                        "AUDIO_UNRENDERABLE", sid,
                        f"Requested board sound is not in the real documentary mixer: {sound}"))
                elif not any(e.get("sound") == sound for e in timed):
                    report["blocking"].append(_error(
                        "AUDIO_EVIDENCE_CUE_UNDELIVERED", sid,
                        f"No visible source-compiled board reveal triggers {sound}."))
            for cue in timed:
                if (cue.get("sound") not in legacy or
                        not isinstance(cue.get("at"), (int, float)) or
                        not math.isfinite(cue["at"]) or
                        not 0 <= cue["at"] < dur):
                    report["blocking"].append(_error(
                        "AUDIO_EVIDENCE_CUE_INVALID", sid,
                        "Unrenderable or out-of-shot documentary cue."))
            report["scenes"].append({
                "scene_id": sid, "expected": planned,
                "audible": sorted({e["sound"] for e in timed if e.get("sound") in legacy}),
                "bed": anim.get("bed"), "events": len(timed),
                "renderer": "source_compiled_Board2D",
            })
            continue

        for sound in planned:
            if sound not in EVENTS:
                report["blocking"].append(_error(
                    "AUDIO_UNRENDERABLE", sid, f"Sound model is absent: {sound}"))
                continue
            if sound not in SCENIC_CUES:
                # Real contact = a matching rendered gesture AND an actual
                # mixer event. A loose sfx entry in JSON alone is not proof.
                live = [a for a in (anim.get("actions") or [])
                        if isinstance(a, dict)]
                action_proof = False
                for action in live:
                    reference = events_for_action(action, dur)
                    if any(x["sound"] == sound and _has_audio(fx, sound, x["at"])
                           for x in reference):
                        action_proof = True
                        break
                    named = ACTION_SOUND.get(action.get("type"))
                    if named and named[0] == sound and _has_audio(fx, sound):
                        action_proof = True
                        break
                if not action_proof:
                    report["blocking"].append(_error(
                        "AUDIO_PHANTOM_CONTACT", sid,
                        f"{sound}: sound is not linked to an audible visible contact action."))
                continue
            if not _sound_source_valid(sound, sc):
                report["blocking"].append(_error(
                    "AUDIO_WRONG_ENVIRONMENT", sid,
                    f"{sound}: no justified visual source in the actual set."))
                continue
            if sound == "water_lap":
                # The water-bed is continuous; a subtle first wave is tied
                # to the visible shoreline. No repeated synthetic footsteps.
                if not anim.get("bed"):
                    anim["bed"] = "water_bed"
                at, gain = min(.25, max(0.0, dur - .2)), -19
            elif sound == "tension_swell":
                at, gain = max(.0, dur - 1.8), -17
            else:
                at, gain = .1, -23
            if not _has_audio(fx, sound):
                fx.append({"sound": sound, "at": round(at, 3),
                           "gain_db": gain, "pan": .5})
                report["added"].append({"scene_id": sid, "sound": sound,
                                        "at": round(at, 3)})

        # Validate actual event onsets against the intended kinematics.
        # A sound exists in the library != a sound occurs at the gesture.
        for action in anim.get("actions") or []:
            if not isinstance(action, dict) or action.get("type") not in SYNC_ACTIONS:
                continue
            wanted = events_for_action(action, dur)
            for cue in wanted:
                if not _has_audio(fx, cue["sound"], cue["at"]):
                    report["blocking"].append(_error(
                        "AUDIO_DESYNC", sid,
                        f"{action['type']} missing {cue['sound']} at {cue['at']:.3f}s."))
                    # One incident per action prevents unwieldy manifests.
                    break
        for cue in fx:
            try:
                at = float(cue.get("at"))
            except (AttributeError, TypeError, ValueError):
                at = -1
            if not math.isfinite(at) or at < 0 or at >= dur:
                report["blocking"].append(_error(
                    "AUDIO_OUT_OF_SHOT", sid, f"Invalid sound time: {at} outside 0–{dur}s."))
            if isinstance(cue, dict) and cue.get("sound") not in EVENTS:
                report["blocking"].append(_error(
                    "AUDIO_UNRENDERABLE", sid, f"Unknown sound: {cue.get('sound')}"))
        if all(isinstance(e, dict) and isinstance(e.get("at"), (int, float))
               and math.isfinite(e["at"]) for e in fx):
            fx.sort(key=lambda e: e["at"])
        # Malformed cues are reported, never allowed to crash the renderer.
        report["scenes"].append({"scene_id": sid, "expected": planned,
                                "audible": sorted({x.get("sound") for x in fx
                                                   if isinstance(x, dict) and x.get("sound")}),
                                "bed": anim.get("bed"), "events": len(fx)})
    report["ready_for_render"] = not report["blocking"]
    return report
