"""Portada y título (Luis, 19-12-2026, mejora 9 de 10: «portada y título probados antes de publicar»).

- `score_title(t)` puntúa de 0 a 100 un título de Short de humor con lo que funciona en el feed (lo que se ve en 1 s en el móvil):
  corto, le habla al espectador o es un POV / «What if», promete algo absurdo y concreto, sin palabras de relleno ni mayúsculas
  de clickbait. `title_tips(t)` dice qué mejorar. La ficha de publicación se rechaza por debajo de TITLE_MIN (release_rules).
- `cover_time(tl)` elige el fotograma de portada: el plano con la cara más exagerada y más acción (caída, susto, objetos que caen,
  la acción narrada) de la primera mitad, medio segundo después de empezar el beat (gesto ya completo). Antes: siempre ~1,4 s.
"""
from __future__ import annotations

import re

TITLE_MIN = 55
HOOK = re.compile(r"^(pov|what if|when|me when|you when|if you|this is|nobody|imagine|i tried|day \d+)\b", re.I)
CURIOUS = re.compile(r"\b(accidentally|somehow|suddenly|never|nobody|again|wrong|secret|illegal|banned|forbidden|became|ended up|turns into|"
                     r"marr(y|ied)|arrested|fired|army|president|millionaire|cooked|wasted|chaos|war)\b", re.I)
FILLER = re.compile(r"\b(funny|hilarious|comedy|video|watch|must|epic|insane|crazy|you won'?t believe|subscribe|part \d+)\b", re.I)
YOU = re.compile(r"\b(you|your|you're|u)\b", re.I)


def score_title(t: str) -> int:
    bare = re.sub(r"\s*#\w+", "", t).strip()
    n = len(bare)
    s = 40
    s += 15 if 18 <= n <= 48 else 6 if n <= 60 else -15
    s += 12 if HOOK.search(bare) else 0
    s += 10 if YOU.search(bare) else 0
    s += 10 if CURIOUS.search(bare) else 0
    s += 5 if re.search(r"\d", bare) else 0
    s -= 12 * len(FILLER.findall(bare))
    caps = [w for w in re.findall(r"[A-Za-z]{3,}", bare) if w.isupper() and w not in ("POV", "USA", "DMV", "HOA", "IRS", "NBA", "NFL")]
    s -= 6 * max(0, len(caps) - 1)
    s -= 8 if bare.count("!") > 1 or bare.count("?") > 1 else 0
    s -= 5 if len(re.findall(r"[\U0001F300-\U0001FAFF]", bare)) > 1 else 0
    return max(0, min(100, s))


def title_tips(t: str) -> list[str]:
    bare = re.sub(r"\s*#\w+", "", t).strip(); tips = []
    if not 18 <= len(bare) <= 48:
        tips.append("entre 18 y 48 caracteres (se lee entero en el móvil)")
    if not HOOK.search(bare):
        tips.append("empieza con un formato que engancha: «POV:», «What if…», «When you…»")
    if not YOU.search(bare):
        tips.append("háblale al espectador (you/your)")
    if not CURIOUS.search(bare):
        tips.append("promete algo absurdo y concreto (arrested, married, army, president, accidentally…)")
    if FILLER.search(bare):
        tips.append("sin relleno (funny, hilarious, crazy, watch, part 2…)")
    return tips


def _punch(b: dict) -> int:
    from .timeline import _punch as p
    return p(b)


def cover_time(tl: dict) -> float | None:
    """Fotograma de portada del humor: el beat con más acción y cara exagerada de la primera mitad (o del vídeo si no hay)."""
    fps = tl.get("fps", 30); best = (-1, None)
    total = tl.get("total_frames") or sum(s["frames"] for s in tl["scenes"])
    t0 = ((tl.get("teaser") or {}).get("frames", 0)) / fps + 0.15   # nunca el avance con «REWIND»
    for half in (True, False):
        for s in tl["scenes"]:
            if half and s["start"] > total * 0.6:
                continue
            for b in (s["visual"].get("beats") or []):
                at = s["start"] / fps + float(b.get("at", 0)) + 0.5
                if at >= (s["start"] + s["frames"]) / fps - 0.1 or at < t0:
                    continue
                sc = _punch(b) + (1 if s["start"] == 0 else 0)
                if sc > best[0]:
                    best = (sc, round(at, 2))
        if best[0] >= 2:
            break
    return best[1] if best[0] >= 2 else None
