"""Planificación: ajusta duraciones al proveedor y estima el coste antes de gastar."""
from __future__ import annotations

from dataclasses import dataclass, field

from .providers.base import VideoProvider


@dataclass
class ScenePlan:
    scene_id: str
    order: int
    duration_s: int          # duración generada (facturable)
    timeline_s: float        # duración en el montaje
    required: bool
    needs_first_frame_image: bool
    use_previous_last_frame: bool
    est_cost_usd: float


@dataclass
class Plan:
    scenes: list[ScenePlan]
    resolution: str
    video_seconds: int
    est_video_usd: float
    est_images_usd: float
    est_voice_usd: float
    est_total_usd: float
    est_total_with_retries_usd: float
    limit_usd: float
    warnings: list[str] = field(default_factory=list)

    @property
    def within_budget(self) -> bool:
        return self.est_total_with_retries_usd <= self.limit_usd + 1e-9


def build_plan(sb: dict, provider: VideoProvider, cfg: dict, max_budget_override: float | None = None) -> Plan:
    resolution = sb.get("provider_preferences", {}).get("resolution", "720p")
    warnings: list[str] = []
    scenes: list[ScenePlan] = []
    images = 0
    real_images = provider.name != "mock"

    for s in sorted(sb["scenes"], key=lambda x: x["order"]):
        wanted = s.get("generation_duration_s", s["duration_s"])
        dur = provider.snap_duration(wanted)
        timeline = min(s.get("timeline_duration_s", dur), dur)
        if dur != wanted:
            warnings.append(f"{s['scene_id']}: duración {wanted}s ajustada a {dur}s ({provider.name})")
        ff = (s.get("first_frame") or {}).get("mode", "none")
        needs_img = ff == "generate_from_reference" and provider.capabilities.supports_first_frame
        cont = bool((s.get("continuity") or {}).get("from_previous_last_frame")) and s["order"] > 1
        if needs_img and not cont:
            images += 1
        scenes.append(ScenePlan(
            scene_id=s["scene_id"], order=s["order"], duration_s=dur, timeline_s=timeline,
            required=s.get("required", True), needs_first_frame_image=needs_img and not cont,
            use_previous_last_frame=cont,
            est_cost_usd=provider.estimate_cost(dur, resolution),
        ))

    has_canonical = any(r.get("uri") for r in (sb.get("character") or {}).get("reference_images", []))
    if images and not has_canonical:
        images += 1  # imagen canónica del personaje

    video_usd = round(sum(sc.est_cost_usd for sc in scenes), 4)
    images_usd = round(images * cfg["images"]["estimated_cost_usd"], 4) if real_images else 0.0
    voice_usd = cfg["voice"]["estimated_cost_usd"] if cfg["voice"]["provider"] == "gemini" else 0.0
    total = round(video_usd + images_usd + voice_usd, 4)
    with_retries = round(video_usd * (1 + cfg["budget"]["retry_overhead"]) + images_usd + voice_usd, 4)

    limits = [sb["budget"]["max_total"], cfg["budget"]["hard_cap_usd"]]
    if max_budget_override is not None:
        limits.append(max_budget_override)

    return Plan(
        scenes=scenes, resolution=resolution, video_seconds=sum(sc.duration_s for sc in scenes),
        est_video_usd=video_usd, est_images_usd=images_usd, est_voice_usd=voice_usd,
        est_total_usd=total, est_total_with_retries_usd=with_retries, limit_usd=min(limits), warnings=warnings,
    )
