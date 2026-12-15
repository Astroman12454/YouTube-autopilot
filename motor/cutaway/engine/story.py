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
