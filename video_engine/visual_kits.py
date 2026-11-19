"""Kits visuales de ORYNAX (Visual Direction Spec 1.0, §8, §12, §15–17 y §19).

Todo es determinista y sin llamadas externas:
- ERA_KITS: pistas de época para el director y piezas que serían anacronismos (se quitan y se anota).
- CATEGORY_PACKS: piezas recomendadas por tipo de caso (atraco, secuestro, fraude, ciberdelito, fuga, espionaje,
  juicio) para que el espectador reconozca el caso antes.
- protect_meaning: "protección del sentido" (§19.10). Los objetos clave de la ficha se traducen a piezas del
  catálogo; si falta una, se añade; si no existe pieza, se registra la sustitución con su gravedad (§16).
- visual_qa: lista de comprobación automática (§17): vacío, saturación, plantilla repetida, estantería genérica.
"""
from __future__ import annotations

import re

# ------------------------------------------------------------------ épocas
# (año desde, año hasta, nombre, pistas para el director, piezas imposibles en esa época)
ERA_KITS = [
    (1900, 1939, "1920s-30s", "candlestick or early desk telephones, typewriters, fedoras and overcoats, rounded black sedans, "
     "gas or early electric street lamps, brick and stone, ledgers and carbon paper, warm incandescent bulbs",
     {"computer_crt", "tv_crt", "monitors"}),
    (1940, 1959, "1940s-50s", "rotary desk phones, steel filing cabinets, wall clocks, mid-century wood desks, hats and long coats, "
     "big rounded cars, radios, tiled floors, typewritten forms", {"computer_crt", "monitors"}),
    (1960, 1979, "1960s-70s", "rotary phones, wood paneling, early TV sets, boxy sedans, fluorescent offices, "
     "paper tickets and carbon copies, warm orange-brown palette", {"computer_crt"}),
    (1980, 1989, "1980s", "beige CRT computers, floppy disks, push-button phones, dot-matrix printouts, "
     "fluorescent light, boxy cars, cork boards", set()),
    (1990, 1999, "1990s", "beige PCs with CRT monitors, fax machines, cordless phones, pagers, "
     "fluorescent offices, VHS-era TVs", set()),
    (2000, 2100, "2000s+", "flat monitors, glass offices, mobile phones, laptops, modern sedans, LED city lights", set()),
]


def era_of(sb: dict, brief: dict | None = None) -> tuple[str, str, set] | None:
    """Época de la escena: la de la ficha si trae un año; si no, la fecha del caso."""
    for txt in ((brief or {}).get("era"), (sb.get("case") or {}).get("event_date")):
        m = re.search(r"(1[89]\d\d|20\d\d)", str(txt or ""))
        if m:
            y = int(m.group(1))
            for lo, hi, name, cues, banned in ERA_KITS:
                if lo <= y <= hi:
                    return name, cues, banned
    return None


# ------------------------------------------------------------------ tipos de caso
CATEGORY_PACKS = {
    "heist": {"words": ["robbery", "heist", "vault", "stole", "stolen", "museum", "armored", "brink"],
              "items": ["safe", "cash", "briefcase", "boxes", "van", "clock", "monitors"],
              "hint": "vault door, cash bags, guard desk, getaway vehicle, wall clock"},
    "kidnapping": {"words": ["kidnap", "ransom", "abduct", "hostage"],
                   "items": ["phone", "papers", "cash", "car_sedan", "door", "radio"],
                   "hint": "ransom note, telephone, envelope, cash bundles, parked car, road map"},
    "fraud": {"words": ["fraud", "ponzi", "tax", "evasion", "investor", "embezzl", "ledger", "scheme"],
              "items": ["desk", "papers", "cabinet", "typewriter", "cash", "briefcase", "safe"],
              "hint": "ledgers, statements, deposit slips, filing cabinets, calculator, typewritten forms"},
    "cybercrime": {"words": ["virus", "worm", "hacker", "computer", "malware", "internet", "email"],
                   "items": ["computer_crt", "monitors", "desk", "papers", "boxes"],
                   "hint": "CRT monitors, floppy disks, cables, code printouts, server racks, modem"},
    "prison_escape": {"words": ["escape", "prison", "inmate", "alcatraz", "cell", "escaped"],
                      "items": ["bars", "bed", "raft", "crate", "boat", "streetlamp"],
                      "hint": "cell bars, metal bunk, vent grate, raincoat raft, flashlight, cold concrete",
                      "swap": {"boat": "raft"}},   # §15.2: una balsa no es un velero
    "espionage": {"words": ["spy", "espionage", "agent", "secret", "intelligence", "ring"],
                  "items": ["radio", "map_pinned", "papers", "desk_lamp", "briefcase", "typewriter"],
                  "hint": "shortwave radio, pinned map, coded papers, desk lamp, briefcase, shadowy office"},
    "courtroom": {"words": ["trial", "jury", "verdict", "court", "sentenced", "judge"],
                  "items": ["podium", "bench", "papers", "clock", "window"],
                  "hint": "judge's bench, jury box, wood paneling, gallery benches, verdict paper"},
}


def case_category(sb: dict) -> str | None:
    case = sb.get("case") or {}
    text = " ".join([case.get("title", ""), case.get("case_id", ""), (sb.get("narration") or {}).get("full_text", "")]).lower()
    score = {k: sum(text.count(w) for w in v["words"]) for k, v in CATEGORY_PACKS.items()}
    best = max(score, key=score.get)
    return best if score[best] > 0 else None


def kits_prompt(sb: dict) -> str:
    """Bloque de texto para el director: época, tipo de caso y errores que debe evitar (§15)."""
    lines = []
    era = era_of(sb)
    if era:
        name, cues, banned = era
        lines.append(f"ERA KIT ({name}): {cues}." + (f" Never use: {', '.join(sorted(banned))}." if banned else ""))
    cat = case_category(sb)
    if cat:
        p = CATEGORY_PACKS[cat]
        lines.append(f"CASE CATEGORY ({cat}): show {p['hint']}; prefer these blocks: {', '.join(p['items'])}.")
    lines.append(
        "AVOID: the same shelf/plant/desk filler in unrelated scenes; a character in an almost empty room unless the "
        "emptiness is the point; clutter that hides the subject; repeating 'person standing near a desk' or office-chair "
        "shots; wrong substitutions (a raft is not a sailboat, a vent is not a wall panel) and anachronistic technology.")
    lines.append(
        "In each brief list key_props in order of importance (the first is the primary story prop) and, when one of the "
        "building blocks fits, write the block name exactly (e.g. 'raft', 'safe', 'phone', 'papers', 'computer_crt').")
    return "\n".join(lines)


# ------------------------------------------------------------------ protección del sentido
# texto libre de la ficha → pieza del catálogo (la más fiel posible)
PROP_SYNONYMS = {
    "raft": "raft", "life raft": "raft", "raincoat": "raft", "boat": "boat", "sailboat": "boat",
    "safe": "safe", "vault": "safe", "strongbox": "safe",
    "cash": "cash", "money": "cash", "banknote": "cash", "bill": "cash", "currency": "cash",
    "ledger": "papers", "paper": "papers", "document": "papers", "file": "papers", "folder": "papers", "note": "papers",
    "statement": "papers", "receipt": "papers", "form": "papers", "letter": "papers", "verdict": "papers", "envelope": "papers",
    "printout": "papers", "dossier": "papers",
    "phone": "phone", "telephone": "phone", "typewriter": "typewriter", "radio": "radio", "lamp": "desk_lamp",
    "computer": "computer_crt", "crt": "computer_crt", "terminal": "computer_crt", "monitor": "monitors",
    "briefcase": "briefcase", "suitcase": "briefcase", "bag": "briefcase", "ashtray": "ashtray", "bottle": "bottle",
    "cash register": "cash_register", "clock": "clock", "map": "map_pinned", "bars": "bars", "cell": "bars",
    "window": "window", "blinds": "blinds", "mirror": "mirror", "poster": "poster", "sign": "sign",
    "car": "car_sedan", "sedan": "car_sedan", "police car": "car_police", "van": "van", "truck": "van",
    "streetlamp": "streetlamp", "street lamp": "streetlamp", "desk": "desk", "table": "table", "counter": "counter",
    "bench": "bench", "podium": "podium", "bed": "bed", "bunk": "bed", "cabinet": "cabinet", "crate": "crate",
    "box": "boxes", "barrel": "barrel", "door": "door", "fence": "fence", "tent": "tent", "phone booth": "phone_booth",
    "tv": "tv_crt", "television": "tv_crt", "stretcher": "stretcher", "rug": "rug", "coat rack": "coat_rack",
}
_WALL = {"window", "blinds", "frame", "empty_frame", "clock", "wall_shelf", "sign", "poster", "monitors", "mirror", "bars", "map_pinned"}
_TOP = {"phone", "typewriter", "desk_lamp", "papers", "cash", "bottle", "computer_crt", "cash_register", "radio", "ashtray", "briefcase"}


def to_block(text: str, catalog: set[str]) -> str | None:
    t = str(text).strip().lower()
    if t.replace(" ", "_") in catalog:
        return t.replace(" ", "_")
    for k in sorted(PROP_SYNONYMS, key=len, reverse=True):   # el sinónimo más largo primero ("police car" antes que "car")
        if re.search(rf"\b{re.escape(k)}s?\b", t):
            return PROP_SYNONYMS[k] if PROP_SYNONYMS[k] in catalog else None
    return None


def protect_meaning(sid: str, spec: dict, brief: dict, catalog: set[str]) -> list[dict]:
    """Asegura que los objetos clave estén en la escena. Devuelve los registros de sustitución (§16)."""
    out = []
    have = {i["type"] for i in spec.get("items", [])}
    for rank, prop in enumerate((brief.get("key_props") or [])[:4]):
        block = to_block(prop, catalog)
        if block is None:
            out.append({"scene_id": sid, "missing": prop, "replacement": None,
                        "meaning_changed": rank == 0, "severity": "high" if rank == 0 else "low"})
            continue
        if block in have:
            continue
        if spec.get("kind") == "exterior" and block in _WALL:
            continue   # en exteriores no hay paredes: no es un error del director
        layer = "wall" if block in _WALL else "mid"
        item = {"type": block, "layer": layer, "x": 0.5 if layer == "mid" else 0.62, "scale": 1.0, "flip": False}
        if layer == "wall":
            item["y"] = 0.35
        spec["items"].append(item)
        have.add(block)
        out.append({"scene_id": sid, "missing": prop, "replacement": block, "meaning_changed": False,
                    "severity": "low", "action": "added"})
    return out


def category_swaps(sid: str, spec: dict, category: str | None) -> list[dict]:
    """Sustituciones incorrectas típicas del tipo de caso (§15.2), p. ej. velero en lugar de balsa en una fuga."""
    swaps = (CATEGORY_PACKS.get(category or "") or {}).get("swap") or {}
    out = []
    for it in spec.get("items", []):
        if it["type"] in swaps:
            out.append({"scene_id": sid, "missing": swaps[it["type"]], "replacement": swaps[it["type"]],
                        "removed": it["type"], "reason": f"sustitución incorrecta para {category}",
                        "meaning_changed": False, "severity": "low", "action": "swapped"})
            it["type"] = swaps[it["type"]]
    return out


def remove_anachronisms(sid: str, spec: dict, banned: set[str], era_name: str) -> list[dict]:
    out = []
    keep = []
    for it in spec.get("items", []):
        if it["type"] in banned:
            out.append({"scene_id": sid, "missing": None, "replacement": None, "removed": it["type"],
                        "reason": f"anacronismo ({era_name})", "meaning_changed": False, "severity": "medium"})
        else:
            keep.append(it)
    spec["items"] = keep
    return out


# ------------------------------------------------------------------ QA visual (§17)
FILLER = {"bookshelf", "plant", "wall_shelf", "coat_rack", "floor_lamp"}
BIG = {"table", "desk", "counter", "chair", "armchair", "sofa", "bed", "bookshelf", "cabinet"}


def visual_qa(scenes: list[tuple[str, dict, dict, list]]) -> list[dict]:
    """scenes: [(scene_id, spec, brief, figures)]. Corrige lo seguro (relleno repetido) y anota el resto."""
    qa = []
    interiors = [s for s in scenes if s[1].get("kind") == "interior"]
    # §15.1 estantería genérica: la misma pieza de relleno en más de un tercio de las escenas interiores
    for filler in FILLER:
        users = [s for s in interiors if any(i["type"] == filler for i in s[1]["items"])]
        if len(interiors) >= 3 and len(users) > max(1, len(interiors) // 3):
            for sid, spec, brief, _ in users[1:]:
                key = {to_block(k, {filler}) for k in brief.get("key_props", [])}
                if filler not in key and sum(1 for i in spec["items"] if i["layer"] != "front") > 4:
                    spec["items"] = [i for i in spec["items"] if i["type"] != filler]
                    qa.append({"scene_id": sid, "check": "generic_filler", "severity": "low", "fixed": True,
                               "detail": f"'{filler}' repetido en varias escenas → quitado"})
    prev_sig = None
    for sid, spec, brief, figs in scenes:
        solid = [i for i in spec["items"] if i["layer"] != "front"]
        dens = spec.get("density", "medium")
        if dens != "low" and len(solid) < 4:
            qa.append({"scene_id": sid, "check": "too_empty", "severity": "medium", "fixed": False,
                       "detail": f"{len(solid)} piezas para densidad {dens}"})
        if len(spec["items"]) > 12:
            qa.append({"scene_id": sid, "check": "cluttered", "severity": "low", "fixed": False,
                       "detail": f"{len(spec['items'])} piezas"})
        sig = (spec.get("kind"), frozenset(i["type"] for i in solid if i["type"] in BIG), bool(figs))
        if prev_sig and sig == prev_sig and sig[1]:
            qa.append({"scene_id": sid, "check": "repeated_template", "severity": "medium", "fixed": False,
                       "detail": "mismo tipo de lugar y muebles que la escena anterior"})
        prev_sig = sig
    return qa
