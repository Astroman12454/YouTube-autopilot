"""Gags automáticos (Luis, 19-12-2026: «sigue con mejoras»): si la frase de un beat 3D del humor cuenta algo que tiene efecto de dibujos
(explota, se electrocuta, se enamora, se hace rico, se duerme, se muere, se congela, sale volando con globos, va al cielo o al infierno,
le salen clones, sueña, flashback, canta, se le va la cabeza…) y el guion no lo puso, el motor lo pone. Como «lo que se narra se ve», pero
para los gags. Como mucho 1 por beat y 3 por vídeo; nunca en beats con insert o stage, ni si el beat ya lleva ese campo.
`"auto_gags": false` en el episodio lo apaga. Lo que se añade queda en `visual.auto_gags` (para el manifest y las pruebas)."""
from __future__ import annotations

import re

# (expresión de la narración, campo, valor); campo "take" va en la mascota, el resto en el beat
RULES: list[tuple[str, str, object]] = [
    (r"\bexplod\w*|\bblows? up\b|\bblew up\b|\bkaboom\b", "fx", "boom"),
    (r"\belectrocut\w*|\bzapped\b|\bstruck by lightning\b|\btased\b", "fx", "zap"),
    (r"\bclones?\b|\bcopies of you\b|\b(ten|twenty|fifty|hundred) of you\b", "fx", "clones"),
    (r"\bfall(s|ing)? asleep\b|\bnap(s|ping)?\b|\bfell asleep\b", "fx", "zzz"),
    (r"\bsing(s|ing)?\b|\bsang\b|\bkaraoke\b", "fx", "notes"),
    (r"\bfall(s|ing)? in love\b|\bfell in love\b|\bcrush on\b", "take", "heart_eyes"),
    (r"\bjackpot\b|\bmillionaire\b|\bbillionaire\b|\bfilthy rich\b", "take", "money_eyes"),
    (r"\byou die\b|\bdies\b|\byou'?re dead\b|\bpass(es)? out\b|\bfaint(s|ed)?\b", "take", "soul"),
    (r"\bfreez(e|es|ing)\b|\bfroze(n)?\b", "take", "frozen"),
    (r"\bfloat(s|ing)? away\b|\bballoons?\b", "take", "float"),
    (r"\bheaven\b|\bangel\b", "take", "angel"),
    (r"\bhell\b|\bdevil\b", "take", "devil"),
    (r"\bmind ?blown\b|\bbig brain\b|\bgalaxy brain\b", "take", "bighead"),
    (r"\bsquash(ed|es)?\b|\bflattened\b|\bsteamroll\w*", "take", "flat"),
    (r"\bfurious\b|\blivid\b|\bsteaming\b", "take", "steam"),
    (r"\bspeechless\b|\bjaw drops?\b", "take", "jaw_drop"),
    (r"\bfireworks?\b|\bnew year'?s eve\b", "fx", "fireworks"),
    (r"\bmakes? it rain\b|\bdrowning in (cash|money)\b|\bthrows? money\b", "fx", "cash"),
    (r"\blottery\b", "take", "money_eyes"),
    (r"\bshrinks?\b|\bshrunk\b|\bthe size of a\b", "take", "tiny"),
    (r"\bbursts? into flames\b|\bon fire\b|\bburnt to a crisp\b", "take", "burnt"),
    (r"\bdream(s|ing|ed|t)?\b", "dream", True),
    (r"\bflashback\b|\bback in 19[0-6]\d\b|\bin 18\d\d\b|\bin 19[0-4]\d\b", "grade", "oldfilm"),
]
MAX_PER_VIDEO = 3


def _mascot(b: dict) -> dict | None:
    gs = b.get("graphic") if isinstance(b.get("graphic"), list) else [b.get("graphic")]
    return next((g for g in gs if isinstance(g, dict) and g.get("type") == "mascot" and g.get("who") in (None, "earl")), None)


def beat_texts(vis: dict, ws: list[dict], start: int, fps: int) -> list[str]:
    beats = vis.get("beats") or []
    out = []
    for k, b in enumerate(beats):
        a = start + round(float(b.get("at", 0.0)) * fps)
        z = start + round(float(beats[k + 1].get("at", 0.0)) * fps) if k + 1 < len(beats) else 10 ** 9
        out.append(" ".join(w["w"] for w in ws if a <= w["s"] < z).lower())
    return out


def apply(ep: dict, scenes: list[dict], fps: int = 30) -> int:
    if ep.get("format") != "humor" or ep.get("auto_gags") is False:
        return 0
    n = 0
    for sc in scenes:
        vis = sc.get("visual") or {}
        if vis.get("kind") != "info":
            continue
        texts = beat_texts(vis, sc.get("words") or [], sc["start"], fps)
        for b, text in zip(vis.get("beats") or [], texts):
            if n >= MAX_PER_VIDEO:
                return n
            bg = str(b.get("bg") or vis.get("bg") or "")
            m = _mascot(b)
            if not bg.startswith("toon_") or b.get("insert") or b.get("stage") or not m:
                continue
            for rx, field, val in RULES:
                if not re.search(rx, text):
                    continue
                if field == "take":
                    if m.get("take") or (val == "soul" and m.get("pose") not in ("lie", "fall", None, "stand")):
                        continue
                    m["take"] = val
                elif b.get(field) is not None or (field == "dream" and b.get("tbc")):
                    continue
                else:
                    b[field] = val
                vis.setdefault("auto_gags", []).append({"field": field, "value": val, "text": text[:60]})
                n += 1
                break
    return n
