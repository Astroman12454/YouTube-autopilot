"""Tarjeta de calidad por plano y por vídeo a partir del manifiesto (lo que el motor ya midió), con niveles separados.

Niveles (nunca se mezclan ni se presenta uno como garantía de otro):
  1. técnico            — automático: resolución, duración, códec, audio sin saturar, sonoridad.
  2. narrativo          — automático y heurístico: guion (retention.py) y storyboard (visual_gate.lint).
  3. validación visual  — automático: fotogramas vacíos/negros, planos quietos, saltos, repetición de acciones, nitidez.
  4. aprobación editorial      — HUMANA. El motor solo puede dejarla en «pendiente».
  5. autorización de publicación — HUMANA y separada (publisher/approvals/). El motor nunca la concede.
Las notas 0–100 resumen métricas medidas; no miden la calidad artística ni la retención real.
"""
from __future__ import annotations

import sys
import json
from pathlib import Path


def _scene_scores(m: dict) -> dict:
    live = m.get("qa_live") or {}
    motion = (live.get("motion") or {}).get("scenes") or {}
    cv = (live.get("cv") or {}).get("scenes") or {}
    frames = (((m.get("visual_gate") or {}).get("frame_qa") or {}).get("per_scene")) or {}
    lint = m.get("storyboard_lint") or []
    out = {}
    for sid in sorted(set(motion) | set(cv) | set(frames)):
        issues, s = [], 100
        mo, c, fr = motion.get(sid, {}), cv.get(sid, {}), frames.get(sid, {})
        if fr.get("empty_frames"):
            s -= 40
            issues.append(f"{fr['empty_frames']} fotogramas vacíos/negros")
        if mo.get("longest_static_s", 0) > 2.0:
            s -= 25
            issues.append(f"quieto {mo['longest_static_s']}s")
        if c:
            if c.get("local_motion_pct", 100) < 5:
                s -= 15
                issues.append("casi sin movimiento propio (solo cámara)")
            if c.get("jumps_s"):
                s -= 10
                issues.append(f"saltos en {c['jumps_s'][:3]}")
            if c.get("judder", 0) > 0.15:
                s -= 10
                issues.append("tirones de cámara")
            if c.get("sharpness", 999) < 120:
                s -= 10
                issues.append("imagen poco nítida")
        for f in lint:
            if f.get("scene_id") == sid:
                s -= 20 if f.get("severity") == "blocking" else 5
                issues.append(f"{f.get('code')}: {f.get('detail', '')[:60]}")
        out[sid] = {"score": max(0, s), "issues": issues,
                    "metrics": {k: v for k, v in {"local_motion_pct": c.get("local_motion_pct"), "mean_change": mo.get("mean_change"),
                                                  "camera_px_s": c.get("camera_px_s")}.items() if v is not None}}
    return out


def scorecard(m: dict) -> dict:
    live = m.get("qa_live") or {}
    aud = live.get("audio") or {}
    checks = (m.get("qa") or {}).get("checks") or []
    tech_issues = [c["name"] for c in checks if not c.get("passed")]
    if aud.get("clipping"):
        tech_issues.append(f"saturación {aud.get('true_peak_dbtp')} dBTP")
    lufs = aud.get("integrated_lufs")
    if lufs is not None and not (-17.5 <= lufs <= -12.5):
        tech_issues.append(f"sonoridad {lufs} LUFS fuera de −17,5…−12,5")
    voice = m.get("voice") or {}
    if any("respaldo" in w for w in m.get("warnings", [])):
        tech_issues.append("voz de respaldo (sin narración real)")
    if any("voz acelerada" in w for w in m.get("warnings", []) + (voice.get("warnings") or [])):
        tech_issues.append("voz acelerada para caber en el montaje (debe ir a su ritmo natural)")
    if voice.get("silent_tail_s", 0) > 2.5:
        tech_issues.append(f"{voice['silent_tail_s']}s finales sin voz")
    technical = {"passed": not tech_issues, "issues": tech_issues, "score": max(0, 100 - 25 * len(tech_issues))}

    ret = m.get("retention") or {}
    progression = m.get("visual_progression") or {}
    seq_block = progression.get("blocking") or []
    seq_review = progression.get("review") or []
    lint_block = [f for f in (m.get("storyboard_lint") or []) if f.get("severity") == "blocking"]
    dur = (m.get("video") or {}).get("duration_s")
    narr_issues = ([f"{f['code']}: {f['detail']}" for f in (ret.get("findings") or [])] +
                   [f"{f['code']}: {f['detail']}" for f in lint_block] +
                   [f"{f['code']}: {f['detail']}" for f in seq_block + seq_review])
    target = m.get("target_duration_s")
    try:
        target = float(target) if target is not None else None
    except (ValueError, TypeError):
        target = None
    if target is not None and target > 0:
        allowed_hi = target * 1.15
        reference = f"objetivo editorial {target:.1f}s"
    else:
        band = ret.get("target_s") or [25, 35]
        allowed_hi = float(band[1]) + 5
        reference = f"intervalo editorial {band[0]}–{band[1]}s"
    long_pen = 10 if dur and dur > allowed_hi else 0
    if long_pen:
        narr_issues.append(f"duración real {dur}s supera {reference}")
    narrative = {"passed": not lint_block and not seq_block,
                 "score": max(0, min(ret.get("score", 100),
                                     progression.get("score", 100),
                                     100 - 20 * len(lint_block)) - long_pen),
                 "issues": narr_issues[:12],
                 "episode_visual_progression": {
                     "score": progression.get("score"),
                     "longest_identical_run": progression.get("longest_identical_run"),
                     "requires_video_review": progression.get("requires_actual_video_review", True)}}

    scenes = _scene_scores(m)
    gate = m.get("visual_gate") or {}
    rep = (live.get("repetition") or {}).get("overused") or []
    vis_issues = [f"{sid}: {', '.join(v['issues'][:2])}" for sid, v in scenes.items() if v["score"] < 70]
    if rep:
        vis_issues.append(f"acciones repetidas: {rep}")
    cuts = live.get("cuts") or {}
    cut_blocks = cuts.get("blocking") or []
    cut_reviews = cuts.get("review") or []
    vis_issues.extend(f"{x.get('code')}: {x.get('detail')}"
                      for x in (cut_blocks + cut_reviews)[:5])
    vscore = round(sum(v["score"] for v in scenes.values()) / max(1, len(scenes))) if scenes else 0
    vscore = max(0, vscore - min(40, 20 * len(cut_blocks)))
    visual = {"passed": bool(gate.get("passed")) and vscore >= 70, "score": vscore, "issues": vis_issues[:12],
              "note": "métricas de fotogramas: no detectan por sí solas manos raras, objetos que atraviesan o incoherencias narrativas"}
    return {
        "levels": {
            "1_technical": technical,
            "2_narrative": narrative,
            "3_visual_automatic": visual,
            "4_editorial_approval": {"status": "PENDING_HUMAN", "note": "requiere ver el vídeo completo; el motor no aprueba"},
            "5_publication_authorization": {"status": "NOT_AUTHORIZED", "note": "solo por aprobación expresa con SHA fijado (publisher/approvals/)"},
        },
        "scenes": scenes,
        "overall_auto_score": round((technical["score"] + narrative["score"] + visual["score"]) / 3),
        "disclaimer": "nota automática de métricas medidas; no garantiza calidad ni retención",
    }


if __name__ == "__main__":
    mm = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))
    print(json.dumps(scorecard(mm), indent=1, ensure_ascii=False))
