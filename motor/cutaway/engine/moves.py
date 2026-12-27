"""Movimientos que se ven hacer (27-12-2026, F-14 a F-16; Luis: «tiene que verse como un mundo real»).

Con «te sientas» ya salía sentado, lo que cogía de la mesa le salía de detrás de la espalda y las escaleras no existían. Aquí se lee la
frase de cada plano y se apunta en la mascota qué está haciendo (`does`); lo dibuja `render/src/Moves.ts`. Lo escrito a mano manda.
"""
from __future__ import annotations

import json
import re
from functools import lru_cache
from pathlib import Path

SIT = re.compile(r"\b(?:(?:sit|plop|flop|slump|sink)s?|sat|sank|collapses?) (?:right |back |yourself |himself )?(?:down|into)\b|\b(?:takes?|took) (?:a|your|his|the) seat\b")
_WHOSE = r"(?:the |your |those |these |his |her |their |all |every |basement |front |back |of |\w+'s? )*"
STAIRS = re.compile(rf"\b(?:up|down|climb(?:s|ing|ed)?) {_WHOSE}(?:stairs|steps|staircase|stairway)\b"
                    r"|\b(?:go|run|walk|head|sneak|race|climb|march|rush|storm|come|creep|tiptoe)(?:es|s)?(?: back| right| all the way)? (?:upstairs|downstairs)\b(?! neighbo)")
DOWN = re.compile(rf"\bdown {_WHOSE}(?:stairs|steps|staircase|stairway)\b|\bdownstairs\b")
FROM = re.compile(r"\b(?:off|from) (?:of )?(?:the|your|a|his|her|my|their|\w+'s?) (?:\w+ ){0,2}?(table|countertop|counter|desk|nightstand|dresser|bar|workbench)\b")
TABLES = {"table", "desk", "nightstand", "workbench"}

STEPS, STEP_LAND = 5, 0.86   # = Moves.ts (peldaños y en qué momento de la zancada pisa)


def climb_times(dur: float, hurry: bool = False) -> list[float]:
    """Cuándo pisa cada peldaño (s desde que empieza el plano) = Moves.climbU."""
    rate = max(3.6 if hurry else 1.5, min(5 if hurry else 3, (STEPS + 1) / max(1.0, dur - 0.35)))
    return [round(t, 3) for n in range(STEPS + 1) if (t := 0.08 + (n + STEP_LAND) / rate) < dur - 0.05]


@lru_cache(maxsize=1)
def _with_stairs() -> frozenset[str]:
    """Sitios que ya tienen su escalera: no se pone otra."""
    d = json.loads((Path(__file__).resolve().parents[1] / "render" / "src" / "kit_places.json").read_text(encoding="utf-8"))
    return frozenset(k for k, v in d.items() if "stair" in json.dumps(v))


def does(pose: str, text: str, g: dict, alone: bool, place: str = "") -> str | None:
    if pose == "sit" and SIT.search(text):
        return "sit_down"
    if pose in ("walk", "run", "climb", "sneak") and not (g.get("path") or g.get("ride")) and place not in _with_stairs() and (pose == "climb" or STAIRS.search(text)):
        return "stairs_down" if DOWN.search(text) else "stairs_up"
    if pose == "grab" and g.get("prop") and alone and (m := FROM.search(text)):
        return "from_table" if m.group(1) in TABLES else "from_counter"
    return None


def apply(ep: dict, scenes: list[dict], fps: int = 30) -> int:
    if ep.get("format") != "humor":
        return 0
    from .gags import beat_texts
    n = 0
    for sc in scenes:
        vis = sc.get("visual") or {}
        if vis.get("kind") != "info":
            continue
        for b, text in zip(vis.get("beats") or [], beat_texts(vis, sc.get("words") or [], sc["start"], fps)):
            bg = str(b.get("bg") or vis.get("bg") or "")
            if not bg.startswith("toon_") or b.get("insert") or b.get("stage") or b.get("door"):
                continue
            gs = b.get("graphic") if isinstance(b.get("graphic"), list) else [b.get("graphic")]
            who = [g for g in gs if isinstance(g, dict) and g.get("type") == "mascot"]
            for g in who:
                if g.get("does") is None and (d := does(str(g.get("pose") or ""), re.sub(r"[^\w' ]+", " ", text).replace("  ", " "), g, len(who) == 1, bg.removeprefix("toon_"))):
                    g["does"] = d
                    n += 1
                if str(g.get("does") or "").startswith("stairs") or g.get("pose") == "climb":
                    b["nudge"] = False   # se va de un lado a otro del cuadro: el corte de cerca le partía por el borde
    return n
