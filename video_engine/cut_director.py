"""Source-anchored edit transitions between narration-driven ORYNAX shots.

This module decides *how* to cross a scene boundary. It never reorders the
narrator, changes sourced facts, invents actions, or inserts gratuitous fades.
A clean hard cut is the cinematic default. An exceptionally short dissolve
is possible only for an independently sourced, explicit time jump between
two non-evidence reconstructions without early narrated visual cues.

All overlaps are exact output-frame multiples. The physical assembly is
handled by editor.concat_directed; actual video-stream frame counts calibrate
the scene starts used by narration/SFX/music.
"""
from __future__ import annotations

import math
import re

TIME_SHIFT = re.compile(
    r"\b(?:(?:the )?(?:next|following|previous) (?:morning|day|night|week|month|year)|"
    r"(?:days?|weeks?|months?|years?|hours?) later|"
    r"(?:one|two|three|four|five|six|seven|eight|nine|ten|\d+)\s+"
    r"(?:days?|weeks?|months?|years?)\s+(?:later|after|before)|"
    r"(?:by|in|during) (?:18\d{2}|19\d{2}|20\d{2})|"
    r"later that (?:day|night|week)|"
    r"meanwhile|the following morning)\b", re.I,
)
# The image must not fade in over source-backed evidence: the audience would
# see its answer before the narrator delivers its verified word cue.
EVIDENCE_TYPES = frozenset({
    "evidence_board", "document", "map", "timeline", "calendar",
    "title_card",
})
PHYSICAL_MOTION = frozenset({
    "actor_walk", "actor_run", "actor_take", "actor_stash", "actor_door",
    "actor_window", "actor_phone", "actor_write", "actor_read",
    "figure_walk", "figures_cross",
    "actor_exchange", "actor_meet", "actor_handshake", "actor_sit",
    "actor_enter_vehicle", "actor_exit_vehicle", "actor_contact_reaction",
    "actor_place", "actor_work", "vehicle_pass",
    "actor_react", "actor_raise_hands", "actor_crouch", "actor_offscreen_impact",
})
FADE_FRAMES = 6
FPS = 30


def _verified_time_shift(sb: dict, scene_id: str) -> bool:
    segments = [s for s in (sb.get("narration") or {}).get("segments") or []
                if isinstance(s, dict) and s.get("scene_id") == scene_id]
    text = " ".join(str(s.get("text") or "") for s in segments)
    matches = list(TIME_SHIFT.finditer(text))
    if not matches:
        return False
    citations = {src.get("source_id") for src in sb.get("sources") or []
                 if isinstance(src, dict)
                 and str(src.get("url") or "").startswith("https://")}
    claims = {c.get("claim_id"): c for c in sb.get("claims") or []
              if isinstance(c, dict) and c.get("status") == "verified_fact"
              and citations.intersection(c.get("source_ids") or [])}
    local_ids = {cid for seg in segments for cid in seg.get("claim_ids") or []}
    # Do not infer a new day/year from a guessed period costume or a case date.
    for claim_id in local_ids & claims.keys():
        claim_text = str(claims[claim_id].get("text") or "")
        if not TIME_SHIFT.search(claim_text):
            continue
        # If both phrases mention a calendar year, it MUST be the same year.
        spoken_years = set(re.findall(r"\b(?:18|19|20)\d{2}\b", text))
        claim_years = set(re.findall(r"\b(?:18|19|20)\d{2}\b", claim_text))
        if spoken_years and claim_years and spoken_years != claim_years:
            continue
        return True
    return False


def _has_early_visual_event(scene: dict, seconds: float = 0.65) -> bool:
    # The narration editor has already established exact word onsets.
    for event in scene.get("narration_choreography") or []:
        if isinstance(event, dict) and float(event.get("at", 0)) < seconds:
            return True
    return bool((scene.get("visual_story") or {}).get("reveal_beats"))


def _physical_action(scene: dict) -> bool:
    if any(isinstance(a, dict) and a.get("type") in PHYSICAL_MOTION
           for a in (scene.get("animation") or {}).get("actions") or []):
        return True
    props=(scene.get("_kit3d") or {}).get("props") or {}
    return any(a.get("type") not in ("idle","look","listen")
               for c in props.get("cast",[]) for a in (c.get("track") or [c["action"]]))


def _same_actual_set(previous: dict, scene: dict) -> bool:
    a = (previous.get("staging") or {}).get("continuity_id")
    b = (scene.get("staging") or {}).get("continuity_id")
    return bool(isinstance(a, str) and a.strip() and a == b)


def _moving_join(previous,scene,previous_frames,frames,fps):
    """Use a short moving dissolve only where it cannot obscure a contact
    or reveal, or overlap the end of a spoken statement."""
    if min(previous_frames,frames)<fps*1.0:return False
    if not all((s.get("_kit3d") or {}).get("composition") in ("KitScene","WoodlandKitPilot") for s in (previous,scene)):return False
    if _has_early_visual_event(scene,.35):return False
    if _physical_action(previous) or _physical_action(scene):return False
    a=(previous["_kit3d"]["props"].get("camera") or [])
    b=(scene["_kit3d"]["props"].get("camera") or [])
    if len(a)<2 or len(b)<2:return False
    def direction(k,j):
        p,q=k[j]["pos"],k[j+1]["pos"]
        return [q[i]-p[i] for i in range(3)]
    u=direction(a,len(a)-2);v=direction(b,0)
    # Same direction of movement, not a decorative dissolve on stills.
    nu=math.sqrt(sum(x*x for x in u));nv=math.sqrt(sum(x*x for x in v))
    return nu>1e-4 and nv>1e-4 and sum(x*y for x,y in zip(u,v))>.25*nu*nv

def _cinematic_join(previous,scene,previous_frames,frames,fps):
    """A moving same-location dissolve only in the quiet edge of a scene.
    Unlike the documentary rule, an earlier action does not forbid a join
    when both edges are clear. Protect action contacts and exact word cues.
    """
    if not _same_actual_set(previous,scene) or min(previous_frames,frames)<fps*2:
        return False
    if _has_early_visual_event(scene,.40):return False
    def edge_busy(s,lo,hi):
        native=(s.get("_kit3d") or {}).get("props") or {}
        return any(a.get("type") not in ("idle","listen","look") and float(a["at"])<hi
                   and float(a["at"])+float(a["duration"])>lo
                   for c in native.get("cast",[]) for a in (c.get("track") or [c["action"]]))
    if edge_busy(previous,previous_frames/fps-.42,previous_frames/fps) or edge_busy(scene,0,.42):
        return False
    a=(previous.get("_kit3d") or {}).get("props") or {}
    b=(scene.get("_kit3d") or {}).get("props") or {}
    if not a.get("camera") or not b.get("camera"):return False
    if a.get("set")!=b.get("set") or a.get("authored")!=b.get("authored"):return False
    # Permit only the same direction of camera travel and no late cue.
    if any(float(e.get("at",0))>previous_frames/fps-.42 for e in previous.get("narration_choreography") or []):return False
    def velocity(keys,tail):
        k1,k2=keys[-2:] if tail else keys[:2]
        return [q-p for p,q in zip(k1["pos"],k2["pos"])]
    if len(a["camera"])<2 or len(b["camera"])<2:return False
    u,v=velocity(a["camera"],True),velocity(b["camera"],False)
    nu,nv=math.sqrt(sum(x*x for x in u)),math.sqrt(sum(x*x for x in v))
    return nu>1e-4 and nv>1e-4 and sum(x*y for x,y in zip(u,v))>.25*nu*nv


def _bridge_effect(previous, scene):
    """Choose an actual motion-matched transition only after _cinematic_join
    has established quiet, measured edges and identical native sets."""
    a=previous["_kit3d"]["props"]["camera"]
    b=scene["_kit3d"]["props"]["camera"]
    def velocity(keys,i,j):
        return [q-p for p,q in zip(keys[i]["pos"],keys[j]["pos"])]
    u,v=velocity(a,-2,-1),velocity(b,0,1)
    # Sideways camera travel can support a soft directional reveal. For
    # dolly movement keep the dissolve. No full-screen decorative flashes.
    if abs(u[0])>.16 and abs(v[0])>.16 and u[0]*v[0]>0 and abs(u[0])>1.6*abs(u[2]) and abs(v[0])>1.6*abs(v[2]):
        return "smoothleft" if u[0]>0 else "smoothright"
    return "fade"


def plan_cuts(sb: dict, scene_plans: list, *, fps: int = FPS) -> dict:
    """Plan boundaries in existing chronological/narration order.

    Does not mutate the scene plan, any voice word onset or the storyboard.
    Unexpected/unsupported scenes use a hard cut; invalid durations block.
    """
    if not isinstance(fps, int) or fps < 1:
        raise ValueError("FPS must be a positive integer")
    scenes = {sc.get("scene_id"): sc for sc in sb.get("scenes") or []
              if isinstance(sc, dict)}
    cinematic=(sb.get("editorial_flags") or {}).get("narrative_format")=="cinematic_fear"
    decisions = []
    spans = []
    elapsed_frames = 0
    prev = None
    for p in scene_plans:
        sid = p.scene_id if hasattr(p, "scene_id") else p["scene_id"]
        duration = p.timeline_s if hasattr(p, "timeline_s") else p["timeline_s"]
        duration = float(duration)
        if not math.isfinite(duration) or duration <= 0:
            raise ValueError(f"CUT_INVALID_DURATION: {sid}")
        frames = round(duration * fps)
        if frames <= 0 or sid not in scenes:
            raise ValueError(f"CUT_INVALID_SCENE: {sid}")
        sc = scenes[sid]
        overlap = 0
        style, reason = "hard", "narration_begins_new_visual_idea"
        effect="fade"
        if prev is not None:
            previous = scenes[prev["scene_id"]]
            if cinematic and _cinematic_join(previous,sc,prev["frames"],frames,fps):
                overlap=FADE_FRAMES
                style,reason="dissolve","cinematic_same_set_motion_bridge"
                effect=_bridge_effect(previous,sc)
            elif _moving_join(previous,sc,prev["frames"],frames,fps):
                overlap=FADE_FRAMES
                style,reason="dissolve","continuous_native_camera_motion"
            elif _same_actual_set(previous, sc):
                reason = "same_location_match_cut"
            elif sc.get("shot_type") in EVIDENCE_TYPES or previous.get("shot_type") in EVIDENCE_TYPES:
                reason = "protect_documentary_evidence_readability"
            elif _physical_action(sc) or _physical_action(previous):
                reason = "protect_real_physical_movement"
            elif not isinstance(sc.get("narration_choreography"), list):
                reason = "unmeasured_incoming_visual_timing"
            elif _has_early_visual_event(sc):
                reason = "protect_exact_spoken_visual_cue"
            elif not (sb.get("provenance") or {}).get("narration_visual_lock_required"):
                reason = "legacy_no_word_locked_transition"
            elif _verified_time_shift(sb, sid):
                # Preserve a 0.4s safety margin at BOTH ends and avoid a
                # dissolve swallowing over half a short atmospheric beat.
                if min(frames, prev["frames"]) >= 2 * FADE_FRAMES + round(.45*fps):
                    overlap = FADE_FRAMES
                    style, reason = "dissolve", "source_verified_time_jump"
                else:
                    reason = "short_scene_requires_hard_cut"
            decisions.append({
                "from_scene": prev["scene_id"], "to_scene": sid,
                "style": style, "effect":effect if overlap else None, "overlap_frames": overlap,
                "overlap_s": round(overlap / fps, 4),
                "reason": reason,
                "transition_start_s": round((elapsed_frames-overlap)/fps, 4),
                "transition_end_s": round(elapsed_frames/fps, 4),
            })
        elapsed_frames -= overlap
        spans.append({"scene_id": sid, "start_frame": elapsed_frames,
                      "start_s": round(elapsed_frames/fps, 4),
                      "duration_frames": frames,
                      "duration_s": round(frames/fps, 4)})
        elapsed_frames += frames
        prev = {"scene_id": sid, "frames": frames}
    return {
        "version": 1, "policy": "verified_narration_cut_first",
        "fps": fps, "cuts": decisions, "scenes": spans,
        "total_frames": elapsed_frames,
        "total_s": round(elapsed_frames/fps, 4),
        "dissolves": sum(c["style"] == "dissolve" for c in decisions),
        "publication_authorized": False,
    }
