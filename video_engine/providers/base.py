"""Interfaz común para generadores de vídeo."""
from __future__ import annotations

from dataclasses import dataclass, field
from pathlib import Path


@dataclass
class Capabilities:
    durations: list[int]
    supports_first_frame: bool = False
    last_frame_durations: list[int] = field(default_factory=list)
    native_audio: bool = False
    flexible_durations: bool = False   # admite cualquier duración: el montaje sigue a la narración (guion primero)


@dataclass
class VideoJob:
    scene_id: str
    prompt: str
    duration_s: int
    aspect_ratio: str = "9:16"
    resolution: str = "720p"
    negative_prompt: str = ""
    first_frame: Path | None = None
    last_frame: Path | None = None
    attempt: int = 1
    extra: dict = field(default_factory=dict)  # datos de la escena para proveedores procedurales


@dataclass
class PollResult:
    done: bool
    video_uri: str | None = None
    error: str | None = None
    policy_rejected: bool = False


class ProviderError(RuntimeError):
    """Error transitorio o del proveedor: la escena puede reintentarse."""


class PolicyRejected(RuntimeError):
    """El proveedor rechazó el contenido por sus políticas: no se reintenta con trucos."""


class VideoProvider:
    name = "base"
    capabilities = Capabilities(durations=[])

    def estimate_cost(self, duration_s: float, resolution: str) -> float:
        raise NotImplementedError

    def submit(self, job: VideoJob) -> str:
        """Lanza la generación y devuelve un identificador de operación."""
        raise NotImplementedError

    def poll(self, operation: str) -> PollResult:
        raise NotImplementedError

    def download(self, result: PollResult, dest: Path) -> Path:
        raise NotImplementedError

    def snap_duration(self, wanted: float) -> int:
        return min(self.capabilities.durations, key=lambda d: (abs(d - wanted), -d))
