"""Controles de guion medibles, sin intentar puntuar lo gracioso que es un chiste."""
from __future__ import annotations

import re


# Cambiar la hora, el número o la persona gramatical no constituye otro giro.
_FILLER = set("""
a an the your you yours i me my mine our we her his he she it its them their they
and or in of at to from by on out for with this that then now still again just
am are is was were be been do did have has had really very even more so but all
step rule day hour minute second week year later next another finally meanwhile
one two three four five six seven eight nine ten first third fourth fifth last
monday tuesday wednesday thursday friday saturday sunday
""".split())


def story_errors(ep: dict) -> list[str]:
    """La espiral y el POV necesitan cuatro cambios tras plantear la situación.

    Se cuentan frases, no escenas. Se permite que el remate recupere literalmente
    el arranque en un bucle. Es un mínimo de variedad léxica, no un análisis semántico.
    """
    if ep.get("format") != "humor" or not isinstance(ep.get("exp"), dict):
        return []
    lines = [line.strip() for sc in ep.get("scenes", [])
             for line in re.split(r"(?<=[.!?])\s+", str(sc.get("narration", ""))) if line.strip()]
    if not lines:
        return []
    errors = []
    last = lines[-1].lower().rstrip('"” ')
    if last.endswith("?") and re.search(r"\bor\b", last):
        errors.append("humor: la pregunta final da dos opciones. Hazla abierta y actualiza release.question.")
    fmt = ep["exp"].get("format")
    if fmt == "eight_beats":
        return errors + eight_errors(ep)
    if fmt not in ("spiral", "pov_paranoia"):
        return errors
    seen = _FILLER.copy()
    changes = 0
    for i, line in enumerate(lines):
        if line.endswith("?") and i == len(lines) - 1:
            continue   # pedir comentarios tampoco es un giro
        words = set(re.findall(r"[a-z]+", line.lower()))
        if i and words - seen:
            changes += 1
        seen.update(words)
    if changes < 4:
        errors.append(f"exp.format {fmt}: guion plano, solo {changes} frases nuevas tras el arranque. "
                      "Escribe al menos cuatro consecuencias distintas antes del cierre. Cambiar solo el día o la cifra no cuenta.")
    if re.fullmatch(r"(?:and )?(?:that['’]s (?:it|all)|the end|like and subscribe|follow (?:me )?for more)[.!]*", last):
        errors.append(f"exp.format {fmt}: cambia el cierre genérico por un remate físico que recupere el primer chiste.")
    return errors


EIGHT = {1: "la locura que en el fondo es lista", 2: "lo que está en juego", 3: "alguien que duda", 4: "el rival que parece más listo", 5: "la escalada", 6: "el desastre", 7: "«Wait… what?» con su comparación", 8: "la vuelta al principio"}
_LIKE = re.compile(r"\b(?:like|as if|basically|literally|just an?|that['’]s an?|it['’]s an?|which is (?:just )?an?|so it['’]s|turns out|you built|you made|called)\b", re.I)


def eight_errors(ep: dict) -> list[str]:
    """GUION EN OCHO TIEMPOS (C-83, 26-12-2026; estructura de `nocodehack/animation-engine`, Apache-2.0; solo en pruebas). Cada escena dice qué tiempo cuenta (`"step"`) y se mira lo que se puede medir: que
    estén los ocho y en orden, que quien duda y el rival SALGAN en plano, que el «¿qué?» traiga su comparación y que el final recupere algo del arranque. La gracia no se mide."""
    out: list[str] = []; steps: list[int] = []; by: dict[int, list[dict]] = {}
    for sc in ep.get("scenes") or []:
        v = sc.get("step"); mine = v if isinstance(v, list) else [v]
        if not mine or not all(isinstance(x, int) and not isinstance(x, bool) and x in EIGHT for x in mine):
            out.append(f"exp.format eight_beats: la escena {sc.get('id')} lleva `\"step\"` con su tiempo, de 1 a 8 (o dos seguidos: [5, 6])"); continue
        steps += mine
        for x in mine:
            by.setdefault(x, []).append(sc)
    if out:
        return out
    if steps != sorted(steps):
        out.append(f"exp.format eight_beats: los tiempos van en orden, y van {steps}")
    if missing := [f"{k} ({EIGHT[k]})" for k in EIGHT if k not in by]:
        out.append("exp.format eight_beats: falta " + ", ".join(missing))
    who = lambda sc: {m.get("who") for b in (sc.get("visual") or {}).get("beats") or [] for m in (b.get("graphic") if isinstance(b.get("graphic"), list) else [b.get("graphic")]) if isinstance(m, dict)} - {None, "earl", "rocco"}
    for k, name in ((3, "quien duda"), (4, "el rival")):
        if by.get(k) and not any(who(sc) or any(b.get("stage") or b.get("crowd") or b.get("insert") for b in (sc.get("visual") or {}).get("beats") or []) for sc in by[k]):
            out.append(f"exp.format eight_beats: en el tiempo {k}, {name} sale en plano (otro personaje en el gráfico, la gente del sitio o un plano suyo)")
    said = lambda k: " ".join(str(sc.get("narration", "")) for sc in by.get(k, []))
    if by.get(7) and not ("?" in said(7) or re.search(r"\bwait\b", said(7), re.I)):
        out.append("exp.format eight_beats: el tiempo 7 es un «Wait… what?»: alguien se para y pregunta")
    elif by.get(7) and not _LIKE.search(said(7)):
        out.append("exp.format eight_beats: al «¿qué?» del tiempo 7 le falta la comparación de andar por casa («It's a car. You built a car.»)")
    if by.get(1) and by.get(8):
        a, z = (set(re.findall(r"[a-z]{3,}", said(k).lower())) - _FILLER for k in (1, 8))
        if not a & z:
            out.append("exp.format eight_beats: el tiempo 8 vuelve al principio: repite la acción o el objeto del arranque")
    return out
