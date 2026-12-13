"""Episodios de referencia para los tests del motor común.

En Mayday Atlas están en episodes/. En otro canal (ORYNAX, carpeta motor/) export_motor.py los copia a
cutaway/tests/ref_episodes/, así los tests del motor pasan igual sin mezclarlos con los episodios de ese canal.
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
REF = Path(__file__).resolve().parent / "ref_episodes"


def ref(name: str) -> Path:
    p = ROOT / "episodes" / name
    return p if p.exists() else REF / name


def load(name: str) -> dict:
    return json.loads(ref(name).read_text(encoding="utf-8"))


def is_mayday() -> bool:
    try:
        return json.loads((ROOT / "channel.json").read_text(encoding="utf-8")).get("brand") == "MAYDAY ATLAS"
    except FileNotFoundError:
        return False


def render_workflow() -> Path:
    """Workflow del render: en Mayday Atlas .github/workflows/cutaway-render.yml; en otro canal, motor/../.github/workflows/motor-render.yml."""
    for c in (ROOT / ".github/workflows/cutaway-render.yml", ROOT.parent / ".github/workflows/motor-render.yml"):
        if c.exists():
            return c
    return ROOT / ".github/workflows/cutaway-render.yml"


try:
    import pytest
    mayday_only = pytest.mark.skipif(not is_mayday(), reason="usa datos propios de Mayday Atlas (backlog, cifras, historial)")
except ImportError:  # pragma: no cover
    pass
