"""Orquestador: storyboard JSON → MP4 1080×1920 + manifest.json.

Uso:
  python -m video_engine.generator <storyboard.json> [--provider mock|veo-3.1-lite] [--max-budget 3]
                                   [--runs-dir runs] [--no-whisper] [--allow-voice-fallback]
                                   [--plan-only]
"""
from __future__ import annotations

import argparse
import json
import os
import sys
import time
from pathlib import Path

from .budget import Budget, BudgetExceeded
from .config import load_config
from .editor import concat_directed, final_mix, normalize_clip
from .log import RunLogger, write_job_summary
from .planner import build_plan
from .providers import get_provider
from .providers.base import PolicyRejected, ProviderError, VideoJob
from .quality_check import check_clip, check_final
from .references import ReferenceBuilder, extract_last_frame
from .state import RunState

from .validate import StoryboardError, load_storyboard, validate_storyboard
from .narration import build_narration

AMBIENT_VOLUME = 0.6
REVIEWABLE_CHOREOGRAPHY = frozenset({
    "CHOREO_NO_READING_HOLD",
    "CHOREO_OVERLAP",
    "CHOREO_GESTURE_DESYNC",
    "CHOREO_CAMERA_CONFLICT",
    "CHOREO_NO_FOCUS",
    "CHOREO_CAMERA_KEYS",
})


def build_prompt(sb: dict, scene: dict) -> str:
    ch, style = sb.get("character") or {"visual_description": "", "design_lock": []}, sb.get("style", {})
    env = scene["environment"]
    parts = [
        scene["visual_prompt"],
        f"Action: {scene['character_action']}.",
        f"Camera: {scene['camera']['shot']}, {scene['camera']['movement']}"
        + (f", {scene['camera']['lens_mm']}mm lens." if scene["camera"].get("lens_mm") else "."),
        f"Setting: {env['location']}" + "".join(f", {env[k]}" for k in ("time_of_day", "weather", "lighting") if env.get(k)) + ".",
        f"Character design (must stay identical): {ch['visual_description']}" if ch.get("visual_description") else "",
    ]
    if ch.get("design_lock"):
        parts.append("Locked traits: " + ", ".join(ch["design_lock"]) + ".")
    if style.get("look"):
        parts.append(f"Style: {style['look']}" + (f", {style['color_grade']} grade." if style.get("color_grade") else "."))
    if scene.get("ambient_sound"):
        parts.append(f"Ambient sound only, no music, no voice: {scene['ambient_sound']}.")
    return " ".join(parts)


def negative_prompt(sb: dict) -> str:
    items = [sb.get("style", {}).get("global_negative", ""), ", ".join((sb.get("character") or {}).get("avoid", []))]
    return ", ".join(x for x in items if x)


def _mood(sb: dict) -> str:
    try:
        from .music import pick_mood
        return pick_mood(sb)
    except Exception:  # noqa: BLE001
        return "dread"


def generate_scenes(sb, plan, provider, state, budget, refs, run_dir, log, max_attempts, cfg) -> None:
    scenes_by_id = {s["scene_id"]: s for s in sb["scenes"]}
    order = [sp for sp in plan.scenes]
    canonical = None
    poll_interval = cfg["providers"].get(provider.name, {}).get("poll_interval_s", 2)
    timeout = cfg["providers"].get(provider.name, {}).get("timeout_s", 600)
    inflight: dict[str, tuple[str, float]] = {}

    def ready(sp) -> bool:
        st = state.scene(sp.scene_id)["status"]
        if st in ("passed", "policy_rejected") or sp.scene_id in inflight:
            return False
        if st == "failed" and state.scene(sp.scene_id)["attempts"] >= max_attempts:
            return False
        if sp.use_previous_last_frame:
            prev = order[order.index(sp) - 1]
            return state.scene(prev.scene_id)["status"] == "passed"
        return True

    def submit(sp) -> None:
        nonlocal canonical
        sc = state.scene(sp.scene_id)
        scene = scenes_by_id[sp.scene_id]
        attempt = sc["attempts"] + 1
        first = None
        if sp.use_previous_last_frame:
            prev = order[order.index(sp) - 1]
            first = extract_last_frame(Path(state.scene(prev.scene_id)["clip"]), run_dir / "refs" / f"{sp.scene_id}_from_prev.png")
        elif sp.needs_first_frame_image:
            if canonical is None:
                canonical = refs.canonical(sb)
            first = refs.first_frame(sb, scene, canonical)
        elif (scene.get("first_frame") or {}).get("mode") == "reference":
            first = Path(scene["first_frame"]["uri"])
        last = None
        if (scene.get("last_frame") or {}).get("mode") == "reference":
            last = Path(scene["last_frame"]["uri"])
        cost = provider.estimate_cost(sp.duration_s, plan.resolution)
        budget.reserve(cost, f"escena {sp.scene_id} intento {attempt}")
        job = VideoJob(scene_id=sp.scene_id, prompt=build_prompt(sb, scene), duration_s=sp.duration_s,
                       resolution=plan.resolution, negative_prompt=negative_prompt(sb),
                       first_frame=first, last_frame=last, attempt=attempt,
                       extra={"scene": scene, "cast": sb.get("cast", []),
                              "render_style": sb.get("style", {}).get("render_style", "stylized_3d"),
                              "stickman_profile": sb.get("style", {}).get("stickman_profile", "clean"),
                              "mood": _mood(sb)})
        try:
            op = provider.submit(job)
        except PolicyRejected as err:
            budget.spent -= cost  # el envío no llegó a generarse
            state.update_scene(sp.scene_id, status="policy_rejected", attempts=attempt, errors=sc["errors"] + [str(err)[:300]])
            log.log("scene_policy_rejected", scene=sp.scene_id, error=str(err)[:300])
            return
        except ProviderError as err:
            budget.spent -= cost
            state.update_scene(sp.scene_id, status="failed", attempts=attempt, errors=sc["errors"] + [str(err)[:300]])
            log.log("scene_submit_failed", scene=sp.scene_id, attempt=attempt, error=str(err)[:300])
            return
        state.add_spend(sp.scene_id, cost)
        state.update_scene(sp.scene_id, status="submitted", attempts=attempt, operation=op)
        inflight[sp.scene_id] = (op, time.time())
        log.log("scene_submitted", scene=sp.scene_id, attempt=attempt, operation=op, cost_usd=cost)

    # Reanudar operaciones que quedaron enviadas en una ejecución anterior
    for sp in order:
        sc = state.scene(sp.scene_id)
        if sc["status"] == "submitted" and sc.get("operation"):
            inflight[sp.scene_id] = (sc["operation"], time.time())

    while True:
        for sp in order:
            if ready(sp):
                try:
                    submit(sp)
                except BudgetExceeded as err:
                    log.log("budget_exceeded", scene=sp.scene_id, error=str(err))
                    state.update_scene(sp.scene_id, status="failed", errors=state.scene(sp.scene_id)["errors"] + [str(err)])
                    state.scene(sp.scene_id)["attempts"] = max_attempts
                    state.save()
        if not inflight:
            break
        for sid, (op, started) in list(inflight.items()):
            sc = state.scene(sid)
            try:
                res = provider.poll(op)
            except ProviderError as err:
                log.log("scene_poll_error", scene=sid, error=str(err)[:300])
                continue
            if not res.done:
                if time.time() - started > timeout:
                    del inflight[sid]
                    state.update_scene(sid, status="failed", errors=sc["errors"] + ["timeout"])
                    log.log("scene_timeout", scene=sid)
                continue
            del inflight[sid]
            if res.error:
                status = "policy_rejected" if res.policy_rejected else "failed"
                state.update_scene(sid, status=status, errors=sc["errors"] + [res.error])
                log.log("scene_failed", scene=sid, policy=res.policy_rejected, error=res.error[:300])
                continue
            dest = run_dir / "clips" / f"{sid}_try{sc['attempts']}.mp4"
            try:
                provider.download(res, dest)
            except ProviderError as err:
                state.update_scene(sid, status="failed", errors=sc["errors"] + [f"descarga: {err}"])
                continue
            planned = next(p.duration_s for p in order if p.scene_id == sid)  # duración generada
            shot = scenes_by_id[sid].get("shot_type", "reconstruction_3d")
            qa = check_clip(dest, planned, strict_motion=shot != "title_card", allow_black=shot == "title_card")
            if qa["passed"]:
                state.update_scene(sid, status="passed", clip=str(dest), qa=qa)
                log.log("scene_passed", scene=sid, attempt=sc["attempts"])
            else:
                state.update_scene(sid, status="failed", clip=str(dest), qa=qa, errors=sc["errors"] + ["QA técnico"])
                log.log("scene_qa_failed", scene=sid, qa=qa)
        time.sleep(poll_interval)


SEGMENT_LEAD_S = 0.12   # ritmo: menos aire entre frases (avg watch 3–7 s en la 1.ª tanda)
SEGMENT_TAIL_S = 0.30
MIN_SHOT_S = 2.2


def audio_led_timing(sb, plan, cfg, run_dir, allow_fallback, log, state, manifest) -> None:
    """Guion primero: se sintetiza la narración y cada escena dura lo que dura su frase.

    Escenas sin segmento (p. ej. un rótulo final mudo) conservan su duración.
    """
    from .narration import _single_call_segments, measured_cue_holds
    from .voice import audio_duration

    segs = sb["narration"]["segments"]
    by_scene: dict[str, list] = {}
    for seg in segs:
        by_scene.setdefault(seg["scene_id"], []).append(seg)
    ordered = [seg for sp in plan.scenes for seg in by_scene.get(sp.scene_id, [])]
    work = Path(run_dir) / "work"
    work.mkdir(parents=True, exist_ok=True)
    files, used, method = _single_call_segments(sb, cfg, work, ordered, allow_fallback, log,
                                                state.data["stages"].get("voice", {}))
    engines = [used] * len(files)
    state.mark_stage("voice", mode="segments", engines=engines, single_call=True, cut=method)
    rows = json.loads((work / "words.json").read_text(encoding="utf-8"))
    cue_holds, _ = measured_cue_holds(sb, rows)
    durs = [audio_duration(f) for f in files]
    from .shot_pacing import choose_shot_pace
    scenes_by_id = {s["scene_id"]: s for s in sb["scenes"]}
    k = 0
    decisions = []
    for sp in plan.scenes:
        n = len(by_scene.get(sp.scene_id, []))
        speech_durations = durs[k:k + n]
        k += n
        pace = choose_shot_pace(sb, scenes_by_id[sp.scene_id], speech_durations,
                                cue_floor_s=cue_holds.get(sp.scene_id, 0.0))
        # Flexible procedural provider: each scene's true duration is
        # whatever is needed to speak AND read, not a 6s fixed cut.
        sp.duration_s = pace.duration_s
        sp.timeline_s = pace.duration_s
        decisions.append(pace.to_dict())
    plan.video_seconds = round(sum(sp.timeline_s for sp in plan.scenes), 2)
    limit = float(cfg.get("output", {}).get("max_duration_s") or 120.0)
    if plan.video_seconds > limit + 1e-7:
        raise RuntimeError(
            f"SHOT_PACING_EXCEEDS_TOTAL: {plan.video_seconds:.2f}s exceeds "
            f"technical maximum {limit:.0f}s; split into coherent episodes rather than speed up "
            "the voice or remove essential reading time")
    manifest["timing"] = {"mode": "audio_led", "voice": used,
                          "alignment_method": method,
                          "policy": "adaptive_speech_and_visual_readability",
                          "decisions": decisions,
                          "scenes": {sp.scene_id: sp.timeline_s for sp in plan.scenes},
                          "total_s": plan.video_seconds}
    log.log("audio_led_timing", **manifest["timing"])


def run(storyboard_path: str, provider_name: str | None, runs_dir: str, max_budget: float | None,
        use_whisper: bool, allow_voice_fallback: bool, plan_only: bool,
        start_authorization: str | None = None) -> dict:
    cfg = load_config()
    sb = load_storyboard(storyboard_path)
    cfg["subtitles"]["language"] = sb.get("language", "en-US").split("-")[0]
    run_dir = Path(runs_dir) / sb["episode_id"]
    log = RunLogger(run_dir)
    out_dir = run_dir / "output"
    # Persist exact engine identity in the existing manifest. The published
    # SHA is the GitHub workflow checkout commit; never manufacture a value
    # when a local runner has no reliable repository commit.
    manifest = {"schema_version": "1.0.0", "episode_id": sb["episode_id"], "status": "failed",
                "ready_for_publish": False, "warnings": [], "scenes": [], "qa": {}, "disclosure": {"synthetic_media": True},
                "case": {"case_id": (sb.get("case") or {}).get("case_id"),
                         "title": (sb.get("case") or {}).get("title")},
                "engine": {"version": "orynax-narrative-evidence-v2.1",
                           "commit": os.environ.get("GITHUB_SHA") or os.environ.get("ORYNAX_ENGINE_COMMIT"),
                           "render_style": (sb.get("style") or {}).get("render_style"),
                           "visual_variant": (sb.get("style") or {}).get("look"),
                           "stickman_profile": ((sb.get("style") or {}).get("stickman_profile", "clean")
                                                if (sb.get("style") or {}).get("render_style") == "stickman_2d" else None),
                           "scene_types": [sc.get("shot_type") for sc in sb.get("scenes") or []],
                           "narrative_modules": []},
                "experiment": sb.get("experiment") if isinstance(sb.get("experiment"), dict) else None,
                "target_duration_s": sb.get("target_duration_s")}

    def finish(status: str) -> dict:
        manifest["status"] = status
        out_dir.mkdir(parents=True, exist_ok=True)
        (out_dir / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")
        write_job_summary(summary_markdown(manifest))
        log.log("finished", status=status, ready=manifest["ready_for_publish"])
        return manifest

    # New owner policy: default on, including legacy storyboards with an
    # obsolete disabled flag. The engine config is the single output switch.
    burn_captions = bool(cfg.get("output", {}).get("burn_subtitles", True))
    manifest["subtitles_policy"] = {
        "video_overlay": "enabled" if burn_captions else "forbidden",
        "burned": False, "viewer_choice": "embedded" if burn_captions else "platform_closed_captions",
        "sidecar_only": False, "generated": False,
    }

    try:
        manifest["warnings"] += validate_storyboard(sb)
    except StoryboardError as err:
        manifest["errors"] = err.errors
        log.log("storyboard_invalid", errors=err.errors)
        return finish("invalid")

    # NON-NEGOTIABLE START GATE: the owner must first finish the script,
    # inspect all scene assets/sounds in a zero-credit report and authorize
    # that exact storyboard AND the unchanged engine. No start based on a
    # completed narrative, a green visual test or an old preview alone.
    if sb.get("content_profile")=="fictional_simulation":
        manifest["disclosure"].update({"fictional":True,"reconstruction_note":(sb.get("fiction") or {}).get("disclosure")})
    from .preproduction_gate import requires_check, validate_launch
    requested_provider = (provider_name or
                          (sb.get("provider_preferences") or {}).get("video", ["mock"])[0])
    if requires_check(sb, requested_provider, plan_only):
        permit = validate_launch(sb, start_authorization)
        manifest["preproduction_start"] = permit
        if not permit["approved"]:
            manifest["errors"] = permit["errors"]
            log.log("preproduction_start_blocked", errors=permit["errors"])
            return finish("review_required")
        # No legacy opt-out: even an old storyboard now enters all strict
        # asset, source, evidence, physics and sound validations after START.
        sb.setdefault("provenance", {})["asset_preflight_required"] = True
        if sb.get("content_profile") == "true_crime":
            sb["provenance"]["narration_visual_lock_required"] = True

    # Complete production readiness: art, source claims, cast, geometry,
    # action rigs, audio and any forbidden catalog fallback before paid work.
    if (sb.get("provenance") or {}).get("asset_preflight_required"):
        from .production_readiness import run as readiness_run
        sb, production_readiness = readiness_run(sb)
        manifest["production_readiness"] = production_readiness
        if production_readiness["blocking"]:
            manifest["errors"] = [
                f"{x.get('code')}: {x.get('scene_id','?')}: {x.get('detail')}"
                for x in production_readiness["blocking"]
            ]
            log.log("full_production_readiness_block", errors=manifest["errors"])
            return finish("invalid")

    # Research-to-production contract: enrich only researched, non-incriminating
    # scenery. A missing model, subject, physical action or background is an
    # actionable failure BEFORE Gemini, Remotion or GitHub runner minutes are spent.
    from .production_contract import prepare as prepare_assets
    sb, asset_report = prepare_assets(sb)
    manifest["asset_preproduction"] = asset_report
    if asset_report["blocking"]:
        manifest["errors"] = [
            f"{item['code']}: {item['scene_id']}: {item['detail']}"
            for item in asset_report["blocking"]
        ]
        log.log("asset_preproduction_block", errors=manifest["errors"])
        return finish("invalid")
    for note in asset_report["review"]:
        manifest["warnings"].append(
            f"{note['code']} {note['scene_id']}: {note['detail']}")
    log.log("asset_preproduction_pass", scenes=len(asset_report["scenes"]),
            required=asset_report["required"])

    # A shot must show a real, source-anchored subject that serves its own
    # storytelling purpose. Pass verified physical prop focus to compositor;
    # reject meaninglessly recycled scenes independently of camera pattern.
    from .semantic_story import direct as direct_story
    sb, semantic_direction = direct_story(sb)
    manifest["semantic_story_direction"] = semantic_direction
    if semantic_direction["blocking"] and not plan_only:
        manifest["errors"] = [
            f"{x['code']}: {x['scene_id']}: {x['detail']}"
            for x in semantic_direction["blocking"]
        ]
        log.log("semantic_story_direction_block", errors=manifest["errors"])
        return finish("review_required")
    for x in semantic_direction["review"]:
        manifest["warnings"].append(
            f"{x['code']} {x['scene_id']}: {x['detail']}")

    # Word-timed reveal *intent* is checked before any TTS or video budget.
    # Only an existing, physically drawable item with a verified local claim
    # can receive a camera attention shift.
    from .reveal_timing import preflight as reveal_preflight
    reveal_pre = reveal_preflight(sb)
    manifest["reveal_preproduction"] = reveal_pre
    if reveal_pre["blocking"]:
        manifest["errors"] = [
            f"{x['code']}: {x['scene_id']}: {x['detail']}"
            for x in reveal_pre["blocking"]]
        log.log("reveal_preproduction_block", errors=manifest["errors"])
        return finish("review_required")

    # Entire-episode visual narrative gate: no three identical pictures
    # in a row, even if each scene passes its isolated geometry audit.
    # Runs before voice, paid AI assets and Remotion.
    from .visual_progression import audit as audit_visual_progression
    progression = audit_visual_progression(sb)
    manifest["visual_progression"] = progression
    if progression["blocking"] and not plan_only:
        manifest["errors"] = [
            f"{item['code']}: {item['scene_id']}: {item['detail']}"
            for item in progression["blocking"]
        ]
        log.log("visual_progression_block", errors=manifest["errors"])
        return finish("review_required")
    for finding in progression["review"]:
        manifest["warnings"].append(
            f"{finding['code']} {finding['scene_id']}: {finding['detail']}")

    # v2 evidence is mandatory fact-first: validate now, before image, voice,
    # storyboard replacement or render can spend credits. An invalid scene
    # cannot fall back to a generic red-string board or blank card.
    from .evidence_narrative_design import compile_render_payload
    narrative_failures = []
    for sc in sb.get("scenes") or []:
        if sc.get("narrative_evidence") is not None:
            prepared = compile_render_payload(sb, sc)
            if not prepared.get("render_ready"):
                narrative_failures.append(
                    f"{sc.get('scene_id')}: {prepared.get('reason') or prepared.get('status')}")
    if narrative_failures:
        manifest["errors"] = [f"Narrative evidence v2: {line}" for line in narrative_failures]
        log.log("narrative_evidence_invalid", errors=manifest["errors"])
        return finish("invalid")

    # Narrative retention gate runs before visual-director LLM calls, voice,
    # reference images and all video generation. Review notices are editorial
    # evidence, not instructions to add artificial camera or SFX activity.
    from .retention import story_director
    narrative_check = story_director(sb)
    manifest["narrative_qa"] = narrative_check
    manifest["engine"]["hook_type"] = narrative_check.get("hook_type")
    if narrative_check["blocking"]:
        manifest["errors"] = [
            f"{x['code']}: {x['scene_id'] or 'episode'}: {x['detail']}"
            for x in narrative_check["blocking"]
        ]
        log.log("narrative_preflight_block", errors=manifest["errors"])
        return finish("invalid")
    for note in narrative_check["review"]:
        manifest["warnings"].append(
            f"{note['code']} {note['scene_id'] or 'episode'}: {note['detail']}")

    # decorados detallados con personaje (Actor 2D): se fijan antes del director visual para que no los recomponga
    from . import animation_director as _ad, av3 as _av3
    if _ad.enabled(cfg) and _av3.enabled(cfg):
        from .actor_director import assign_sets
        manifest["actor_sets"] = assign_sets(sb)
    # director visual: el sistema compone cada lugar a partir del guion (1 llamada de texto, cupo gratuito)
    if cfg.get("visual_director", {}).get("enabled", True) and (provider_name or sb.get("provider_preferences", {}).get("video", ["mock"])[0]) != "mock":
        from .scene_director import direct
        sb, dnotes = direct(sb, log)
        manifest["visual_director"] = dnotes
        manifest["visual_qa"] = sb.get("director_report")
    # revisión visual previa: corrige lo que el motor no sabe dibujar antes de gastar cupo
    from .scene_catalog import preflight
    from .visual_gate import blocking as gate_blocking, lint_storyboard
    from .retention import script_report, story_score_sb
    manifest["retention"] = {k: v for k, v in script_report(sb).items() if k != "timeline"}
    manifest["story_fit"] = story_score_sb(sb)
    lint = lint_storyboard(sb)   # antes del preflight: ve los boards vacíos y los textos cortados tal cual los escribió el guion
    sb, vnotes, vwarns = preflight(sb)
    manifest["storyboard_lint"] = lint
    gate_block = gate_blocking(lint) + [{"code": "P01", "severity": "blocking", "scene_id": None, "detail": w}
                                        for w in vwarns if w.startswith("BLOCKING")]
    for f in gate_block:
        log.log("visual_gate_blocking", **f)
    manifest["visual_fallbacks"] = vnotes
    manifest["warnings"] += vwarns
    # Composition director: evaluate true 9:16 occupancy and permitted crop
    # repairs after staging validation, before audio/video generation.
    # Never invent props or reposition the cast; preserve locked staging.
    from .composition_director import direct as compose_portrait
    sb, portrait_report = compose_portrait(sb)
    manifest["composition"] = portrait_report
    # Physics QA: shared support geometry and same-depth occupancy, before
    # spending credits. Findings are warnings, not invented geometry repairs.
    from .physical_layout import audit as audit_physics
    physical_report = audit_physics(sb)
    manifest["physical_layout"] = physical_report
    if physical_report["scenes_to_review"]:
        manifest["warnings"].append(
            "Objetos/superficies a revisar: " +
            ", ".join(physical_report["scenes_to_review"]))
    log.log("physical_layout", findings=len(physical_report["findings"]),
            review=physical_report["scenes_to_review"])
    if portrait_report["review"]:
        manifest["warnings"].append(
            "Composición a revisar (sin bloqueo automático): " +
            ", ".join(str(sid) for sid in portrait_report["review"])
        )
    log.log("composition_director", repairs=portrait_report["repairs"],
            review=portrait_report["review"])
    for n in vnotes:
        log.log("visual_fallback", note=n)

    # Phase 10 early gate: the scene director and the physical/light/historical
    # audits have already run. Stop a known-bad production episode BEFORE
    # optional AI images, narration, animation, or scene rendering can spend.
    from .release_audit import collect as early_release_audit
    early_quality = early_release_audit(manifest)
    manifest["integrated_qa"] = early_quality
    if (early_quality["blocking"] and not plan_only
            and (provider_name or sb.get("provider_preferences", {}).get("video", ["mock"])[0]) != "mock"):
        manifest["errors"] = [
            f"R10: {x['scene_id'] or 'episodio'}: {x['detail']}"
            for x in early_quality["blocking"]
        ]
        log.log("early_visual_release_block", count=early_quality["blocking_count"])
        return finish("review_required")

    from . import kit3d
    if kit3d.enabled():
        errors = kit3d.preflight(sb)
        if requested_provider != "render3d":
            errors.append("KIT3D requires the render3d provider")
        if errors:
            manifest["errors"] = errors
            return finish("review_required")
        manifest["kit3d"] = {"mode": "private_opt_in", "compatible": True}

    # ilustraciones IA (solo con presupuesto explícito; si no, dibujo vectorial)
    if not kit3d.enabled() and (sb.get("style") or {}).get("render_style") == "ai_illustrated":
        from .image_scenes import generate as gen_images
        img_budget = float(os.environ.get("IMAGE_BUDGET_USD", "0") or 0)
        images, iinfo = gen_images(sb, run_dir / "work" / "images", img_budget, log)
        manifest["images"] = iinfo
        for sc in sb["scenes"]:
            if sc["scene_id"] in images:
                sc["_image"] = str(images[sc["scene_id"]])
        # parallax 2.5D (profundidad estimada en CPU, gratis); si falla, el plano queda en Ken Burns plano
        from .depth_parallax import apply_to_scenes as depth_scenes
        manifest["depth_parallax"] = depth_scenes(sb, run_dir / "work" / "depth", cfg)
        sb.setdefault("style", {})["render_style"] = "illustrated_2d"   # el resto de planos, en vectorial

    provider_name = provider_name or sb.get("provider_preferences", {}).get("video", ["mock"])[0]
    provider = get_provider(provider_name, cfg)
    plan = build_plan(sb, provider, cfg, max_budget)
    manifest["warnings"] += plan.warnings
    manifest["plan"] = {"provider": provider.name, "resolution": plan.resolution, "video_seconds": plan.video_seconds,
                        "est_total_usd": plan.est_total_usd, "est_with_retries_usd": plan.est_total_with_retries_usd,
                        "limit_usd": plan.limit_usd}
    log.log("plan", **manifest["plan"])
    if not plan.within_budget:
        manifest["errors"] = [f"coste estimado {plan.est_total_with_retries_usd} $ supera el límite {plan.limit_usd} $"]
        return finish("over_budget")
    if kit3d.enabled():
        # Materialize the very same animation and resource compiler BEFORE
        # audio_led_timing/build_narration. Estimated scene durations are
        # only feasibility inputs, never reported as measured speech cues.
        from copy import deepcopy
        preview = deepcopy(sb)
        provisional_durations = {sp.scene_id: sp.timeline_s or sp.duration_s for sp in plan.scenes}
        try:
            if not _ad.enabled(cfg):
                raise ValueError("KIT3D requires the existing animation director")
            for sc in preview["scenes"]:
                sc["_text"] = " ".join(g["text"] for g in preview["narration"].get("segments", []) if g.get("scene_id") == sc["scene_id"])
            preview, _ = _ad.direct(preview, provisional_durations, {}, _mood(preview),
                                    lead=SEGMENT_LEAD_S, av3_on=_av3.enabled(cfg),
                                    evidence_history_path=None)
            from .production_contract import verify_delivered_actions
            preview_delivery = verify_delivered_actions(preview)
            if preview_delivery["blocking"]:
                raise ValueError("; ".join(f"{x['scene_id']}: {x['detail']}" for x in preview_delivery["blocking"]))
            manifest["kit3d"]["prevoice_compilation"] = {
                "timing": "provisional_not_measured",
                "scenes": kit3d.compile_episode(preview, provisional_durations),
            }
        except (ValueError, KeyError, TypeError, RuntimeError, AttributeError) as exc:
            manifest["errors"] = ["KIT3D prevoice compilation: " + str(exc)]
            log.log("kit3d_prevoice_failed", errors=manifest["errors"])
            return finish("review_required")
    if plan_only:
        return finish("planned")

    state = RunState(run_dir)
    budget = Budget(plan.limit_usd, spent_usd=state.spent)
    refs = ReferenceBuilder(cfg, run_dir, mock=provider.name == "mock")
    max_attempts = sb["budget"].get("max_attempts_per_scene", 2)

    # Imágenes de referencia: se reservan en el presupuesto antes de generarse
    if plan.est_images_usd:
        budget.reserve(plan.est_images_usd, "imágenes de referencia")
        state.add_spend(None, plan.est_images_usd)

    # Fixed-timing scenes must not trigger an early TTS / Whisper pass.
    # This used to spend voice/model resources before the first frame and
    # silently retime storyboard-authored 25-second test films.
    if (sb.get("timing") == "audio_led" and provider.capabilities.flexible_durations
            and sb["narration"].get("segments")):
        try:
            audio_led_timing(sb, plan, cfg, run_dir, allow_voice_fallback, log, state, manifest)
        except RuntimeError as exc:
            # Never spend scene-render credits after unverified speech timing.
            manifest["errors"] = [f"AUDIO_PRE_RENDER: {exc}"]
            log.log("audio_alignment_block", error=str(exc)[:500])
            return finish("review_required")

    # The final WAV must exist BEFORE spending forty minutes rendering
    # scenes. Formerly fixed-timing episodes waited until all nine scenes
    # passed a visual gate, so a late aesthetic issue left users with only
    # silent clips. This also provides real timings for visual gestures.
    if (provider.name == "render3d" and sb["narration"].get("segments")
            and not plan_only and sb.get("timing") != "audio_led"):
        starts, cursor = {}, 0.0
        for scene_plan in plan.scenes:
            starts[scene_plan.scene_id] = round(cursor, 3)
            cursor += scene_plan.timeline_s
        try:
            early_voice = build_narration(
                sb, cfg, run_dir / "work", starts, cursor,
                allow_voice_fallback, log, state)
            manifest["voice_preflight"] = {
                "present": early_voice.path.is_file(),
                "engines": list(dict.fromkeys(early_voice.engines)),
                "overflow": early_voice.overflow,
                "audio_saved_before_render": True,
            }
            if early_voice.overflow:
                manifest["errors"] = [
                    "Narration exceeds the planned visual timeline; edit pacing before expensive rendering."
                ]
                return finish("review_required")
        except Exception as err:
            manifest["errors"] = ["Required narration failed BEFORE scene render: " + str(err)[:250]]
            log.log("voice_pre_render_block", errors=manifest["errors"])
            return finish("review_required")

    # escenas vivas: cámara, acciones sincronizadas con la palabra que las motiva, ambiente y sonido
    from . import animation_director as anim_dir
    if anim_dir.enabled(cfg) and provider.name == "render3d":
        try:
            words = anim_dir.load_words(run_dir / "work")
            for sc in sb["scenes"]:
                sc["_text"] = " ".join(g["text"] for g in sb["narration"].get("segments", []) if g.get("scene_id") == sc["scene_id"])
            durs = {sp.scene_id: sp.timeline_s or sp.duration_s for sp in plan.scenes}
            from . import av3 as av3mod
            sb, areport = anim_dir.direct(sb, durs, words, _mood(sb), lead=SEGMENT_LEAD_S,
                                         av3_on=av3mod.enabled(cfg),
                                         evidence_history_path=Path(runs_dir) / "_evidence_layout_history.json")
            manifest["animation"] = {"engine": "v2+av3" if av3mod.enabled(cfg) else "v2", "words_synced": bool(words), **areport}
            # Step 9: hard continuity conflicts stay in the publication gate.
            # We do not invent the missing historical movement, outfit or
            # architectural state; an independent reviewer must resolve it.
            from .shot_continuity import blocking_findings
            continuity_block = blocking_findings(areport.get("continuity"))
            # Phase 10 release_audit is the sole source of gate entries.
            # The legacy step-9 checks still feed the diagnostic logger.
            if continuity_block:
                manifest["warnings"].append(
                    f"Continuidad cinematográfica: {len(continuity_block)} incidencias requieren revisión")
                for finding in continuity_block:
                    log.log("cinematic_continuity_blocking", **finding)
            log.log("animation_director", actions=areport["actions_total"], synced=bool(words))
        except Exception as err:  # noqa: BLE001 — vuelta segura al motor anterior
            manifest["animation"] = {"engine": "v1", "error": str(err)[:200]}
            for sc in sb["scenes"]:
                sc.pop("animation", None)
    else:
        manifest["animation"] = {"engine": "v1"}
        # Evidence scenes must work even with human animation explicitly
        # disabled. Revalidate and compile source-backed motion independently.
        try:
            from .evidence_scenes import direct_evidence
            direct_evidence(sb, history_path=Path(runs_dir) / "_evidence_layout_history.json")
        except Exception as err:
            manifest["errors"] = [f"evidence scene compilation failed: {str(err)[:240]}"]
            log.log("evidence_scene_error", errors=manifest["errors"])
            return finish("review_required")

    # Actual word-level timing only exists after the approved narration
    # synthesis. Resolve each authored attention pivot to those spoken words.
    # Preserve director-authored cameras, actor trajectories and sound events.
    from .reveal_timing import apply as apply_reveals, load_confirmed_indices
    _reveal_words = anim_dir.load_words(run_dir / "work") if (
        anim_dir.enabled(cfg) and provider.name == "render3d") else {}
    _reveal_durations = {
        sp.scene_id: sp.timeline_s or sp.duration_s for sp in plan.scenes}
    _authored = (manifest.get("animation") or {}).get(
        "authored_animation_scene_ids", [])
    timed_attention = apply_reveals(
        sb, _reveal_words, _reveal_durations,
        lead=SEGMENT_LEAD_S, protected_scene_ids=_authored,
        alignment_method=(manifest.get("timing") or {}).get("alignment_method"),
        confirmed_by_scene=load_confirmed_indices(run_dir / "work" / "words.json"))
    manifest["timed_attention"] = timed_attention
    if timed_attention["blocking"] and provider.name != "mock":
        manifest["errors"] = [
            f"{x['code']}: {x['scene_id']}: {x['detail']}"
            for x in timed_attention["blocking"]]
        log.log("timed_attention_block", errors=manifest["errors"])
        return finish("review_required")

    # The renderer must actually receive the walk/take/gesture that research
    # specified. A successful catalog lookup is not proof of a real animation.
    from .production_contract import verify_delivered_actions
    delivered = verify_delivered_actions(sb)
    manifest["asset_motion_qa"] = delivered
    if delivered["blocking"] and provider.name != "mock":
        manifest["errors"] = [
            f"{x['code']}: {x['scene_id']}: {x['detail']}"
            for x in delivered["blocking"]
        ]
        log.log("asset_motion_gate_block", errors=manifest["errors"])
        return finish("review_required")

    # Spatial motion gate: authored characters may not cross the complete
    # footprint of a same-depth solid prop. Review uncertain camera choices.
    from .motion_path_qa import audit as audit_paths
    spatial = audit_paths(
        sb, {sp.scene_id: sp.timeline_s or sp.duration_s for sp in plan.scenes})
    manifest["motion_path_qa"] = spatial
    if spatial["blocking"] and provider.name != "mock":
        manifest["errors"] = [
            f"{issue['code']}: {issue['scene_id']}: {issue['detail']}"
            for issue in spatial["blocking"]
        ]
        log.log("motion_path_block", errors=manifest["errors"])
        return finish("review_required")
    for issue in spatial["review"]:
        manifest["warnings"].append(
            f"{issue['code']} {issue['scene_id']}: {issue['detail']}")

    # Audio contract: assert SFX actually reach the mixer at the same
    # timestamps as visible actor gestures. Add only explicitly planned,
    # physically plausible ambience; never invent contact or evidence sounds.
    from .audio_contract import enforce as enforce_audio
    audio_qa = enforce_audio(
        sb, {sp.scene_id: sp.timeline_s or sp.duration_s for sp in plan.scenes})
    manifest["audio_sync_qa"] = audio_qa
    if audio_qa["blocking"] and provider.name != "mock":
        manifest["errors"] = [
            f"{x['code']}: {x['scene_id']}: {x['detail']}"
            for x in audio_qa["blocking"]
        ]
        log.log("audio_sync_gate_block", errors=manifest["errors"])
        return finish("review_required")

    # Fail closed if a selected v2 scene disappeared inside the animation
    # director or a fallback. No rendered two-note legacy board may silently
    # replace a previously source-validated narrative animation.
    expected_v2 = {
        sc["scene_id"] for sc in sb.get("scenes") or []
        if sc.get("narrative_evidence") is not None
    }
    delivered_v2 = {
        sc["scene_id"] for sc in sb.get("scenes") or []
        if isinstance((sc.get("board") or {}).get("narrative_v2"), dict)
    }
    missing_v2 = sorted(expected_v2 - delivered_v2)
    if missing_v2:
        manifest["errors"] = [
            "NARRATIVE_V2_FALLBACK: sourced animation missing for scene " + sid
            for sid in missing_v2
        ]
        log.log("narrative_v2_fallback_block", missing=missing_v2)
        return finish("review_required")

    # Gate again on the ACTUAL compiled Remotion evidence. An editor,
    # animation director or fallback must not silently replace a sourced
    # phrase's illustration with unrelated generic art. Still no video render.
    from .narration_visual_lock import audit as audit_narration_visual
    delivered_phrases = audit_narration_visual(sb, phase="delivered")
    manifest["narration_visual_lock"] = delivered_phrases
    if delivered_phrases["blocking"] and provider.name != "mock":
        manifest["errors"] = [
            f"{x['code']}: {x['scene_id']}: {x['detail']}"
            for x in delivered_phrases["blocking"]]
        log.log("narration_visual_lock_block", errors=manifest["errors"])
        return finish("review_required")

    # Translate the verified spoken phrases into actual Remotion frames and
    # existing physical camera keyframes. NO guessed word timings or generic
    # scene inserts are allowed. All edits are atomic and pre-render.
    from .narration_choreography import apply as apply_choreography
    word_choreography = apply_choreography(
        sb, _reveal_words, _reveal_durations,
        alignment_method=(manifest.get("timing") or {}).get("alignment_method"),
        confirmed_by_scene=load_confirmed_indices(run_dir / "work" / "words.json"),
        protected_scene_ids=_authored, lead=SEGMENT_LEAD_S,
        native_scene_ids={sc["scene_id"] for sc in sb["scenes"] if kit3d.enabled() and sc.get("shot_type","reconstruction_3d")=="reconstruction_3d" and not kit3d.legacy_reason(sc)})
    manifest["word_choreography"] = word_choreography
    choreography_issues = word_choreography["blocking"]
    if choreography_issues and provider.name != "mock":
        details = [f"{x['code']}: {x['scene_id']}: {x['detail']}"
                   for x in choreography_issues]
        if any(x["code"] not in REVIEWABLE_CHOREOGRAPHY for x in choreography_issues):
            manifest["errors"] = details
            log.log("word_choreography_block", errors=details)
            return finish("review_required")
        # apply_choreography is atomic. A polish issue leaves the authored
        # motion and its existing audio cues intact for the review export.
        word_choreography["rendered_with_authored_timing"] = True
        manifest["warnings"].extend(details)
        log.log("word_choreography_review", warnings=details)

    # The narrator determines *cuts between shots* too. Film grammar uses
    # clean hard cuts by default; only independently sourced time jumps can
    # request short real dissolves, never fake time/location changes.
    from .cut_director import plan_cuts
    cut_preflight = plan_cuts(sb, plan.scenes, fps=cfg["output"]["fps"])
    manifest["cut_direction"] = cut_preflight
    if cut_preflight["total_s"] < cfg["output"]["min_duration_s"]:
        manifest["errors"] = ["CUT_DURATION_TOO_SHORT: overlapping scenes leave insufficient finished runtime"]
        return finish("review_required")
    log.log("narration_cut_direction", cuts=len(cut_preflight["cuts"]),
            documented_time_dissolves=cut_preflight["dissolves"],
            exact_output_s=cut_preflight["total_s"])

    # Record the modules actually selected after validation and director
    # processing, not only modules requested by the source storyboard.
    manifest["engine"]["scene_types"] = [sc.get("shot_type") for sc in sb.get("scenes") or []]
    manifest["engine"]["narrative_modules"] = [
        {"scene_id": sc.get("scene_id"), "module": (sc.get("board") or {}).get("narrative_v2", {}).get("module")}
        for sc in sb.get("scenes") or []
        if isinstance((sc.get("board") or {}).get("narrative_v2"), dict)
    ]

    # Phase 10: one unified, conservative pre-render release decision.
    # Historical contradictions, unsupported evidence props and unsafe
    # animation fallbacks previously produced warnings but could still waste
    # rendering credits or be published if the final MP4 looked valid.
    from .release_audit import collect as audit_release, safe_to_render, blocking_for_gate
    integrated = audit_release(manifest)
    manifest["integrated_qa"] = integrated
    gate_block.extend(blocking_for_gate(integrated))
    log.log("release_audit", blocked=integrated["blocking_count"],
            review=integrated["review_count"], no_paid_render=True)
    if integrated["review_count"]:
        manifest["warnings"].append(
            f"Auditoría integral: {integrated['review_count']} avisos de revisión editorial")
    if not safe_to_render(integrated) and provider.name != "mock":
        # Fail closed on unresolved critical defects. No voice/video publish,
        # no silent fallback to lower-quality assets, no unauthorized retries.
        manifest["errors"] = [
            f"R10: {x['scene_id'] or 'episodio'}: {x['detail']}"
            for x in integrated["blocking"]
        ]
        return finish("review_required")

    if kit3d.enabled():
        try:
            manifest["kit3d"]["scenes"] = kit3d.compile_episode(sb, _reveal_durations)
        except (ValueError, KeyError, TypeError) as exc:
            manifest["errors"] = ["KIT3D compilation: " + str(exc)]
            return finish("review_required")

    # Recover only cryptographically matching scene inputs from a prior
    # private checkpoint. Never silently trust a clip merely because its
    # filename matches: a changed shot or renderer must be regenerated.
    if provider.name == "render3d":
        from .render_resume import prepare as verify_resume
        resume = verify_resume(
            state, sb, plan, provider.name,
            allow_failed_retry=os.environ.get("ORYNAX_RETRY_FAILED_SCENES") == "1")
        manifest["render_resume"] = resume
        log.log("render_resume", **resume)

    generate_scenes(sb, plan, provider, state, budget, refs, run_dir, log, max_attempts, cfg)
    # planos AV3 que el proveedor tuvo que repetir con el plan v2: su sonido AV3 tampoco debe sonar
    fb = getattr(provider, "av3_fallbacks", [])
    if fb:
        from .providers.render3d import strip_av3
        for sc in sb["scenes"]:
            if sc["scene_id"] in fb and isinstance(sc.get("animation"), dict):
                sc["animation"] = strip_av3(sc["animation"])
        manifest.setdefault("animation", {})["av3_fallbacks"] = list(fb)
        manifest["warnings"].append(f"AV3: {len(fb)} plano(s) renderizados con el motor v2 por fallo del render WebGL: {', '.join(fb)}")

    for sp in plan.scenes:
        sc = state.scene(sp.scene_id)
        manifest["scenes"].append({"scene_id": sp.scene_id, "provider": provider.name, "attempts": sc["attempts"],
                                   "status": sc["status"], "cost_usd": sc["cost_usd"], "errors": sc["errors"][-2:]})
    passed = [sp for sp in plan.scenes if state.scene(sp.scene_id)["status"] == "passed"]
    missing_required = [sp.scene_id for sp in plan.scenes if sp.required and sp not in passed]
    total_s = round(sum(sp.timeline_s for sp in passed), 3)
    manifest["cost"] = {"currency": "USD", "estimated": plan.est_total_usd, "actual_estimated": round(state.spent, 4)}
    if missing_required or total_s < cfg["output"]["min_duration_s"]:
        manifest["errors"] = [f"escenas obligatorias sin generar: {missing_required}", f"duración útil {total_s}s"]
        return finish("failed")

    # Montaje de vídeo (duración de timeline, que puede ser menor que la generada)
    o = cfg["output"]
    norm = [normalize_clip(Path(state.scene(sp.scene_id)["clip"]), run_dir / "norm" / f"{sp.scene_id}.mp4",
                           sp.timeline_s, o["width"], o["height"], o["fps"]) for sp in passed]
    final_cut_plan = plan_cuts(sb, passed, fps=o["fps"])
    video, cut_assembly = concat_directed(
        norm, run_dir / "work" / "video.mp4", final_cut_plan)
    # Store the very same frame clock supplied to procedural renderers.
    import math
    from .editorial_pacing import cut_frames
    internal = []
    composition_moves = []
    montage_scenes={s["scene_id"]:s for s in sb["scenes"]}
    if provider.name == "render3d":
        for span in cut_assembly["scenes"]:
            native=(montage_scenes[span["scene_id"]].get("_kit3d") or {}).get("props") or {}
            if (native.get("direction") or {}).get("continuous"):
                keys=native.get("camera") or []
                for a,b in zip(keys,keys[1:]):
                    f=round(b["f"]*o["fps"]/30)
                    if 0<f<span["duration_frames"] and (math.dist(a["pos"],b["pos"])>.15 or math.dist(a["look"],b["look"])>.10):
                        composition_moves.append({"scene_id":span["scene_id"],"local_frame":f,
                                                  "start_s":round((span["start_frame"]+f)/o["fps"],4)})
                continue
            for f in cut_frames(span["duration_s"], o["fps"]):
                internal.append({"scene_id": span["scene_id"], "local_frame": f,
                                 "start_s": round((span["start_frame"] + f) / o["fps"], 4)})
    cut_assembly["internal_camera_cuts"] = internal
    cut_assembly["continuous_composition_moves"] = composition_moves
    manifest["cut_assembly"] = cut_assembly
    scene_starts = {sp["scene_id"]: sp["start_s"]
                    for sp in cut_assembly["scenes"]}
    scene_durations = {sp["scene_id"]: sp["duration_s"]
                       for sp in cut_assembly["scenes"]}
    total_s = cut_assembly["total_s"]
    # Measured video-frame start times, including the short editorial overlap,
    # are now shared by narration, SFX, music, and post-render cut QA.
    sb["montage_cuts"] = cut_assembly["cuts"]

    # Narración (pista ya colocada en la línea de tiempo del montaje)
    nar = build_narration(sb, cfg, run_dir / "work", scene_starts, total_s, allow_voice_fallback, log, state)
    narration = nar.path
    fallback = [e for e in nar.engines if e in ("espeak-ng", "silence")]
    manifest["voice"] = {"mode": nar.mode, "engines": sorted(set(nar.engines)), "placements": nar.placements,
                         "video_s": total_s, "overflow": nar.overflow, "tempo": getattr(nar, "tempo", 1.0)}
    manifest["warnings"] += nar.warnings
    if fallback:
        manifest["warnings"].append(f"voz de respaldo ({sorted(set(fallback))}): no apta para publicar")
    if nar.placements:
        end = nar.placements[-1].get("end_s", nar.placements[-1]["start_s"] + nar.placements[-1]["duration_s"])
        manifest["voice"]["speech_end_s"] = round(end, 2)
        manifest["voice"]["silent_tail_s"] = round(total_s - end, 2)
        if total_s - end > 4:
            manifest["warnings"].append(f"{total_s - end:.1f}s finales sin narración")

    # Reuse the already aligned narration clock and exact final placements.
    subs = None
    manifest["subtitles"] = {"enabled": burn_captions, "burned": False,
                             "delivery": "platform_closed_captions"}
    if burn_captions:
        from .subtitles import placed_caption_lines, word_timings, group_lines, write_ass, caption_font
        try:
            words_file = run_dir / "work" / "words.json"
            rows = json.loads(words_file.read_text(encoding="utf-8")) if words_file.exists() else []
            lines = placed_caption_lines(rows,nar.placements,total_s,getattr(nar,"tempo",1.0))
            method = "existing_segment_alignment"
            if not lines:
                # Legacy non-segment mode: align the final voice-only track locally.
                timed, method = word_timings(narration,nar.script_text,cfg,log)
                lines = group_lines(timed,19,max_dur=.82,max_words=1)
            if lines:
                subs = write_ass(lines,out_dir/"subs.ass",0.0,
                                 {"subtitles":{"position":"lower_safe"},"content_profile":sb.get("content_profile")},o["width"],o["height"])
                manifest["subtitles"].update({"delivery":"embedded","method":method,"cue_count":len(lines),"font":caption_font()})
            else:
                manifest["warnings"].append("Caption alignment unavailable; retained video without embedded captions.")
        except Exception as err:
            # Preserve the expensive completed render for owner review; never
            # represent a missing overlay as delivered.
            subs=None
            manifest["warnings"].append("Caption setup failed: "+str(err)[:200])
            log.log("subtitle_overlay_setup_error",error=str(err)[:300])
        manifest["subtitles_policy"]["generated"] = bool(subs)


    sfx_track = None
    try:
        from .sfx import build_sfx_track
        scenes_by_id = {s["scene_id"]: s for s in sb["scenes"]}
        timeline = [(scenes_by_id[sp.scene_id], scene_starts[sp.scene_id],
                     scene_durations[sp.scene_id]) for sp in passed]
        sfx_track = build_sfx_track(timeline, total_s, run_dir / "work" / "sfx.wav")
        manifest["sfx"] = True
    except Exception as err:  # noqa: BLE001 — los efectos nunca deben tumbar el render
        log.log("sfx_error", error=str(err)[:300])
    music_track = None
    mcfg = cfg.get("music", {})
    if mcfg.get("enabled", True):
        try:
            from .music import write_track
            from .music import pick_mood
            mstyle = pick_mood(sb) if mcfg.get("style", "auto") == "auto" else mcfg["style"]
            cuts = sorted(set([scene_starts[sp.scene_id] for sp in passed] + [x["start_s"] for x in internal]))
            music_track = write_track(total_s, run_dir / "work" / "music.wav", style=mstyle, cuts=cuts,
                                      bpm=mcfg.get("bpm", 64))
            manifest["music"] = {"source": "synth", "style": mstyle, "volume": mcfg.get("volume", 0.3)}
        except Exception as err:  # noqa: BLE001 — la música nunca debe tumbar el render
            log.log("music_error", error=str(err)[:300])
    mgain = None
    if music_track:
        from .editor import music_gain_db
        mgain, minfo = music_gain_db(narration, music_track)
        manifest.setdefault("music", {}).update({"mix": minfo})
    from .editor import voice_gain_db
    _, voice_mix = voice_gain_db(narration)
    manifest["voice_mix"] = voice_mix
    log.log("voice_mix_gain", **voice_mix)
    final = final_mix(video, narration, subs, out_dir / "final.mp4", 0.0,
                      AMBIENT_VOLUME, o["loudness_lufs"], burn_subs=bool(subs and burn_captions), sfx=sfx_track,
                      music=music_track, music_volume=mcfg.get("volume", 0.3), music_gain=mgain)
    manifest["subtitles"]["burned"] = bool(subs and burn_captions)
    manifest["subtitles_policy"]["burned"] = bool(subs and burn_captions)
    try:
        from .editor import make_cover
        first_fig = next((sp for sp in passed
                          if ({s["scene_id"]: s for s in sb["scenes"]}.get(sp.scene_id, {}).get("staging") or {}).get("figures")), passed[0])
        cover = make_cover(final, (sb.get("case") or {}).get("title") or sb.get("title", ""),
                           scene_starts[first_fig.scene_id] + first_fig.timeline_s * 0.6, out_dir / "cover.jpg")
        if cover:
            manifest["cover"] = str(cover)
    except Exception as err:  # noqa: BLE001
        log.log("cover_error", error=str(err)[:300])
    qa = check_final(final, cfg)
    # puerta visual con fotogramas reales (bloqueante): ffprobe no ve tarjetas negras ni planos vacíos
    from .visual_gate import contact_sheet, frame_qa
    try:
        fqa = frame_qa(final, scene_starts)
    except Exception as err:  # noqa: BLE001 — si no se puede analizar, no se aprueba
        fqa = {"passed": False, "blocking": [{"code": "F00", "detail": f"análisis de fotogramas falló: {str(err)[:200]}"}]}
    sheet = contact_sheet(final, out_dir / "contact_sheet.jpg")
    # Inspect REAL RGB frames at each cut: same-room flash and exposure
    # jumps can survive all per-shot lighting/geometry checks. Never create
    # a second video, never force a dissolve for an intentional location cut.
    from .cut_continuity import inspect as inspect_cuts
    try:
        cut_spans = [(sp.scene_id, scene_starts[sp.scene_id],
                      scene_durations[sp.scene_id]) for sp in passed]
        cut_qa = inspect_cuts(final, cut_spans, sb)
    except Exception as err:
        cut_qa = {"version":1, "measured":False,"passed":False,
                  "cuts":[], "blocking":[{"code":"CUT_QA_ERROR",
                  "detail":f"Real frame cut analysis failed: {str(err)[:200]}"}],
                  "review":[], "publication_authorized":False}
    manifest.setdefault("qa_live", {})["cuts"] = cut_qa
    if cut_qa["blocking"]:
        gate_block = list(gate_block) + [
            {"code":f["code"],"scene_id":f.get("scene_id"),
             "detail":f["detail"]} for f in cut_qa["blocking"]]
    for note in cut_qa["review"][:12]:
        manifest["warnings"].append(
            f"{note['code']} {note.get('scene_id','')}: {note['detail']}")

    # escenas vivas: movimiento por plano, repetición de acciones y audio (pico verdadero)
    from .motion_qa import audio_report, motion_report, repetition_report
    try:
        spans = [(sp.scene_id, scene_starts[sp.scene_id],
                  scene_durations[sp.scene_id]) for sp in passed]
        manifest.setdefault("qa_live", {})["motion"] = motion_report(final, spans)
        manifest["qa_live"]["repetition"] = repetition_report(sb["scenes"])
        aud = audio_report(final)
        manifest["qa_live"]["audio"] = aud
        if aud.get("clipping"):
            gate_block = list(gate_block) + [{"code": "A01", "detail": f"saturación: pico verdadero {aud['true_peak_dbtp']} dBTP"}]
        for sid in manifest["qa_live"]["motion"].get("static_scenes", []):
            manifest["warnings"].append(f"{sid}: plano quieto más de 2 s")
        # OpenCV (opcional, informativo): movimiento dentro de la escena frente a cámara, tirones y saltos
        from . import cv_qa
        if cv_qa.available():
            manifest["qa_live"]["cv"] = cv_qa.report(final, spans)
    except Exception as err:  # noqa: BLE001 — el informe es opcional; la puerta visual sigue mandando
        manifest.setdefault("qa_live", {})["error"] = str(err)[:200]
    manifest["visual_gate"] = {"passed": bool(fqa["passed"] and not gate_block),
                               "storyboard_blocking": gate_block, "frame_qa": fqa,
                               "contact_sheet": str(sheet) if sheet else None}
    manifest["video"] = {"path": str(final), "width": qa["width"], "height": qa["height"], "duration_s": qa["duration_s"], "fps": o["fps"]}
    manifest["qa"] = {"checks": qa["checks"], "notes": "QA técnico con ffprobe/FFmpeg; no sustituye a ver el vídeo completo"}
    try:   # tarjeta por niveles (técnico, narrativo, visual automático; editorial y publicación siempre humanas)
        from .qa_score import scorecard
        manifest["scorecard"] = scorecard(manifest)
    except Exception as err:  # noqa: BLE001 — informativa
        manifest["scorecard"] = {"error": str(err)[:200]}
    manifest["approval"] = {"status": "PENDING_INDEPENDENT_REVIEW",
                            "note": "La puerta automática no aprueba: hace falta revisión independiente con SHA fijado (publisher/approvals/)."}
    manifest["video"] = {"path": str(final), "width": qa["width"], "height": qa["height"],
                         "duration_s": qa["duration_s"], "fps": o["fps"]}
    manifest["qa"] = {"checks": qa["checks"],
                      "notes": "QA técnico con ffprobe/FFmpeg; no sustituye a ver el vídeo completo"}
    manifest["ready_for_publish"] = bool(qa["passed"] and provider.name != "mock" and not fallback
                                         and not nar.overflow and "extra_speech" not in manifest["voice"]
                                         and len(set(nar.engines)) == 1
                                         and manifest["visual_gate"]["passed"]
                                         and not word_choreography.get("rendered_with_authored_timing"))
    import os as _os
    if _os.environ.get("ORYNAX_EXPERIMENTAL") in ("1", "true"):
        # piloto/experimento: nunca publicable, aunque pase todos los controles
        manifest["experimental"] = True
        manifest["ready_for_publish"] = False
    return finish("succeeded" if qa["passed"] else "failed")


def summary_markdown(m: dict) -> str:
    lines = [f"## video_engine — `{m['episode_id']}`", f"- Estado: **{m['status']}** · listo para publicar: **{m['ready_for_publish']}**"]
    if "plan" in m:
        p = m["plan"]
        lines.append(f"- Proveedor: {p['provider']} · {p['video_seconds']} s · estimado {p['est_with_retries_usd']} $ (límite {p['limit_usd']} $)")
    if "cost" in m:
        lines.append(f"- Gasto estimado real: {m['cost']['actual_estimated']} $")
    if m.get("video"):
        lines.append(f"- Vídeo: {m['video']['width']}×{m['video']['height']}, {m['video']['duration_s']} s")
    g = m.get("visual_gate")
    if g:
        lines.append(f"- Puerta visual: **{'OK' if g['passed'] else 'BLOQUEADO'}** · fotogramas vacíos {g['frame_qa'].get('empty_share', '?')}")
        for b in (g.get("storyboard_blocking") or [])[:6] + (g["frame_qa"].get("blocking") or [])[:6]:
            lines.append(f"  - ⛔ {b.get('code')} {b.get('scene_id') or ''} {b.get('detail')}")
    for sc in m.get("scenes", []):
        lines.append(f"  - {sc['scene_id']}: {sc['status']} ({sc['attempts']} intentos, {sc['cost_usd']} $)")
    for w in m.get("warnings", []):
        lines.append(f"- ⚠️ {w}")
    for e in m.get("errors", []):
        lines.append(f"- ❌ {e}")
    return "\n".join(lines)


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description="Motor audiovisual de YouTube Autopilot")
    ap.add_argument("storyboard")
    ap.add_argument("--provider", default=None)
    ap.add_argument("--runs-dir", default="runs")
    ap.add_argument("--max-budget", type=float, default=None)
    ap.add_argument("--no-whisper", action="store_true")
    ap.add_argument("--allow-voice-fallback", action="store_true")
    ap.add_argument("--plan-only", action="store_true")
    ap.add_argument("--start-authorization", default=None,
                    help="Owner-reviewed, SHA-bound authorization JSON from preproduction_gate")
    a = ap.parse_args(argv)
    m = run(a.storyboard, a.provider, a.runs_dir, a.max_budget,
            not a.no_whisper, a.allow_voice_fallback, a.plan_only,
            start_authorization=a.start_authorization)
    return 0 if m["status"] in ("succeeded", "planned") else 1


if __name__ == "__main__":
    sys.exit(main())
