"""Acabado de cine en prueba (27-12-2026, Luis: «quiero que apliques esto para probar»): geometría detallada, PBR, reflejos planos, resplandor, niebla con volumen y etalonaje con lluvia."""
import json
from pathlib import Path

from cutaway.engine import validate as V

SRC = Path(V.__file__).resolve().parents[1] / "render" / "src"


def test_cine_apagado_por_defecto():
    assert "cine_look" in V.SPEC["upgrades"]
    ep = {"format": "humor", "episode_id": "2026-12-28-x", "upgrades": []}
    assert "cine_look" not in V.hook_upgrades(ep), "es una prueba: solo la lleva el episodio que la pide"
    toon = (SRC / "Toon3D.tsx").read_text(encoding="utf-8")
    assert 'const cine = cel && has("cine_look") ? cinePass(' in toon and "if (p.cine && !cine) { inCine(" in toon
    assert 'has("cine_look") ?' in (SRC / "Cel.ts").read_text(encoding="utf-8"), "sin pedirlo, el sombreado de dibujo no cambia"


def test_la_calle_de_cine_existe():
    d = json.loads((SRC / "kit_places.json").read_text(encoding="utf-8"))["places"]
    assert any(p["name"] == "neonstreet" for p in d)
