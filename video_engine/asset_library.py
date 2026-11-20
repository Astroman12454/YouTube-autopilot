"""Acceso del motor a la biblioteca ORYNAX (assets/orynax, generada por tools/asset_factory).

- `background_for(sb, scene)`: fondo por capas que encaja con el lugar del plano (palabras clave + época).
- `prop_for(text)`: objeto de la biblioteca que nombra la frase (joyas, pasaporte, pistola, portátil…).
- `character_presets(role)`: presets de personaje por papel (los usa costume.py).
Si la biblioteca no está, todo devuelve None/[] y el motor sigue con sus piezas internas.
"""
from __future__ import annotations

import json
import re
from functools import lru_cache
from pathlib import Path

LIB = Path(__file__).resolve().parents[1] / "assets" / "orynax"

# palabras de la frase → objeto de la biblioteca (lo que el motor no dibuja internamente)
PROP_WORDS = [
    (r"\b(pistols?|handguns?|guns?)\b", "pistol_semi"), (r"\brevolvers?\b", "revolver"), (r"\bshotguns?\b", "shotgun"),
    (r"\brifles?\b", "rifle"), (r"\b(knife|knives|blade)\b", "knife_kitchen"), (r"\b(jewel\w*|diamonds?|necklace|rings?|gems?)\b", "jewels"),
    (r"\b(gold|bullion|ingots?)\b", "gold_bars"), (r"\bpassports?\b", "passport"), (r"\b(newspapers?|headlines?)\b", "newspaper"),
    (r"\b(laptops?|computers?)\b", "laptop"), (r"\b(floppy|disks?|diskettes?)\b", "floppy_disk"), (r"\b(tapes?|recordings?)\b", "tape_reel"),
    (r"\b(telegrams?)\b", "telegram"), (r"\b(cheques?|checks)\b", "cheque"), (r"\b(contracts?)\b", "contract"), (r"\b(tickets?)\b", "ticket"),
    (r"\b(blueprints?|floor plans?)\b", "blueprint"), (r"\b(photos?|photographs?|pictures? of)\b", "photo_bw"), (r"\b(diary|journal)\b", "diary"),
    (r"\b(poison|cyanide|arsenic|strychnine)\b", "poison_bottle"), (r"\b(syringes?|needles?)\b", "syringe"), (r"\b(ropes?)\b", "rope_coil"),
    (r"\b(crowbars?)\b", "crowbar"), (r"\b(lock ?picks?)\b", "lockpick_set"), (r"\b(masks?|balaclava)\b", "ski_mask"),
    (r"\b(fingerprints?)\b", "fingerprint_card"), (r"\b(badges?)\b", "police_badge"), (r"\b(handcuff\w*|cuffed)\b", "handcuffs"),
    (r"\b(suitcases?|luggage)\b", "suitcase"), (r"\b(duffel|duffle)\b", "duffel_bag"), (r"\b(shovels?|spades?)\b", "shovel"),
    (r"\b(phones?|telephones?)\b", "phone_rotary"), (r"\b(evidence bags?)\b", "evidence_bag"), (r"\b(reports?|files?|dossiers?)\b", "police_report"),
]


@lru_cache(maxsize=1)
def catalog() -> dict:
    p = LIB / "manifests" / "catalog.json"
    return json.loads(p.read_text(encoding="utf-8")) if p.exists() else {"props": {}, "backgrounds": {}, "characters": {}}


@lru_cache(maxsize=1)
def _characters() -> list[dict]:
    p = LIB / "manifests" / "characters.json"
    return json.loads(p.read_text(encoding="utf-8")) if p.exists() else []


def _fits(period: str, year: int | None) -> bool:
    if year is None or period == "any":
        return True
    m = re.match(r"(\d{4})?-(\d{4})?", period)
    if not m:
        return True
    a, b = int(m.group(1) or 0), int(m.group(2) or 9999)
    return a <= year <= b


def background_for(sb: dict, scene: dict, year: int | None) -> str | None:
    """Fondo de la biblioteca cuyo lugar coincide con el del plano (lugar/visual primero; la frase solo desempata)."""
    bgs = catalog().get("backgrounds", {})
    place = " ".join([str((scene.get("environment") or {}).get("location") or ""), scene.get("visual_prompt") or ""]).lower().replace("_", " ")
    seg = " ".join(g["text"] for g in (sb.get("narration") or {}).get("segments", []) if g.get("scene_id") == scene.get("scene_id")).lower()
    best, score = None, 0
    for bid, b in bgs.items():
        if not any(_fits(p, year) for p in b.get("period_fit", ["any"])):
            continue
        hit = lambda k, txt: re.search(r"\b" + re.escape(k), txt) is not None      # palabra completa (o raíz): «art» no casa con «particle»
        s = sum(2 for k in b["keywords"] if hit(k, place)) + sum(1 for k in b["keywords"] if hit(k, seg))
        if s > score and any(hit(k, place) for k in b["keywords"]):
            best, score = bid, s
    return best


def background_info(bid: str) -> dict | None:
    return catalog().get("backgrounds", {}).get(bid)


def prop_for(text: str) -> dict | None:
    props = catalog().get("props", {})
    for pat, pid in PROP_WORDS:
        if re.search(pat, text) and pid in props:
            return {"asset_id": pid, **props[pid]}
    return None


def character_presets(role: str) -> list[dict]:
    return [c for c in _characters() if c.get("role") == role]

