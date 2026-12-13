"""Identidad del canal (marca, cuentas, hashtags) leída de channel.json en la raíz del repo.

Todo texto visible o de publicación que nombre al canal debe salir de aquí, nunca escrito a mano en el código.
"""
import json
from functools import lru_cache
from pathlib import Path

CHANNEL_FILE = Path(__file__).resolve().parent.parent / "channel.json"


@lru_cache(maxsize=1)
def channel() -> dict:
    data = json.loads(CHANNEL_FILE.read_text(encoding="utf-8"))
    for key in ("brand", "display_name", "accounts", "hashtags", "label_kind"):
        if key not in data:
            raise ValueError(f"channel.json: falta '{key}'")
    return data


def brand() -> str:
    return channel()["brand"]


def label(kind: str) -> str:
    """Rótulo de panel, p. ej. label('EVIDENCE') -> 'MAYDAY ATLAS / INCIDENT EVIDENCE'."""
    c = channel()
    return f"{c['brand']} / {c['label_kind']} {kind}".strip()


def buffer_names() -> dict:
    return {p: {n.lower().lstrip("@") for n in a["buffer_names"]} for p, a in channel()["accounts"].items()}


def handles() -> dict:
    return {p: a["handle"] for p, a in channel()["accounts"].items()}
