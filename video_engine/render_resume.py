"""Safely reuse unchanged ORYNAX render clips from a private GitHub artifact.

One scene changing must not force another expensive full 45-second render.
Validation is per-scene: source scene, cast, duration, style and concrete
renderer implementation. Missing/mismatched clips FAIL CLOSED and rerender.
"""
from __future__ import annotations
import hashlib
import json
import os
from pathlib import Path


def renderer_identity() -> str:
    root = Path(__file__).resolve().parent
    sources = [
        root / "providers" / "render3d.py",
        root / "stage_guard.py",
        root / "ambience.py",
        root / "physical_layout.py",
        *sorted((root / "render3d" / "src").rglob("*.ts")),
        *sorted((root / "render3d" / "src").rglob("*.tsx")),
    ]
    h = hashlib.sha256()
    # A 720p private proof and a full-size master are NOT the same render,
    # even with identical artwork and shot timings.
    h.update(("preview_scale=" + os.environ.get("ORYNAX_PRIVATE_PREVIEW_SCALE", "1.0")).encode())
    for p in sorted(set(sources)):
        if p.is_file():
            h.update(p.relative_to(root).as_posix().encode())
            h.update(p.read_bytes())
    return h.hexdigest()


def scene_fingerprint(scene: dict, cast: list, style: dict,
                      duration_s: float, provider_name: str,
                      renderer_hash: str) -> str:
    payload = {"scene": scene, "cast": cast, "style": style,
               "duration_s": duration_s, "provider": provider_name,
               "renderer_hash": renderer_hash}
    return hashlib.sha256(json.dumps(
        payload, sort_keys=True, ensure_ascii=False,
        separators=(",", ":"), default=str).encode("utf-8")).hexdigest()


def prepare(state, sb: dict, plan, provider_name: str,
            allow_failed_retry: bool = False,
            renderer_hash: str | None = None) -> dict:
    identities = {sc["scene_id"]: sc for sc in sb["scenes"]}
    digest = renderer_hash or renderer_identity()
    reused, invalidated, retry = [], [], []
    for sp in plan.scenes:
        sid = sp.scene_id
        row = state.scene(sid)
        current = scene_fingerprint(identities[sid], sb.get("cast") or [],
                                    sb.get("style") or {}, sp.duration_s,
                                    provider_name, digest)
        original = row.get("render_fingerprint")
        clip = row.get("clip")
        path = Path(clip).resolve() if clip else None
        safe_clip = bool(path and path.is_file()
                         and path.is_relative_to(state.run_dir.resolve())
                         and path.suffix.lower() == ".mp4"
                         and path.stat().st_size > 1000)
        eligible = (row.get("status") == "passed"
                    and original == current and safe_clip
                    and (row.get("qa") or {}).get("passed") is True)
        if eligible:
            reused.append(sid)
        elif row.get("status") != "pending":
            invalidated.append(sid)
            # Never reuse an old clip without matching render inputs.
            # Local render jobs cannot survive a GitHub runner restart.
            row.update(status="pending", clip=None, operation=None, qa=None)
            if original != current or allow_failed_retry:
                row["attempts"] = 0
                retry.append(sid)
        row["render_fingerprint"] = current
    state.save()
    return {
        "version": 1, "checkpoint_mode": "per_scene_verified_render_inputs",
        "reused_passed": reused, "invalidated": invalidated,
        "retry_reset": retry, "will_render": [
            sp.scene_id for sp in plan.scenes if sp.scene_id not in reused
        ], "publication_authorized": False,
    }
