"""QUÉ BAILE (29-12-2026, Luis: «mete todas»).

Si la frase nombra un baile, se ve ESE baile (`"dance"` en la mascota; lo dibuja `render/src/Reels.ts`). Si no lo nombra, cada vez que baila en el vídeo sale uno distinto, como los demás gestos.
Los cuatro últimos son grabaciones de personas (CMU); los demás están hechos a mano.
"""
from __future__ import annotations

import re

NAMES = {"freestyle": 0, "disco": 1, "roof": 2, "twist": 3, "russian": 4, "cabbage": 5, "chicken": 6, "charleston": 7}   # = Reels.DANCES
WORDS = [(n, re.compile(p, re.I)) for n, p in (
    ("chicken", r"\b(?:chicken dance|funky chicken)\b|\bdanc\w+ like a chicken\b"), ("russian", r"\b(?:russian|cossack|squat|kick) danc\w+\b|\bdanc\w+ like (?:a )?(?:russian|cossack)s?\b"),
    ("charleston", r"\bcharleston\b(?!,? (?:south|west|sc|wv)\b)|\bdanc\w+ like it'?s 192\d\b"), ("cabbage", r"\bcabbage patch\b|\bstir(?:s|ring)? the pot\b"), ("disco", r"\bdisco\b|\bsaturday night fever\b"),
    ("twist", r"\bdo(?:es|ing)? the twist\b"), ("roof", r"\brais(?:e|es|ing) the roof\b"))]


def told(text: str) -> str | None:
    """El baile que dice la frase."""
    return next((n for n, r in WORDS if r.search(text)), None)


def apply(ep: dict, scenes: list[dict], fps: int = 30) -> int:
    """Apunta el baile de cada plano en que se nombra. Lo escrito a mano manda. Devuelve cuántos."""
    if ep.get("format") != "humor":
        return 0
    from .spills import _mascots, sentences
    n = 0
    for sc in scenes:
        vis = sc.get("visual") or {}
        if vis.get("kind") != "info":
            continue
        for b, around in zip(vis.get("beats") or [], sentences(vis, sc.get("words") or [], sc["start"], fps)):
            for m in _mascots(b):
                if m.get("pose") == "dance" and "dance" not in m and (k := told(around)):
                    m["dance"] = k; n += 1
    return n
