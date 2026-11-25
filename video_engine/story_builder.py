"""Convierte un guion de la biblioteca (library/<case_id>/script.json) en storyboard v1.3 a partir de un plan visual.

El plan (library/<case_id>/plan.json, lo escribe Claude) decide por cada frase el tipo de plano y la puesta en escena:
{
  "episode_id": "2026-11-19-<case_id>-01-en",
  "music": "auto" | uno de los 10 estilos,
  "persons": [...], "cast": [...],          # opcional: personas con nombre y su representación
  "shots": {"s01": {"shot_type": "reconstruction_3d", "setting": "...", "lighting": "...", "camera": "...",
                    "figures": [...], "props": [...], "visual_prompt": "...", "lower_third": "..."},
            "s03": {"shot_type": "evidence_board", "board": {...}}}
}
Las frases sin entrada en "shots" son reconstrucciones con el visual_hint del guion. El director visual compone
después cada lugar a partir de esos textos.
"""
from __future__ import annotations

import json
from copy import deepcopy
from pathlib import Path

LOOK = "2D illustrated investigative documentary, hand-inked paper grain"
NEGATIVE = "photorealism, gore, recognizable faces, logos, watermarks, readable fake documents"
PROMPT_PREFIX = "Illustrated 2D vector artwork, vertical frame, muted ink-and-paper palette. "


def planning_context(script: dict) -> dict:
    """Live authoring inventory, no API calls or rendering.
    The writer sees resources before writing the visual plan, not after TTS.
    """
    from .murder_case_sets import RECIPE_SPECS
    from .scene_director import FLOOR_TYPES, TOP_TYPES, WALL_TYPES
    from .actor_director import ACTOR_ACTIONS, PAIR_ACTIONS, VEHICLE_ACTIONS
    from .animation_director import ACTION_SOUND
    from .narration_visual_lock import ACTION_FUNCTIONS
    from .shot_pacing import COORDINATED_ACTION_SECONDS
    from .sound_design import EVENTS
    verified_ids = {s.get("source_id") for s in script.get("sources", [])
                    if str(s.get("url") or "").startswith("https://")}
    claims = {c["claim_id"]: c for c in script.get("claims", [])
              if c.get("status") == "verified_fact"
              and verified_ids.intersection(c.get("source_ids") or [])}
    return {
        "case": script.get("case"),
        "authoring": [
            "Default cinematic_fear: triple hook in the first 1–2 sentences, context → disturbing anomaly → truthful snapback. A What if… question must be explicitly hypothetical, never passed off as historical fact. Start with a concrete visible subject/action. No channel intro or generic teaser.",
            "Target 85–90% physical reconstruction; zero standalone evidence cards is acceptable. Turn facts into physical props, people and actions wherever possible. For each ~2s composition, select a real subject, action, reaction where supported, ambient motion and a camera move.",
            "One new consequential idea per visual beat. Explain context only when necessary to understand the clue.",
            "Frame zero shows the specific hook subject, not a generic establishing shot. Develop a second meaningful visual beat within the first 2.5 seconds. Compose a new view about every two seconds within a shot, following the verified clause or physical clue.",
            "Use simultaneous meaningful action, gaze, posture, relevant prop motion, ambient detail and perspective depth. Keep the cast and contact point readable. Do not manufacture events or animate solely to reach a metric.",
            "Consider three concise title angles: the verified anomaly, the unexpected discovery, and the unresolved contradiction. Choose the most compelling truthful angle. End on a specific physical image or documented uncertainty that recalls the opening; no CTA.",
            "Use a documented contradiction, discovery or changed understanding rather than an invented twist. Finish with the actual outcome or a specific documented uncertainty.",
            "Write natural English narration. Prefer concrete verbs and nouns; remove filler, not verified details. Aim for 3 spoken words per second across the finished video, with time for intelligible evidence and natural pauses. This is a creative planning target, not a rejection threshold.",
            "For each sentence choose a visible subject and verbatim trigger. Use a real actor_action anchor or the existing evidence modules. No invented dialogue, guilt, injuries or case-specific attack choreography.",
            "If the required resource is not in this inventory, retain its requirement for preproduction; never substitute idle movement. Do not call paid APIs.",
        ],
        "sentences": [{"scene_id": f"s{i:02d}", "text": sen["text"],
                       "verified_claims": [claims[c] for c in sen.get("claim_ids", []) if c in claims]}
                      for i,sen in enumerate(script["sentences"],1)],
        "recipes": {name: {"kind": spec.get("kind"),
                            "items": [it["type"] for it in spec.get("items", [])]}
                    for name,spec in RECIPE_SPECS.items()},
        "props": {"floor": FLOOR_TYPES, "tabletop": TOP_TYPES, "wall": WALL_TYPES},
        "actor_actions": [{"id": action, "actors": 2 if action in PAIR_ACTIONS else 1,
                           "needs_existing_vehicle": action in VEHICLE_ACTIONS,
                           "natural_duration_s": COORDINATED_ACTION_SECONDS.get(action)}
                          for action in ACTOR_ACTIONS
                          if action in set().union(*ACTION_FUNCTIONS.values())],
        "stationary_transport_only": ["train_carriage","city_bus"],
        "sound_library": sorted(EVENTS),
        "direct_action_sounds": {key: value[0] for key,value in ACTION_SOUND.items()},
    }


def _bind_spoken_actions(scene: dict, sentence: dict, sp: dict, verified: set) -> None:
    """Compile the already authored spoken anchors into real rig requests.

    One explicit action can be bound without a second redundant author entry.
    Multiple or missing resources stay requested; existing preflight handles
    them. Do not invent a gesture, cast member or evidence claim.
    """
    if scene.get("shot_type") != "reconstruction_3d":
        return
    from .actor_director import REACTION_ACTIONS, PAIR_ACTIONS, VEHICLE_ACTIONS
    from .narration_visual_lock import ACTION_PHRASES
    import re
    lock = scene.get("narration_visual_lock") or {}
    refs = []
    for beat in lock.get("beats") or []:
        if not isinstance(beat, dict):
            continue
        for anchor in beat.get("anchors") or []:
            if isinstance(anchor, dict) and anchor.get("kind") == "actor_action" and isinstance(anchor.get("id"), str):
                refs.append(anchor)
    requested = list((scene.get("visual_requirements") or {}).get("actions") or [])
    for anchor in refs:
        if anchor["id"] not in requested:
            requested.append(anchor["id"])
    for instruction in (sp.get("visual_action"), sp.get("actor_action")):
        if isinstance(instruction, dict) and isinstance(instruction.get("type"), str) and instruction["type"] not in requested:
            requested.append(instruction["type"])
    if requested:
        req = scene.setdefault("visual_requirements", {})
        req["actions"] = requested
        # Evidence linkage may already be explicit; keep it intact.
        if refs and "evidence_claim_ids" not in req:
            req["evidence_claim_ids"] = sorted({a["claim_id"] for a in refs
                if a.get("claim_id") in verified and a["claim_id"] in (sentence.get("claim_ids") or [])})
    st = scene["staging"]
    if st.get("visual_action") or len(refs) != 1:
        return
    anchor = refs[0]
    typ, claim, trigger = anchor["id"], anchor.get("claim_id"), anchor.get("trigger")
    directly_bindable = REACTION_ACTIONS + PAIR_ACTIONS + VEHICLE_ACTIONS + ("actor_write","actor_walk","actor_read","actor_phone","actor_examine","actor_take","actor_point","actor_look","actor_door","actor_window")
    if (typ in directly_bindable and claim in verified and claim in (sentence.get("claim_ids") or [])
            and isinstance(trigger,str) and trigger.strip() and trigger.lower() in sentence["text"].lower()
            and re.search(ACTION_PHRASES.get(typ, r"(?!)"), sentence["text"], re.I)):
        st["visual_action"] = {"type":typ,"claim_id":claim,"trigger":trigger,"source_checked":True}


def build(script: dict, plan: dict) -> dict:
    checked = (script.get("case") or {}).get("judicial_status_checked_at", "")
    sources = []
    for s in script.get("sources", []):
        sources.append({"source_id": s["source_id"], "type": "government" if ".gov" in s.get("url", "") else s.get("type", "news"),
                        "primary": s.get("type") == "primary" or bool(s.get("primary")), "publisher": s.get("publisher") or s.get("title"),
                        "title": s.get("title"), "url": s["url"], "accessed_at": s.get("accessed_at") or checked,
                        "independence_group": s.get("independence_group", s["source_id"])})
    claims = [{"claim_id": c["claim_id"], "text": c["text"], "status": c.get("status", "unverified"),
               "impact": c.get("impact", "medium"), "source_ids": c.get("source_ids", [])} for c in script.get("claims", [])]
    sentences = script["sentences"]
    # New cinematic stories use the actual native stickman pipeline by default.
    plan = {**plan, "render_style": plan.get("render_style", "stickman_2d")}
    shots = plan.get("shots", {})
    segments, scenes = [], []
    source_ids = {s["source_id"] for s in sources if str(s.get("url") or "").startswith("https://")}
    verified = {c["claim_id"] for c in claims if c["status"] == "verified_fact"
                and source_ids.intersection(c["source_ids"])}
    for i, sen in enumerate(sentences, start=1):
        sid = f"s{i:02d}"
        segments.append({"scene_id": sid, "text": sen["text"], "claim_ids": sen.get("claim_ids") or []})
        sp = shots.get(sid, {})
        shot = sp.get("shot_type", "reconstruction_3d")
        hint = sp.get("visual_prompt") or sen.get("visual_hint") or ""
        scene = {"scene_id": sid, "order": i, "duration_s": 4, "required": True, "shot_type": shot,
                 "character_action": sp.get("action", "Slow editorial camera over a non-graphic historical illustration"),
                 "visual_prompt": PROMPT_PREFIX + hint,
                 "evidence_basis": {"claim_ids": sen.get("claim_ids") or [], "reconstruction_type": "illustrative"},
                 "label": "Illustration", "lower_third": sp.get("lower_third"),
                 "camera": {"shot": "medium" if shot == "reconstruction_3d" else "insert",
                            "movement": sp.get("camera", "dolly_in") if shot == "reconstruction_3d" else "push_in"},
                 "environment": {"location": sp.get("setting", "insert") if shot == "reconstruction_3d" else "insert",
                                 **({"lighting": sp.get("lighting", "lamp")} if shot == "reconstruction_3d" else {})}}
        if shot == "reconstruction_3d":
            scene["staging"] = {"setting": sp.get("setting", "interior_night"), "camera": sp.get("camera", "dolly_in"),
                                "lighting": sp.get("lighting", "lamp"), "figures": sp.get("figures", []),
                                "props": sp.get("props", [])}
            # A storyboard plan can select a verified, reusable 2D set without
            # relying on an AI to invent period furniture each episode.
            # The recipe's geometry is locked; only claim-linked editorial
            # instructions may add specific actions or evidence objects.
            selected_recipe = sp.get("recipe") or (sp.get("visual_requirements") or {}).get("recipe")
            if selected_recipe:
                from .murder_case_sets import recipe_spec
                scene["staging"].update({
                    "setting": "generated", "spec_locked": True,
                    "spec": recipe_spec(selected_recipe), "recipe_id": selected_recipe,
                })
                scene["environment"]["location"] = sp.get("setting") or selected_recipe
            # The research plan must reach the *real* actor director.
            # Without these pass-throughs, the action and continuity were
            # silently discarded and the renderer chose generic motion.
            req = sp.get("visual_requirements") or {}
            authored = sp.get("actor_action")
            if (isinstance(authored, dict) and
                    authored.get("type") in (req.get("actions") or []) and
                    sp.get("figures") and
                    (set(req.get("evidence_claim_ids") or [])
                     & set(sen.get("claim_ids") or []))):
                scene["staging"]["actor_action"] = dict(authored)
            continuity = sp.get("continuity_id")
            if isinstance(continuity, str) and continuity.strip():
                scene["staging"]["continuity_id"] = continuity.strip()
            claim_ids = set(sen.get("claim_ids") or [])
            explicit = sp.get("visual_action")
            if (isinstance(explicit, dict) and explicit.get("claim_id") in claim_ids
                    and explicit.get("claim_id") in verified
                    and (explicit.get("type") in ("rotary_dial", "cipher_reveal", "evidence_seal")
                         or (plan.get("render_style") == "stickman_2d"
                             and isinstance(explicit.get("type"), str)))
                    and isinstance(explicit.get("trigger"), str)
                    and explicit.get("trigger").strip()):
                scene["staging"]["visual_action"] = {
                    "type": explicit["type"], "claim_id": explicit["claim_id"],
                    "trigger": explicit["trigger"], "source_checked": True,
                }
        else:
            scene["board"] = sp.get("board", {})
            # v2 receives explicit objectives and claim-linked nodes.
            # The director independently verifies provenance at render time.
            if isinstance(sp.get("narrative_evidence"), dict):
                scene["narrative_evidence"] = sp["narrative_evidence"]
        # Preserve the researched emotional/semantic reason for every shot.
        # A pan or zoom alone is not a new visual storytelling beat.
        if isinstance(sp.get("pacing"), dict):
            scene["pacing"] = deepcopy(sp["pacing"])
        if isinstance(sp.get("beat"), str) and sp["beat"].strip():
            scene["beat"] = sp["beat"]
        if isinstance(sp.get("visual_story"), dict):
            scene["visual_story"] = dict(sp["visual_story"])
        # The planning model must supply exact sentence-to-render anchors.
        # Never invent this mapping from case keywords or generic set choices.
        if isinstance(sp.get("narration_visual_lock"), dict):
            scene["narration_visual_lock"] = dict(sp["narration_visual_lock"])
        # Research and shot planning specify the actual material that must be
        # visible. A description alone never implies that a rig or object exists.
        if isinstance(sp.get("visual_requirements"), dict):
            scene["visual_requirements"] = dict(sp["visual_requirements"])
            if plan.get("render_style") == "stickman_2d" and shot == "reconstruction_3d":
                # Preserve authored intent even when the rig is not available.
                # The existing asset contract reports the missing resource before TTS.
                actions = list(scene["visual_requirements"].get("actions") or [])
                for instruction in (sp.get("visual_action"), sp.get("actor_action")):
                    if isinstance(instruction, dict) and isinstance(instruction.get("type"), str):
                        if instruction["type"] not in actions:
                            actions.append(instruction["type"])
                scene["visual_requirements"]["actions"] = actions
        if plan.get("render_style") == "stickman_2d":
            _bind_spoken_actions(scene, sen, sp, verified)
        scenes.append(scene)
    case = dict(script["case"])
    case.setdefault("case_id", script["case_id"])
    case.setdefault("title", script.get("title"))
    words = sum(len(s["text"].split()) for s in sentences)
    return {
        "schema_version": "1.3.0", "content_profile": "true_crime", "episode_id": plan["episode_id"],
        "language": "en-US", "target_duration_s": max(30, min(120, round(words / 3.0))), "aspect_ratio": "9:16",
        "case": case, "persons": plan.get("persons", []), "sources": sources, "claims": claims,
        "cast": plan.get("cast", script.get("cast", [])),
        "style": {"look": LOOK, "render_style": plan.get("render_style", "ai_illustrated"), "music": plan.get("music", "auto"),
                  "violence_level": "none", "global_negative": NEGATIVE,
                  **({"stickman_profile": plan.get("stickman_profile", "crime_noir")} if plan.get("render_style") == "stickman_2d" else {})},
        "narration": {"full_text": " ".join(s["text"] for s in sentences), "segments": segments},
        "scenes": scenes,
        "audio": {"use_clip_ambient": False, "ambient_library_tags": [], "music": {"enabled": False, "track_id": None, "license_ref": None}},
        "subtitles": {"enabled": True, "position": "lower_safe", "max_chars_per_line": 19},
        "budget": {"currency": "USD", "max_total": 0.5, "max_attempts_per_scene": 2},
        "provider_preferences": {"video": ["render3d"], "resolution": "720p"},
        "disclosure": {"synthetic_visuals": True, "sources_in_description": True,
                       "reconstruction_note": "Illustrated dramatization of documented events, not documentary footage; "
                                              "locations, props, and people may be symbolic."},
        "editorial_flags": {"minor_victim_reviewed": bool(plan.get("minor_victim_reviewed", False)),
                            "narrative_format": plan.get("narrative_format", "cinematic_fear")},
        "provenance": {"created_by": "claude", "script_by": "chatgpt", "library_case": script["case_id"],
                       "asset_preflight_required": True,
                       "narration_visual_lock_required": True,
                       "visual_story_direction_required": plan.get("direction_contract_version") == 2,
                       "reveal_timing_required": plan.get("reveal_contract_version") == 1,
                       "editorial_review": "library script verified by ChatGPT; storyboard by Claude"},
        "timing": "audio_led",
    }


def main() -> None:
    import argparse
    ap = argparse.ArgumentParser()
    ap.add_argument("case_dir")
    ap.add_argument("--out")
    ap.add_argument("--planning-context", action="store_true", help="Print live script/rig inventory before authoring plan.json")
    a = ap.parse_args()
    d = Path(a.case_dir)
    script = json.loads((d / "script.json").read_text())
    if a.planning_context:
        print(json.dumps(planning_context(script), ensure_ascii=False, indent=2))
        return
    if not a.out:
        ap.error("--out is required to build a storyboard")
    sb = build(script, json.loads((d / "plan.json").read_text()))
    # A researched script is not a finished visual production. Finish and
    # audit the actual scenes BEFORE submitting them to video rendering.
    from .production_contract import prepare
    sb, report = prepare(sb)
    from .visual_progression import audit as audit_visual_progression
    report["episode_visual_progression"] = audit_visual_progression(sb)
    report["blocking"].extend(report["episode_visual_progression"]["blocking"])
    from .semantic_story import direct as direct_story
    sb, report["semantic_story_direction"] = direct_story(sb)
    report["blocking"].extend(report["semantic_story_direction"]["blocking"])
    from .reveal_timing import preflight as preflight_reveals
    report["timed_reveal_direction"] = preflight_reveals(sb)
    report["blocking"].extend(report["timed_reveal_direction"]["blocking"])
    Path(a.out).write_text(json.dumps(sb, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    Path(a.out + ".preproduction.json").write_text(
        json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    if report["blocking"]:
        missing = "; ".join(f"{x['scene_id']} {x['code']}: {x['detail']}"
                            for x in report["blocking"])
        raise SystemExit("Visual preproduction incomplete (no render): " + missing)
    print(a.out)


if __name__ == "__main__":
    main()
