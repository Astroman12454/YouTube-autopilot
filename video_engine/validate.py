"""Validación del storyboard: JSON Schema + reglas de negocio."""
from __future__ import annotations

import json
import re
from pathlib import Path

from jsonschema import Draft202012Validator

from .config import ENGINE_DIR, REPO_ROOT

SCHEMA_PATH = ENGINE_DIR / "schema" / "storyboard.v1.schema.json"

# Ritmo de narración aceptable (palabras por segundo de la duración objetivo), por idioma.
WPS_RANGE = {"es": (1.4, 2.8), "en": (1.6, 3.2)}
MIN_WPS, MAX_WPS = WPS_RANGE["es"]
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
    if sb.get("timing") == "audio_led":
        seg_scenes = {seg["scene_id"] for seg in sb["narration"].get("segments", [])}
        silent = [s["scene_id"] for s in scenes if s["scene_id"] not in seg_scenes and s.get("shot_type") != "title_card"]
        if silent:
            warnings.append(f"escenas sin narración en modo audio_led (conservan su duración): {silent}")
    orders = sorted(s["order"] for s in scenes)
    if orders != list(range(1, len(scenes) + 1)):
        errors.append("order debe ser 1..N sin huecos")

    target = sb["target_duration_s"]
    experiment = sb.get("experiment") or {}
    if experiment:
        arm = experiment["arm"]
        lo, hi = (25, 35) if arm == "A" else (40, 50)
        if not lo <= target <= hi:
            errors.append(f"experimento {arm}: objetivo {target}s fuera de {lo}–{hi}s")
        if experiment.get("approval_status") == "PENDING_PER_CLAIM_VERIFICATION":
            errors.append("experimento sin verificación independiente de cada afirmación")
    total = sum(timeline_duration(s) for s in scenes)
    for s in scenes:
        gen = s.get("generation_duration_s", s["duration_s"])
        if timeline_duration(s) > gen + 1e-6:
            errors.append(f"{s['scene_id']}: timeline_duration_s ({timeline_duration(s)}) mayor que la duración generada ({gen})")
    if sb.get("timing") != "audio_led" and abs(total - target) > target * DURATION_TOLERANCE:
        errors.append(f"la suma de escenas ({total}s) se aleja más de un 10% del objetivo ({target}s)")

    words = len(re.findall(r"\w+", sb["narration"]["full_text"]))
    wps = words / target
    lo, hi = WPS_RANGE.get(sb.get("language", "en").split("-")[0], WPS_RANGE["en"])
    if not (lo <= wps <= hi):
        errors.append(f"narración de {words} palabras para {target}s ({wps:.2f} pal/s); rango válido {lo}-{hi}")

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

    for ref in (sb.get("character") or {}).get("reference_images", []):
        if ref.get("uri") and not (REPO_ROOT / ref["uri"]).exists():
            errors.append(f"imagen de referencia no encontrada: {ref['uri']}")

    if sb.get("content_profile") == "true_crime":
        e2, w2 = validate_true_crime(sb)
        errors += e2
        warnings += w2

    from .fictional_simulation import audit as audit_fiction
    errors.extend(audit_fiction(sb))
    if errors:
        raise StoryboardError(errors)
    return warnings


# ---------------------------------------------------------------------------
# Controles editoriales para casos reales (propuesta v1.2.0)
# ---------------------------------------------------------------------------
CLAIM_STATUS = {"verified_fact", "reported_allegation", "unknown", "dramatic_reconstruction"}
REPRESENTATIONS = {"figure_with_traits", "generic_figure", "silhouette"}
RECON_TYPES = {"documented", "illustrative", "hypothetical"}
SHOT_TYPES = {"reconstruction_3d", "evidence_board", "title_card", "map", "document", "timeline", "calendar"}
JUDICIAL = {"convicted_final", "convicted_appealable", "on_trial", "charged", "investigation_open", "unsolved",
            "acquitted", "closed_no_charges"}
# Do NOT censor mild illustrated blood, red ink, drawn crime-scene stains,
# the word "knife", or a documentary's description of a murder.
# Only prohibit visually graphic detail intended to shock. Negative prompts
# such as "no exposed organs" are exclusions, not a request to render them.
GRAPHIC_VISUAL_PATTERNS = (
    r"\b(?:exposed|visible)\s+(?:internal\s+)?organs?\b",
    r"\b(?:exposed|spilling)\s+(?:entrails|intestines|guts)\b",
    r"\b(?:severed|dismembered)\s+(?:head|limb|arm|leg|body)\b",
    r"\b(?:dismemberment|decapitation|evisceration)\b",
    r"\b(?:gushing|spurting|spraying)\s+blood\b",
    r"\b(?:open|deep)\s+wound\s+(?:close[ -]?up|detail)\b",
    r"\b(?:photorealistic|hyperrealistic)\s+gore\b",
    r"\b(?:órganos\s+expuestos|vísceras\s+expuestas|desmembramiento)\b",
)


def graphic_visual_requests(text: str) -> list[str]:
    """Block explicit depiction requests, not harmless nouns or exclusions."""
    found = []
    for raw in GRAPHIC_VISUAL_PATTERNS:
        pattern = re.compile(raw, re.I)
        for m in pattern.finditer(text or ""):
            # Read only the local clause preceding the phrase. "No X" must
            # not be treated as an instruction to draw X.
            clause = re.split(r"[.;:!\n]", text[max(0, m.start()-110):m.start()])[-1].lower()
            before = " ".join(clause.split()[-7:])
            if re.search(r"\b(?:no|without|avoid|exclude|never|not|sin|evitar)\b(?:\W+\w+){0,5}\W*$",
                         before):
                continue
            found.append(m.group(0))
    return found


def validate_true_crime(sb: dict) -> tuple[list[str], list[str]]:
    errors, warnings = [], []
    sources = {s.get("source_id"): s for s in sb.get("sources", [])}
    for sid, src in sources.items():
        if not src.get("url") or not src.get("accessed_at"):
            errors.append(f"fuente {sid}: faltan url o accessed_at")
    claims = {c.get("claim_id"): c for c in sb.get("claims", [])}
    for cid, c in claims.items():
        if c.get("status") not in CLAIM_STATUS:
            errors.append(f"claim {cid}: status inválido")
            continue
        refs = c.get("source_ids", [])
        missing = [r for r in refs if r not in sources]
        if missing:
            errors.append(f"claim {cid}: fuentes inexistentes {missing}")
        if c["status"] in ("verified_fact", "reported_allegation") and not refs:
            errors.append(f"claim {cid}: {c['status']} sin fuentes")
        if c["status"] == "reported_allegation" and not c.get("attribution"):
            errors.append(f"claim {cid}: alegación sin atribución")
        if c["status"] == "verified_fact" and c.get("impact") == "high":
            srcs = [sources[r] for r in refs if r in sources]
            primary = any(x.get("primary") for x in srcs)
            groups = {x.get("independence_group", x.get("source_id")) for x in srcs}
            if not primary and len(groups) < 2:
                errors.append(f"claim {cid}: impacto alto sin fuente primaria ni dos independientes")

    case = sb.get("case", {})
    if case.get("judicial_status") not in JUDICIAL:
        errors.append("case.judicial_status inválido")
    if not case.get("judicial_status_source_ids"):
        errors.append("case: falta judicial_status_source_ids")

    persons = {p.get("person_id"): p for p in sb.get("persons", [])}
    for pid, p in persons.items():
        if p.get("role") == "convicted" and not p.get("conviction_source_ids"):
            errors.append(f"persona {pid}: condenada sin conviction_source_ids")
        if p.get("is_minor"):
            if not sb.get("editorial_flags", {}).get("minor_victim_reviewed"):
                errors.append(f"persona {pid}: menor implicado sin revisión editorial")

    cast = {c.get("cast_id"): c for c in sb.get("cast", [])}
    for cid, c in cast.items():
        rep = c.get("representation")
        if rep not in REPRESENTATIONS:
            errors.append(f"cast {cid}: representation inválida")
        if rep == "figure_with_traits":
            if not c.get("traits_source_ids"):
                errors.append(f"cast {cid}: rasgos sin traits_source_ids")
            person = persons.get(c.get("person_id"), {})
            if person.get("role") in ("accused", "suspect", "witness", "relative"):
                errors.append(f"cast {cid}: {person.get('role')} debe representarse como silhouette")

    for seg in sb["narration"].get("segments", []):
        ids = seg.get("claim_ids")
        if not ids:
            errors.append(f"segmento {seg['scene_id']}: sin claim_ids")
        for i in ids or []:
            if i not in claims:
                errors.append(f"segmento {seg['scene_id']}: claim inexistente {i}")

    for s in sb["scenes"]:
        sid = s["scene_id"]
        shot = s.get("shot_type", "reconstruction_3d")
        if shot not in SHOT_TYPES:
            errors.append(f"{sid}: shot_type inválido")
        eb = s.get("evidence_basis") or {}
        if eb.get("reconstruction_type") not in RECON_TYPES:
            errors.append(f"{sid}: falta evidence_basis.reconstruction_type")
        for i in eb.get("claim_ids", []):
            if i not in claims:
                errors.append(f"{sid}: evidence_basis con claim inexistente {i}")
        if eb.get("reconstruction_type") == "hypothetical" and not s.get("label"):
            errors.append(f"{sid}: escena hipotética sin rótulo")
        text = f"{s.get('visual_prompt', '')} {s.get('character_action', '')}".lower()
        bad = graphic_visual_requests(text)
        if bad:
            errors.append(f"{sid}: representación gráfica explícita solicitada: {bad}")
        for f in (s.get("staging") or {}).get("figures", []):
            if f.get("cast_id") not in cast:
                errors.append(f"{sid}: figura con cast_id inexistente {f.get('cast_id')}")

    style = sb.get("style", {})
    if style.get("violence_level", "none") not in ("none", "implied", "stylized_mild"):
        errors.append("style.violence_level debe ser none, implied o stylized_mild")
    d = sb.get("disclosure", {})
    if not (d.get("synthetic_visuals") is True and d.get("sources_in_description") is True and d.get("reconstruction_note")):
        errors.append("disclosure incompleto (synthetic_visuals, sources_in_description, reconstruction_note)")
    return errors, warnings
