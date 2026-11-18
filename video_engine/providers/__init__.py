"""Registro de proveedores de vídeo."""
from __future__ import annotations

from .base import VideoProvider


def get_provider(name: str, cfg: dict) -> VideoProvider:
    if name == "mock":
        from .mock import MockProvider
        return MockProvider(cfg)
    if name == "veo-3.1-lite":
        from .veo import VeoProvider
        return VeoProvider(cfg)
    if name == "render3d":
        from .render3d import Render3DProvider
        return Render3DProvider(cfg)
    raise ValueError(f"proveedor desconocido: {name}")
