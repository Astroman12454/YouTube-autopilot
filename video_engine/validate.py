"""Validación del storyboard: JSON Schema + reglas de negocio."""
from __future__ import annotations

import json
import re
from pathlib import Path

from jsonschema import Draft202012Validator

from .config import ENGINE_DIR, REPO_ROOT

SCHEMA_PATH = ENGINE_DIR / "schema" / "storyboard.v1.schema.json"

# Ritmo de narración aceptable (palabras por segundo de la duración objetivo).
MIN_WPS = 1.4
MAX_WPS = 2.8
DURATION_TOLERANCE = 0.10


class StoryboardError(ValueError):
    def __init__(self, errors: list[str]):
        super().__init__("; ".join(errors))
        self.errors = errors


def timeline_duration(scene: dict) -> float:
    """v1.1.0: timeline_duration_s → generation_duration_s → duration_s."""
    return scene.get("timeline_duration_s", scene.get("generation_duration_s", scene["duration_s"]))


def load_storyboard(path: str | Path) -> dict:
    with open(path, encoding="utf-8") as fh:
        return json.load(fh)


def validate_storyboard(sb: dict) -> list[str]:
    """Devuelve la lista de avisos (no bloqueantes). Lanza StoryboardError si hay errores."""
    schema = json.loads(SCHEMA_PATH.read_text(encoding="utf-8"))
    errors = [
        f"{'/'.join(map(str, e.absolute_path)) or '(raíz)'}: {e.message}"
        for e in sorted(Draft202012Validator(schema).iter_errors(sb), key=lambda e: list(e.absolute_path))
    ]
    if errors:
        raise StoryboardError(errors)

    warnings: list[str] = []
    scenes = sb["scenes"]
    ids = [s["scene_id"] for s in scenes]
    if len(ids) != len(set(ids)):
        errors.append("scene_id duplicados")
    orders = sorted(s["order"] for s in scenes)
    if orders != list(range(1, len(scenes) + 1)):
        errors.append("order debe ser 1..N sin huecos")

    target = sb["target_duration_s"]
    total = sum(timeline_duration(s) for s in scenes)
    for s in scenes:
        gen = s.get("generation_duration_s", s["duration_s"])
        if timeline_duration(s) > gen + 1e-6:
            errors.append(f"{s['scene_id']}: timeline_duration_s ({timeline_duration(s)}) mayor que la duración generada ({gen})")
    if abs(total - target) > target * DURATION_TOLERANCE:
        errors.append(f"la suma de escenas ({total}s) se aleja más de un 10% del objetivo ({target}s)")

    words = len(re.findall(r"\w+", sb["narration"]["full_text"]))
    wps = words / target
    if not (MIN_WPS <= wps <= MAX_WPS):
        errors.append(f"narración de {words} palabras para {target}s ({wps:.2f} pal/s); rango válido {MIN_WPS}-{MAX_WPS}")

    last_start = -1.0
    for seg in sb["narration"].get("segments", []):
        if seg["scene_id"] not in ids:
            errors.append(f"segmento de narración apunta a escena inexistente: {seg['scene_id']}")
        if "start_s" in seg:
            if seg["start_s"] <= last_start:
                errors.append(f"start_s no creciente en el segmento de {seg['scene_id']}")
            if seg["start_s"] >= total:
                errors.append(f"start_s {seg['start_s']} fuera del montaje ({total}s)")
            last_start = seg["start_s"]

    music = sb.get("audio", {}).get("music", {})
    if music.get("enabled"):
        ref = music.get("license_ref")
        if not ref or not (REPO_ROOT / ref).exists():
            errors.append("música activada sin license_ref válido en el repositorio")

    for s in scenes:
        for key in ("first_frame", "last_frame"):
            fr = s.get(key) or {}
            if fr.get("mode") == "reference":
                if not fr.get("uri") or not (REPO_ROOT / fr["uri"]).exists():
                    errors.append(f"{s['scene_id']}.{key}: modo reference sin imagen existente")
        if not s["visual_prompt"].isascii():
            warnings.append(f"{s['scene_id']}: visual_prompt con caracteres no ASCII (¿no está en inglés?)")

    for ref in sb["character"].get("reference_images", []):
        if ref.get("uri") and not (REPO_ROOT / ref["uri"]).exists():
            errors.append(f"imagen de referencia no encontrada: {ref['uri']}")

    if errors:
        raise StoryboardError(errors)
    return warnings
