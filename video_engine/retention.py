"""Retención: revisión del guion (gancho, ritmo, estructura, repeticiones, muletillas) y selección de historias.

- `script_report(sb)`: estima la duración por frase (sin voz) y revisa la estructura recomendada para Shorts:
  0–3 s sorpresa · 3–8 s contexto · 8–15 s primera revelación · 15–22 s complicación · 22–30 s revelación principal ·
  cierre con resolución o pregunta. Objetivo 25–35 s. Devuelve hallazgos (avisos, no bloqueos) y una nota 0–100.
- `story_score(text, cast_size)`: puntúa si una historia encaja con lo que el motor sabe contar bien (pocas personas,
  objetos reconocibles, misterio técnico/desaparición/fuga) y penaliza lo que hoy sale mal (peleas, persecuciones
  complejas, multitudes, robos de arte repetidos).

Es heurístico y lo dice: la nota orienta la edición; no promete retención ni sustituye a un editor.
Uso: python -m video_engine.retention storyboards/<sb>.json [...]   ·   python -m video_engine.retention --stories
"""
from __future__ import annotations

import json
import re
import sys
from collections import Counter
from pathlib import Path

WPS = 2.55                       # palabras/s de la voz en inglés (medido en pilotos narrados: 2,4–2,7)
TARGET = (25.0, 35.0)
BEATS = [("sorpresa", 0, 3), ("contexto", 3, 8), ("primera revelación", 8, 15), ("complicación", 15, 22), ("revelación principal", 22, 30)]
AI_CLICHES = ("changed everything", "you won't believe", "shocking truth", "little did", "in a world where", "sent shockwaves",
              "the rest is history", "spine-chilling", "baffled", "unravel", "delve", "tapestry", "plot twist", "buckle up",
              "what happened next", "stay tuned", "nobody could have predicted", "forever changed", "a story that", "dark secret",
              "chilling discovery", "one thing is certain", "only time will tell", "shrouded in mystery")
SLOW_OPENERS = re.compile(r"^(in|on|during|back in|it was|this is|meet|there was|once)\b", re.I)
STOP = set("the a an and or but of to in on at by for with from was were is are be been had has have it its this that these those "
           "he she they his her their them who what when where which while then than into over after before about".split())


def _segments(sb: dict) -> list[dict]:
    return (sb.get("narration") or {}).get("segments") or []


def _content(text: str) -> list[str]:
    return [w for w in re.findall(r"[a-z']+", text.lower()) if w not in STOP and len(w) > 3]


def script_report(sb: dict) -> dict:
    segs = _segments(sb)
    out: list[dict] = []
    t, timeline = 0.0, []
    for g in segs:
        n = len(g.get("text", "").split())
        d = n / WPS + 0.25                          # pausa breve entre frases
        timeline.append({"scene_id": g.get("scene_id"), "start": round(t, 1), "end": round(t + d, 1), "words": n, "text": g.get("text", "")})
        t += d
    est = round(t, 1)
    f = lambda code, sev, detail, sid=None: out.append({"code": code, "severity": sev, "detail": detail, **({"scene_id": sid} if sid else {})})
    if not segs:
        return {"est_s": 0, "findings": [{"code": "R00", "severity": "blocking", "detail": "sin narración"}], "score": 0, "timeline": []}
    # duración objetivo
    if est > 45:
        f("R01", "warning", f"duración estimada {est}s: muy por encima del objetivo {TARGET[0]:.0f}–{TARGET[1]:.0f}s (la retención cae)")
    elif est > TARGET[1]:
        f("R01", "warning", f"duración estimada {est}s: algo larga (objetivo {TARGET[0]:.0f}–{TARGET[1]:.0f}s)")
    elif est < TARGET[0] - 3:
        f("R01", "warning", f"duración estimada {est}s: corta para contar contexto y revelación")
    # gancho
    first = timeline[0]
    if first["end"] > 3.6:
        f("R02", "warning", f"el gancho dura ~{first['end']}s ({first['words']} palabras): debe caber en 3 s", first["scene_id"])
    if SLOW_OPENERS.search(first["text"].strip()):
        f("R03", "warning", "el gancho empieza con contexto lento (fecha/lugar/«this is»): abrir con el hecho sorprendente", first["scene_id"])
    if not re.search(r"\d|\b(one|two|three|seventy|never|nobody|no one|only|again|vanish\w*|disappear\w*|unknown|secret)\b", first["text"].lower()):
        f("R04", "warning", "el gancho no tiene un dato concreto ni una contradicción (cifra, «nunca», «nadie»…)", first["scene_id"])
    # ritmo: cambios de plano frecuentes (la narración marca el corte)
    for s in timeline:
        if s["end"] - s["start"] > 5.6:
            f("R05", "warning", f"frase de {s['end'] - s['start']:.1f}s: dividir (cambio visual cada pocos segundos)", s["scene_id"])
    # estructura: en cada tramo debe empezar al menos una frase nueva (avance de la historia)
    for name, a, b in BEATS[1:]:
        if b <= est and not any(a <= s["start"] < b for s in timeline):
            f("R06", "warning", f"ningún giro entre {a}–{b}s ({name})")
    last = timeline[-1]["text"].strip()
    if not (last.endswith("?") or re.search(r"\b(still|never|remains?|unsolved|unknown|today|finally|was|became)\b", last.lower())):
        f("R07", "warning", "el cierre no resuelve ni deja una pregunta clara", timeline[-1]["scene_id"])
    # repeticiones y muletillas
    words = Counter(w for s in timeline for w in set(_content(s["text"])))
    names = {w.lower() for c in sb.get("cast", []) for w in re.findall(r"[A-Za-z']+", str(c.get("name", "")))}
    rep = [w for w, n in words.items() if n >= 3 and w not in names]
    if rep:
        f("R08", "warning", f"palabras repetidas en 3+ frases: {', '.join(sorted(rep)[:6])}")
    full = " ".join(s["text"] for s in timeline).lower()
    for c in AI_CLICHES:
        if c in full:
            f("R09", "warning", f"muletilla/cliché: «{c}»")
    score = max(0, 100 - 12 * sum(1 for x in out if x["code"] in ("R01", "R02", "R03")) - 6 * sum(1 for x in out if x["code"] not in ("R01", "R02", "R03")))
    return {"est_s": est, "target_s": list(TARGET), "findings": out, "score": score, "timeline": timeline,
            "note": "estimación sin voz (2,55 palabras/s); la duración real la fija la narración"}


# ------------------------------------------------------------------ selección de historias
GOOD = [(r"\b(disappear\w*|vanish\w*|missing|never (?:found|seen|heard))\b", 3, "desaparición"),
        (r"\b(signal|transmission|broadcast|radio|intrusion|hack\w*|worm|virus|computer|code|cipher)\b", 3, "misterio técnico/señal"),
        (r"\b(escap\w*|jailbreak|fled|breakout)\b", 3, "fuga"),
        (r"\b(strange|unexplained|unsolved|mystery|anomal\w*|unknown)\b", 2, "suceso extraño"),
        (r"\b(printout|tape|letter|note|parachute|ticket|phone|telephone|recording|map|photo\w*|key|suitcase|briefcase|clock|radio|camera|car|plane)\b", 1, "objeto reconocible")]
BAD = [(r"\b(paintings?|art theft|museum heist|masterpiece|gallery)\b", -3, "robo de arte (ya muy usado en el canal)"),
       (r"\b(fight\w*|brawl|shootout|gunfight|massacre|riot|stabb\w*|beat(?:en|ing))\b", -4, "pelea/violencia física (el motor no la anima bien y roza el gore)"),
       (r"\b(chase|pursuit|car chase|manhunt)\b", -2, "persecución compleja"),
       (r"\b(crowd|mob|protest\w*|stadium|concert|army|soldiers)\b", -3, "multitudes"),
       (r"\b(gang|cartel|mafia|family of|siblings|brothers)\b", -1, "muchos personajes")]


def story_score(text: str, cast_size: int = 1) -> dict:
    low = text.lower()
    reasons, score = [], 5
    for pat, w, why in GOOD + BAD:
        if re.search(pat, low):
            score += w
            reasons.append(f"{'+' if w > 0 else ''}{w} {why}")
    if cast_size > 3:
        score -= 2
        reasons.append(f"-2 reparto de {cast_size} personas (máx. 2 por plano)")
    elif cast_size <= 2:
        score += 1
        reasons.append("+1 reparto pequeño (1–2 personas)")
    return {"score": score, "reasons": reasons, "fit": "alto" if score >= 10 else "medio" if score >= 6 else "bajo"}


def story_score_sb(sb: dict) -> dict:
    text = " ".join([str((sb.get("case") or {}).get("title", "")), str(sb.get("title", "")),
                     " ".join(g.get("text", "") for g in _segments(sb))])
    return story_score(text, len(sb.get("cast") or []))


def main(argv: list[str]) -> int:
    root = Path(__file__).resolve().parents[1] / "storyboards"
    if argv and argv[0] == "--stories":
        rows = []
        for p in sorted(root.glob("*.json")):
            try:
                sb = json.loads(p.read_text(encoding="utf-8"))
            except ValueError:
                continue
            r = story_score_sb(sb)
            rows.append((r["score"], p.stem, r["fit"], "; ".join(r["reasons"])))
        for s, name, fit, why in sorted(rows, reverse=True):
            print(f"{s:>3}  {fit:<5} {name}  ({why})")
        return 0
    for f in argv:
        sb = json.loads(Path(f).read_text(encoding="utf-8"))
        r = script_report(sb)
        print(f"{Path(f).stem}: ~{r['est_s']}s · nota guion {r['score']}/100")
        for x in r["findings"]:
            print(f"  {x['code']} {x.get('scene_id') or ''} {x['detail']}")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
