"""ORYNAX: script-first, materials-first, no-video production START GATE.

Three explicit actions, in this order:
1) Finish/research the English narration script and its scene-by-scene plan.
2) Audit the real engine's sets, props, cast, physical animations, supported
   documentary graphics, sound generators, narration/claim alignment.
3) Review that inventory, explicitly authorize the *unchanged* storyboard
   and unchanged engine, THEN (and only then) start video generation.

Neither 'check' nor 'authorize' makes an AI call, WAV or MP4, runs a workflow,
modifies the screenplay, schedules a post, or authorizes PUBLICATION.
A successful static check is not a guarantee that subsequent TTS/render will
succeed; word alignment, actor motion/SFX, RGB frames and owner video review
continue to be checked at runtime. All failures are fail-closed.
"""
from __future__ import annotations

import argparse
from copy import deepcopy
from datetime import datetime, timezone
import hashlib
import json
import math
import os
from pathlib import Path

from .production_readiness import run as readiness_run

ROOT = Path(__file__).resolve().parent
# Explicit source fingerprint, not just GitHub SHA (unavailable on some
# offline machines). A changed motor object, animated rig, video compositor,
# SFX implementation or guard invalidates an older approval.
RENDER_DEPENDENCIES = (
    "preproduction_gate.py",
    "preproduction_pacing.py",
    "production_readiness.py",
    "visual_progression.py",
    "editorial_pacing.py",
    "render3d/src/EditorialCuts.ts",
    "production_contract.py",
    "animation_director.py",
    "actor_director.py",
    "narration_visual_lock.py",
    "fictional_simulation.py",
    "narration_choreography.py",
    "evidence_narrative_design.py",
    "NARRATIVE_EVIDENCE_MODULES.json",
    "evidence_motion.py",
    "scene_director.py",
    "stage_guard.py",
    "historical_reconstruction.py",
    "visual_gate.py",
    "shot_pacing.py",
    "narration.py",
    "voice.py",
    "subtitles.py",
    "story_builder.py",
    "audio_contract.py",
    "sound_design.py",
    "music.py",
    "sfx.py",
    "scene_catalog.py",
    "murder_case_sets.py",
    "render3d/src/Composer.tsx",
    "render3d/src/Stickman.tsx",
    "render3d/src/Actor.tsx",
    "render3d/src/Rig.tsx",
    "render3d/src/Scene2D.tsx",
    "providers/render3d.py",
    "camera_intent.py",
    "prop_support.py",
    "physical_layout.py",
    "render3d/src/NarrativeEvidence.tsx",
    "render3d/src/ActorActions.tsx",
    "render3d/src/ActorMore.tsx",
    "render3d/src/Board2D.tsx",
    "render3d/src/EvidenceCaseFile.tsx",
    "render3d/src/Living.tsx",
    "render3d/package.json",
    "synced_audio.py",
    "samples.py",
    "cut_director.py",
    "editor.py",
    "config.yaml",
    "generator.py",
    "kit3d.py",
    "kit3d_direction.py",
    "kit3d_paths.py",
    "kit3d_people.py",
    "costume.py",
    "motion_path_qa.py",
    "render_resume.py",
    "render3d/src/Root.tsx",
    "render3d/package-lock.json",
    "render3d/src/kit3d/Atmosphere.tsx",
    "render3d/src/kit3d/WorldInk.tsx",
    "render3d/src/kit3d/AuthoredSet.tsx",
    "render3d/src/kit3d/CardActor.tsx",
    "render3d/src/kit3d/CinematicCamera.tsx",
    "render3d/src/kit3d/Environment.tsx",
    "render3d/src/kit3d/InteractionStage.tsx",
    "render3d/src/kit3d/KitScene.tsx",
    "render3d/src/kit3d/Lighting.tsx",
    "render3d/src/kit3d/Mechanism.tsx",
    "render3d/src/kit3d/ShotSequence.tsx",
    "render3d/src/kit3d/SpecializedProps.tsx",
    "render3d/src/kit3d/StageProps.tsx",
    "render3d/src/kit3d/Vehicle.tsx",
    "render3d/src/kit3d/WoodlandPilot.tsx",
    "render3d/src/kit3d/actions.ts",
    "render3d/src/kit3d/expressions.ts",
    "render3d/src/kit3d/motion.ts",
    "render3d/src/kit3d/paint.ts",
    "render3d/src/kit3d/pose.ts",
)
REQUIRED_INVENTORY_KEYS = ("props", "cast_ids", "actions", "sound_cues")
APPROVAL_MARKER = "START_AUTHORIZED_AFTER_RESOURCE_REVIEW"


def digest(value: object) -> str:
    return hashlib.sha256(json.dumps(value, sort_keys=True, ensure_ascii=False,
                                     separators=(",", ":")).encode("utf-8")).hexdigest()


def engine_signature(base: Path | None = None) -> str:
    base = base or ROOT
    sha = hashlib.sha256()
    for relative in RENDER_DEPENDENCIES:
        path = base / relative
        sha.update(relative.encode("utf-8") + b"\x00")
        if not path.is_file():
            raise FileNotFoundError(f"PREPRODUCTION_ENGINE_MISSING: {relative}")
        sha.update(path.read_bytes() + b"\x00")
    return sha.hexdigest()


def requires_check(sb: dict, provider: str | None, plan_only: bool = False) -> bool:
    """All real ORYNAX true-crime renders, including private test previews.

    A --plan-only analysis and the mock provider never emit a real video and
    remain available for cheap development. No 'experimental' env bypass.
    """
    if plan_only or provider == "mock":
        return False
    return (sb.get("content_profile") in ("true_crime","fictional_simulation")
            or bool((sb.get("provenance") or {}).get("asset_preflight_required")))


def _names(value: object) -> set[str]:
    # A malformed script must produce a BLOCKED report, not an exception from
    # trying to convert arbitrary dict/list JSON values into hashable names.
    if not isinstance(value, list):
        return set()
    return {v for v in value if isinstance(v, str) and v}


def review_compiled_native(sb: dict, durations: dict) -> dict:
    """Review the ACTUAL compositor payload. Never certify decoded pixels.

    Reuses the existing preflight, and records the previously recurring
    errors as concrete material defects, not another post-render score.
    """
    from . import kit3d_paths
    cast_defs={c["cast_id"]:c for c in sb.get("cast",[])}
    issues=[]
    rows=[]
    def problem(sid,detail):
        issues.append({"code":"PREPRODUCTION_DELIVERED_MOTION_ERROR",
                       "scene_id":sid,"detail":detail,
                       "fix":"Correct the native action, physical subject or cast before START.",
                       "blocking":True})
    for sc in sb.get("scenes",[]):
        sid=sc["scene_id"]
        if sc.get("shot_type","reconstruction_3d")!="reconstruction_3d":
            continue
        native=sc.get("_kit3d") or {}
        comp=native.get("composition")
        if comp=="legacy":
            rows.append({"scene_id":sid,"composition":comp,
                         "reason":native.get("reason"),"visual_review":"legacy_route_not_native"})
            continue
        if comp not in ("KitScene","WoodlandKitPilot"):
            problem(sid,"No actual native composition was compiled.")
            continue
        props=native.get("props") or {}
        cast=props.get("cast") or []
        actual={c["id"]:c for c in cast}
        req=sc.get("visual_requirements") or {}
        requested=set(req.get("actions") or [])
        expected=set(req.get("cast_ids") or [])
        if expected-set(actual):
            problem(sid,"Required characters absent from native renderer: "+str(sorted(expected-set(actual))))
        duration=float(durations[sid])
        layout=props.get("layout") or {}
        objects={p["id"]:p for p in layout.get("objects",[])}
        active=[]
        for card in cast:
            cid=card["id"];look=card.get("look") or {}
            declared=str((cast_defs.get(cid,{}).get("traits") or {}).get("presentation") or "").lower()
            if declared in ("female","feminine") and look.get("presentation")!="feminine":
                problem(sid,cid+": actual rig ignored feminine presentation")
            if declared in ("male","masculine") and look.get("presentation")!="masculine":
                problem(sid,cid+": actual rig ignored masculine presentation")
            for a in card.get("track") or [card["action"]]:
                typ=a.get("type");start=float(a.get("at",0));length=float(a.get("duration",0))
                if typ not in ("idle",None) and length>0:
                    active.append((cid,typ))
                if typ in ("walk","run","carry"):
                    before=kit3d_paths.actor_position(card,start)
                    after=kit3d_paths.actor_position(card,start+length)
                    if math.dist(before,after)<.15:
                        problem(sid,cid+": compiled walk has no perceptible displacement")
                if typ=="inspect" and a.get("paperReview"):
                    if a.get("resourceId") not in objects:
                        problem(sid,cid+": paper handling has no actual tabletop document")
        physical=set(req.get("props") or [])
        paper_needed="actor_examine" in requested and bool(physical & {"papers","document_tray","police_notebook","paper","document"})
        if paper_needed and not any(a.get("paperReview") and a.get("resourceId") in objects
                                   for c in cast for a in (c.get("track") or [c["action"]])):
            problem(sid,"Document examination was reduced to an unbound gesture; no physical paper handling.")
        anchors=[a for b in (sc.get("narration_visual_lock") or {}).get("beats",[]) for a in b.get("anchors",[]) if isinstance(a,dict)]
        from .fictional_simulation import enabled, visual_anchors
        if enabled(sb):anchors=visual_anchors(sc)
        from .narration_visual_lock import DECOR_ONLY
        grounded_object=any(a.get("kind")=="prop" and a.get("id") not in DECOR_ONLY for a in anchors)
        # A set full of furniture and a camera zoom are not a narrative event.
        # A sourced physical insert can be deliberately actor-free.
        if not active and not grounded_object and "vehicle_pass" not in requested:
            problem(sid,"Native reconstruction contains neither performed action nor a grounded physical subject.")
        if (sc.get("staging") or {}).get("recipe_id")=="cinema_interior" and not cast:
            if not any("empty" in str(b.get("quote","")).lower() for b in (sc.get("narration_visual_lock") or {}).get("beats",[])):
                problem(sid,"Cinema visit has no visible visitors.")
        # Informational layer inventory: use the existing report, not a
        # new gate or a claim that rendered pixels have been verified.
        layer_inventory=[]
        if props.get("cinematicFear"):
            tracks=[a for c in cast for a in (c.get("track") or [c["action"]])]
            keys=props.get("camera") or []
            for n in range(max(1,math.ceil(duration/2))):
                lo=n*2;hi=min(duration,lo+2)
                running=[a for a in tracks if a.get("at",0)<hi and a.get("at",0)+a.get("duration",0)>lo]
                layers=[]
                if any(a.get("type") not in ("idle",None) for a in running) or grounded_object:layers.append("A")
                if any(c.get("expressions") and not c.get("look",{}).get("silhouette") for c in cast):layers.append("B")
                if cast:layers.append("C")
                if len(cast)>1 and any(a.get("type") not in ("idle",None) for a in running):layers.append("D")
                if any(a.get("resourceId") for a in running) or props.get("effects"):layers.append("E")
                if props.get("effects") or comp=="WoodlandKitPilot":layers.append("F")
                if len(keys)>1 and any(math.dist(a["pos"],b["pos"])>.01 and a["f"]<hi*30 and b["f"]>lo*30 for a,b in zip(keys,keys[1:])):layers.append("G")
                layer_inventory.append({"start_s":lo,"end_s":hi,"planned_layers":layers,
                                        "target":len(layers)>=4 and ("A" in layers or "D" in layers) and "F" in layers and "G" in layers})
        rows.append({"scene_id":sid,"composition":comp,"cast":sorted(actual),
                     "active_actions":active,"duration_s":duration,
                     "sound_events":len((sc.get("animation") or {}).get("sfx",[])),
                     "planned_motion_layers":layer_inventory})
    return {"scenes":rows,"blocking":issues,"pixel_verification":False}


def check(sb: dict) -> dict:
    """Audit a finished source-backed script without spending media credits."""
    original = deepcopy(sb)
    original.setdefault("provenance", {})
    original["provenance"]["asset_preflight_required"] = True
    if original.get("content_profile") == "true_crime":
        original["provenance"]["narration_visual_lock_required"] = True
    try:
        prepared, readiness = readiness_run(original)
    except Exception as exc:
        prepared = {}
        # Never issue an apparently valid receipt if one validator crashes.
        readiness = {"ready_for_render": False, "blocking": [{
            "code": "PREPRODUCTION_CHECK_ERROR", "scene_id": "episode",
            "detail": f"Validator could not inspect the script/materials: "
                      f"{type(exc).__name__}: {str(exc)[:220]}",
            "fix": "Fix the validator or storyboard and rerun no-render checks.",
        }], "review": [], "scenes": []}
    blocking = list(readiness.get("blocking") or [])
    # A prior real TTS recording provides an evidence-grounded no-credit
    # estimate for revised scripts. It is checked BEFORE START authorization.
    from .preproduction_pacing import benchmark as pacing_benchmark
    pacing = pacing_benchmark(original)
    blocking.extend(pacing.get("blocking") or [])
    segments = (original.get("narration") or {}).get("segments") or []
    if not segments or not any(str(s.get("text") or "").strip() for s in segments
                               if isinstance(s, dict)):
        blocking.append({
            "code": "PREPRODUCTION_SCRIPT_MISSING", "scene_id": "episode",
            "detail": "No finished narrated English script to use as a shot list.",
            "fix": "Write and verify the script BEFORE authoring audiovisual resources.",
        })
    # Rehearse the *actual* no-AV3 2D animation pipeline before any paid
    # narration. Asset names in a catalog are insufficient: actors must be
    # delivered with motion in the scene animation, and their generated contact
    # sound must be present. This dry rehearsal makes no voice or render call.
    motion_preflight = {"checked": False, "ready_for_render": False,
                        "blocking": [], "scenes": [], "voice_credits_spent": False,
                        "media_render_started": False}
    has_checked_action = any(
        isinstance(sc, dict) and
        isinstance((sc.get("staging") or {}).get("visual_action"), dict) and
        (sc.get("staging") or {})["visual_action"].get("source_checked") is True
        for sc in (original.get("scenes") or [])
    )
    # Reuse the existing dry rehearsal for Stickman requests, including authored
    # actor_action entries that do not use the legacy visual_action wrapper.
    stickman_actions = ((original.get("style") or {}).get("render_style") == "stickman_2d"
        and any((sc.get("visual_requirements") or {}).get("actions")
                for sc in prepared.get("scenes") or [] if isinstance(sc, dict)))
    from . import kit3d
    native_requested = kit3d.enabled() and any(
        sc.get("shot_type","reconstruction_3d")=="reconstruction_3d"
        for sc in prepared.get("scenes") or [])
    if (has_checked_action or stickman_actions or native_requested) and not blocking and prepared.get("scenes"):
        try:
            from . import animation_director
            from .production_contract import verify_delivered_actions
            rehearsed = deepcopy(prepared)
            timeline = {}
            words = {}
            voice_scene_times = {
                row["scene_id"]: row["safety_duration_s"]
                for row in pacing.get("scenes", [])
            }
            for sc in rehearsed["scenes"]:
                sid = sc["scene_id"]
                narration = " ".join(str(seg.get("text") or "")
                                     for seg in segments
                                     if isinstance(seg, dict) and seg.get("scene_id") == sid)
                sc["_text"] = narration
                from .editorial_pacing import TARGET_WORDS_PER_S
                word_step = 1.0 / TARGET_WORDS_PER_S
                words[sid] = [[round(i * word_step, 3), word]
                              for i, word in enumerate(narration.split())]
                timeline[sid] = float(voice_scene_times.get(
                    sid, sc.get("duration_s") or 4.0))
                from .shot_pacing import choose_shot_pace
                estimated=choose_shot_pace(rehearsed,sc,[len(narration.split())*word_step])
                timeline[sid] = max(timeline[sid],estimated.duration_s)
            rehearsed, animation_report = animation_director.direct(
                rehearsed, timeline, words, "mystery", av3_on=False)
            motion_preflight = verify_delivered_actions(rehearsed)
            from . import kit3d
            if kit3d.enabled() and not motion_preflight["blocking"]:
                for message in kit3d.preflight(rehearsed):
                    motion_preflight["blocking"].append({
                        "code":"KIT3D_RESOURCE_MISSING", "scene_id":"episode",
                        "detail":message, "blocking":True,
                    })
                if not motion_preflight["blocking"]:
                    # The existing rehearsal also materializes the actual
                    # selected native renderer. No new paid requests.
                    native_preview=deepcopy(rehearsed)
                    motion_preflight["kit3d_compilation"]=kit3d.compile_episode(native_preview,timeline)
                    native_review=review_compiled_native(native_preview,timeline)
                    motion_preflight["native_review"]=native_review
                    motion_preflight["blocking"].extend(native_review["blocking"])
                    # Expose the actual selected renderer's shot plan before
                    # starting any runner or paid voice. This is the same
                    # compiled data used by the compositor, not a new test.
                    from .editorial_pacing import cut_frames
                    from .evidence_motion import evidence_typing_tracks
                    planned_shots=[]
                    for shot in native_preview["scenes"]:
                        sid=shot["scene_id"]
                        seconds=float(timeline[sid])
                        native=shot.get("_kit3d") or {}
                        props=native.get("props") or {}
                        cast=props.get("cast") or []
                        objects=(props.get("layout") or {}).get("objects",[])
                        frames=[0,*cut_frames(seconds,30),max(1,round(seconds*30))]
                        takes=[]
                        for a,b in zip(frames,frames[1:]):
                            active=[]
                            for card in cast:
                                for action in card.get("track") or [card["action"]]:
                                    start=float(action["at"])
                                    stop=start+float(action["duration"])
                                    if action["type"]!="idle" and start<b/30 and stop>a/30:
                                        active.append({"actor":card["id"],"action":action["type"],
                                                       "resource":action.get("resourceId"),
                                                       "from_s":round(max(a/30,start),3),
                                                       "to_s":round(min(b/30,stop),3)})
                            takes.append({"from_s":round(a/30,3),"to_s":round(b/30,3),
                                          "overlapping_actions":active})
                        planned_shots.append({"scene_id":sid,
                            "composition":native.get("composition") or shot.get("shot_type"),
                            "estimated_duration_s":seconds,
                            "cast":[{"id":card["id"],"look":card["look"],
                                     "start":card["start"],
                                     "actions":card.get("track") or [card["action"]]} for card in cast],
                            "physical_objects":objects,
                            "set_pieces":(props.get("authored") or {}).get("pieces",[]),
                            "camera_keys":props.get("camera",[]),
                            "evidence":shot.get("narrative_evidence"),
                            "evidence_typing":evidence_typing_tracks(
                                (shot.get("board") or {}).get("narrative_v2") or {},seconds),
                            "sound_events":(shot.get("animation") or {}).get("sfx",[]),
                            "takes":takes})
                    motion_preflight["production_shot_plan"]=planned_shots
                    motion_preflight["timings_are_estimates"]=True
            motion_preflight["voice_credits_spent"] = False
            motion_preflight["media_render_started"] = False
            for sid, detail in (animation_report.get("actor2d_errors") or {}).items():
                motion_preflight["blocking"].append({
                    "code": "PREPRODUCTION_ACTOR2D_FAILED", "scene_id": sid,
                    "detail": detail,
                    "fix": "Repair the physical 2D actor plan before speech synthesis.",
                    "blocking": True,
                })
            # An authored action is delivered only if its contact foley is
            # also synthesized when the rig promises physical contact.
            foley_actions = {"actor_write", "actor_walk", "actor_run"}
            for sc in rehearsed.get("scenes") or []:
                action_types = {a.get("type") for a in
                                ((sc.get("animation") or {}).get("actions") or [])
                                if isinstance(a, dict)}
                if not action_types & foley_actions:
                    continue
                sounds = [s for s in ((sc.get("animation") or {}).get("sfx") or [])
                          if isinstance(s, dict) and s.get("sound")]
                if not sounds:
                    motion_preflight["blocking"].append({
                        "code": "PREPRODUCTION_MOTION_SOUND_MISSING",
                        "scene_id": sc.get("scene_id", "?"),
                        "detail": "An authored physical motion has no delivered sound events.",
                        "fix": "Wire synchronized foley to the existing action before TTS.",
                        "blocking": True,
                    })
            # The same physical trajectory validator runs after TTS in the
            # generator; rehearse it now so a known collision cannot waste
            # another narration attempt.
            from .motion_path_qa import audit as audit_paths
            paths = audit_paths(rehearsed, timeline)
            motion_preflight["path_qa"] = paths
            for issue in paths.get("blocking") or []:
                motion_preflight["blocking"].append({
                    "code": issue.get("code") or "PREPRODUCTION_PATH_COLLISION",
                    "scene_id": issue.get("scene_id") or "episode",
                    "detail": issue.get("detail") or "Invalid actor path",
                    "fix": "Repair the actual walk/solid geometry before TTS.",
                    "blocking": True,
                })
            # Rehearse the very same strict foley/visible-action contract
            # that previously failed only AFTER the first voice synthesis.
            # Sound libraries, authored cues, scenic context and contact
            # onsets must all agree before another paid narration call.
            from .audio_contract import enforce as enforce_audio
            # Keep the old action/contact contract for its own representation.
            # Also expose the native replacement foley rather than mistaking
            # pre-compile SFX for the final mix.
            audio = enforce_audio(rehearsed, timeline)
            motion_preflight["audio_qa"] = audio
            motion_preflight["blocking"].extend(audio.get("blocking") or [])
            motion_preflight["ready_for_render"] = not motion_preflight["blocking"]
            blocking.extend(motion_preflight["blocking"])
        except Exception as exc:
            failure = {
                "code": "PREPRODUCTION_DELIVERED_MOTION_ERROR",
                "scene_id": "episode",
                "detail": f"Dry actor/foley rehearsal failed: {type(exc).__name__}: {str(exc)[:180]}",
                "fix": "Repair and rerun the pre-TTS motion rehearsal.",
                "blocking": True,
            }
            motion_preflight["blocking"].append(failure)
            blocking.append(failure)
    scenes = []
    prepared_scenes = {sc.get("scene_id"): sc
                       for sc in prepared.get("scenes") or []
                       if isinstance(sc, dict)}
    for sc in original.get("scenes") or []:
        if not isinstance(sc, dict):
            continue
        sid = sc.get("scene_id") or "?"
        required = sc.get("visual_requirements") or {}
        required = required if isinstance(required, dict) else {}
        staged = prepared_scenes.get(sid) or sc
        st = staged.get("staging") or {}
        spec = st.get("spec") or {}
        physical = {x.get("type") for x in spec.get("items") or []
                    if isinstance(x, dict) and isinstance(x.get("type"), str)}
        cast = {x.get("cast_id") for x in st.get("figures") or []
                if isinstance(x, dict) and isinstance(x.get("cast_id"), str)}
        requested_props = _names(required.get("props"))
        requested_cast = _names(required.get("cast_ids"))
        requested_actions = _names(required.get("actions"))
        requested_sfx = _names(required.get("sound_cues"))
        problems = [x for x in blocking if x.get("scene_id") == sid]
        scenes.append({
            "scene_id": sid,
            "narration": " ".join(str(g.get("text") or "") for g in segments
                                  if isinstance(g, dict) and g.get("scene_id") == sid),
            "shot_type": sc.get("shot_type"),
            "setting": st.get("recipe_id") or st.get("setting"),
            "requirements": {
                "objects": sorted(requested_props),
                "characters": sorted(requested_cast),
                "animations": sorted(requested_actions),
                "sounds": sorted(requested_sfx),
                "evidence_claim_ids": list(required.get("evidence_claim_ids") or []),
            },
            "present": {
                "objects": sorted(physical & requested_props),
                "characters": sorted(cast & requested_cast),
            },
            "not_declared": [key for key in REQUIRED_INVENTORY_KEYS
                             if key not in required],
            "status": "BLOCKED" if problems else "CHECKED",
            "missing": [{"code": x.get("code"), "detail": x.get("detail"),
                         "fix": x.get("fix")} for x in problems],
        })
    # A perfect static resource inventory is an owner's review candidate,
    # not approval to produce. Authorization is issued in a separate action.
    try:
        engine = engine_signature()
    except (OSError, ValueError) as exc:
        engine = ""
        blocking.append({
            "code": "PREPRODUCTION_ENGINE_MISSING", "scene_id": "episode",
            "detail": str(exc), "fix": "Restore engine assets and re-run the check.",
        })
    return {
        "version": 1, "episode_id": original.get("episode_id"),
        "stage": "02_RESOURCE_CHECK_AFTER_SCRIPT",
        "renderer_mode": "native_kit3d" if kit3d.enabled() else "legacy",
        "execution_location": "github_actions" if os.environ.get("GITHUB_ACTIONS")=="true" else "local",
        "status": "BLOCKED" if blocking else "READY_FOR_OWNER_REVIEW",
        "ready_for_start_authorization": not blocking,
        "start_authorized": False,
        "publish_authorized": False,
        "storyboard_sha256": digest(sb),
        "engine_sha256": engine,
        "scene_count": len(scenes),
        "scenes": scenes,
        "speech_pacing_preflight": pacing,
        "delivered_action_preflight": motion_preflight,
        "blocking": blocking,
        "review": list(readiness.get("review") or []),
        "next_action": ("Fix each listed scene resource and repeat this check."
                        if blocking else "Owner reviews this exact script/engine report, "
                        "then explicitly authorizes START; does NOT auto-render."),
        "runtime_gates_still_required": [
            "verified narrated-word timestamps", "delivered animation/actor motion",
            "audible SFX at the matching contact frame", "physical collision checks",
            "rendered audiovisual playback", "independent publication approval",
        ],
    }


def _explicit_inline_request(sb: dict) -> bool:
    """Narrow exception: owner explicitly requested this one private regeneration.
    Never use a generic environment flag or a fabricated local review.
    """
    if (os.environ.get("GITHUB_ACTIONS")!="true"
            or os.environ.get("GITHUB_WORKFLOW")!="ORYNAX — One reviewed production"
            or os.environ.get("GITHUB_EVENT_NAME")!="push"
            or os.environ.get("GITHUB_REF")!="refs/heads/main"
            or os.environ.get("GITHUB_ACTOR")!=os.environ.get("GITHUB_REPOSITORY_OWNER")
            or not os.environ.get("GITHUB_ACTOR")):
        return False
    try:
        request=json.loads((ROOT.parent/"preproduction/production-request.json").read_text())
        grimes={"episode_id":"2026-11-25-grimes-sisters-1956-01-stickman-en","confirm":"INICIAR",
                         "publish_authorized":False,"max_budget_usd":0.02,
                         "mode":"owner_requested_inline_preflight","revision":"5d86143178cdff79298dc98c7fa8c8db521a2b01"}
        fiction={"episode_id":"2026-11-25-what-if-best-friend-serial-killer-01-en","confirm":"INICIAR",
                 "publish_authorized":False,"max_budget_usd":0.02,
                 "mode":"owner_requested_inline_preflight","revision":"94efb7f3698257d3b1888ddce4b1846fd67170e2"}
        return ((request==grimes or (request==fiction and sb.get("content_profile")=="fictional_simulation"))
                and sb.get("episode_id")==request["episode_id"]
                and digest(sb)==digest(json.loads((ROOT.parent/"storyboards"/(request["episode_id"]+".json")).read_text())))
    except (OSError,ValueError,TypeError):
        return False


def authorize(sb: dict, report: dict, confirmation: str) -> dict:
    """Explicit action; a merely successful resource check is never START."""
    if confirmation != "INICIAR":
        raise ValueError("PREPRODUCTION_OWNER_CONFIRMATION_REQUIRED")
    inline = _explicit_inline_request(sb)
    if os.environ.get("GITHUB_ACTIONS")=="true" and not inline:
        raise ValueError("PREPRODUCTION_LOCAL_APPROVAL_REQUIRED: create the reviewed receipt outside GitHub Actions before triggering production")
    fresh = check(sb)
    if (not fresh["ready_for_start_authorization"]
            or report.get("status") != "READY_FOR_OWNER_REVIEW"
            or report.get("start_authorized") is not False
            or report.get("blocking")
            or report.get("storyboard_sha256") != fresh["storyboard_sha256"]
            or report.get("engine_sha256") != fresh["engine_sha256"]
            or report.get("episode_id") != fresh["episode_id"]
            or report.get("renderer_mode") != fresh["renderer_mode"]
            or report.get("execution_location") != ("github_actions" if inline else "local")
            or digest(report.get("delivered_action_preflight",{}).get("production_shot_plan",[]))
                != digest(fresh.get("delivered_action_preflight",{}).get("production_shot_plan",[]))):
        raise ValueError(
            "PREPRODUCTION_NOT_READY_OR_STALE: fix assets, refresh script "
            "inventory and review before approving the start")
    return {
        "version": 1, "status": APPROVAL_MARKER, "episode_id": sb.get("episode_id"),
        "storyboard_sha256": fresh["storyboard_sha256"],
        "engine_sha256": fresh["engine_sha256"],
        "preflight_report_sha256": digest(report),
        "renderer_mode": fresh["renderer_mode"],
        "approval_origin": "explicit_owner_inline_preflight" if inline else "local_review",
        "approved_at_utc": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "permission": "EPISODE_RENDER_ONLY",
        "publish_authorized": False,
    }


def validate_launch(sb: dict, authorization_file: str | Path | None) -> dict:
    """Fail closed at the generator entrance, *before* voice, AI or MP4 work."""
    result = {"checked": True, "approved": False,
              "errors": [], "publication_authorized": False}
    if not authorization_file:
        result["errors"] = [
            "PREPRODUCTION_START_BLOCKED: script/materials report and explicit "
            "owner START authorization required before ANY real video generation."
        ]
        return result
    try:
        auth = json.loads(Path(authorization_file).read_text(encoding="utf-8"))
    except (OSError, ValueError, TypeError) as exc:
        result["errors"] = [
            f"PREPRODUCTION_START_BLOCKED: authorization file unreadable: "
            f"{type(exc).__name__}"
        ]
        return result
    try:
        current_engine = engine_signature()
    except (OSError, ValueError) as exc:
        result["errors"] = ["PREPRODUCTION_ENGINE_CHANGED: " + str(exc)]
        return result
    if (auth.get("status") != APPROVAL_MARKER
            or auth.get("permission") != "EPISODE_RENDER_ONLY"
            or auth.get("publish_authorized") is not False
            or auth.get("episode_id") != sb.get("episode_id")
            or auth.get("storyboard_sha256") != digest(sb)
            or auth.get("engine_sha256") != current_engine):
        result["errors"] = [
            "PREPRODUCTION_START_BLOCKED: storyboard or engine changed "
            "after approval, or authorization not explicit. Recheck all resources."
        ]
        return result
    # Every launch checks the real renderer and sound inventories again,
    # even when a prior approval file exists.
    fresh = check(sb)
    origins={"local_review"}
    if _explicit_inline_request(sb):
        origins.add("explicit_owner_inline_preflight")
    if auth.get("approval_origin") not in origins or auth.get("renderer_mode")!=fresh["renderer_mode"]:
        result["errors"]=["PREPRODUCTION_RENDERER_MISMATCH: a valid reviewed receipt for this renderer is required"]
        return result
    if not fresh["ready_for_start_authorization"]:
        result["errors"] = [
            f"PREPRODUCTION_RESOURCE_MISSING: {x.get('scene_id')}: "
            f"{x.get('code')}: {x.get('detail')}"
            for x in fresh["blocking"][:25]
        ]
        return result
    result["approved"] = True
    result["episode_id"] = sb.get("episode_id")
    result["resource_check"] = {"status": fresh["status"],
                                "scene_count": fresh["scene_count"],
                                "storyboard_sha256": fresh["storyboard_sha256"],
                                "engine_sha256": fresh["engine_sha256"]}
    return result


def main(argv=None) -> int:
    p = argparse.ArgumentParser(
        description="No-credit ORYNAX script -> resources -> owner START gate")
    p.add_argument("mode", choices=("check", "authorize"))
    p.add_argument("storyboard", help="Storyboard path or next (explicit owner-selected candidate)")
    p.add_argument("--report", help="Full scene inventory file")
    p.add_argument("--authorization", help="Output START authorization JSON")
    p.add_argument("--confirm", help="Required explicit word INICIAR")
    a = p.parse_args(argv)
    if a.storyboard == "next":
        # Explicit owner-selected preview. Never consulted by the scheduled
        # production queue; resolving this pointer does not authorize START.
        repo = ROOT.parent.resolve()
        selection = json.loads((repo / "preproduction/next-owner-episode.json").read_text(encoding="utf-8"))
        selected = (repo / selection["storyboard"]).resolve()
        if (repo / "storyboards") not in selected.parents:
            p.error("next owner storyboard must be inside storyboards/")
        sb = json.loads(selected.read_text(encoding="utf-8"))
        if (sb.get("episode_id") != selection.get("episode_id") or
                (sb.get("style") or {}).get("render_style") != selection.get("render_style")):
            p.error("next owner storyboard identity/style mismatch")
    else:
        sb = json.loads(Path(a.storyboard).read_text(encoding="utf-8"))
    if a.mode == "check":
        report = check(sb)
        if a.report:
            target = Path(a.report)
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_text(json.dumps(report, indent=2, ensure_ascii=False)+"\n",
                              encoding="utf-8")
        print(json.dumps(report, indent=2, ensure_ascii=False))
        return 0 if report["ready_for_start_authorization"] else 2
    if not a.report or not a.authorization:
        p.error("authorize needs --report AND --authorization; never self-approve")
    reviewed = json.loads(Path(a.report).read_text(encoding="utf-8"))
    try:
        token = authorize(sb, reviewed, a.confirm or "")
    except ValueError as exc:
        print(str(exc))
        return 2
    target = Path(a.authorization)
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(json.dumps(token, indent=2)+"\n", encoding="utf-8")
    print("START explicitly authorized for the unchanged script and engine. "
          "No video, audio, workflow or publication was started.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
