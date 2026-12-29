"""Gestos que entienden la frase (Luis, 20-12-2026: «hay que seguir con la naturalidad»). Hasta ahora los gestos al hablar eran variados
pero no tenían que ver con lo que se dice (Natural.ts). Aquí se leen las palabras de cada beat y se marca el momento exacto de las que
piden un gesto concreto: manos a la cabeza con una mala noticia, brazos abiertos con algo enorme, pellizco con algo diminuto, contar con
los dedos con una cifra, palmas arriba en una pregunta, palma delante con «wait/stop», mano al pecho con «me/my» y señalar con «you».
El render (Natural.cueArms) lleva los brazos a esa postura con la misma curva natural y no pone gestos al azar encima.
Solo el protagonista, solo cuando habla él y en poses de hablar; como mucho 3 por beat y separados ≥ 1,3 s; «you» una vez por escena
(en los guiones en segunda persona sale en cada frase). `"cues"` escrito a mano en la mascota manda; `"auto_cues": false` lo apaga."""
from __future__ import annotations

import re

CAST2 = {"secondary", "dad", "mom", "brother", "sister", "girlfriend", "dog", "cat", "cop", "boss", "doctor", "cashier", "loretta", "mei", "grandma", "mocker", "santa", "margaret"}
TALKY = {None, "stand", "talk", "point", "shrug", "plead", "think"}
NUM = r"(one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|twenty|thirty|forty|fifty|hundred|first|second|third|twice|\d[\d,.]*)"
# (expresión sobre la palabra en minúsculas sin puntuación, gesto); el orden es la prioridad
RULES: list[tuple[str, str]] = [
    (r"(no|nope|never|broke|fired|lost|dead|gone|wrong|disaster|ruined|failed|denied|busted|bankrupt|evicted|dumped|nothing)", "bad"),
    (r"(huge|giant|massive|enormous|million|millions|billion|thousand|everything|entire|whole|forever|infinite|biggest|mansion)", "big"),
    (r"(tiny|little|small|smallest|mini|teeny|crumb|penny|cent|one-inch)", "small"),
    (NUM, "count"),
    (r"(wait|stop|hold|nah)", "stop"),
    (r"(i|me|my|mine|myself|i'm|i've)", "me"),
    (r"(you|your|you're|yours)", "you"),
]
MIN_GAP_S = 1.3
MAX_PER_BEAT = 3


def _hero(b: dict) -> dict | None:
    gs = b.get("graphic") if isinstance(b.get("graphic"), list) else [b.get("graphic")]
    return next((g for g in gs if isinstance(g, dict) and g.get("type") == "mascot" and g.get("who") not in CAST2), None)


def kind_of(word: str) -> str | None:
    if word.rstrip().endswith("?"):
        return "ask"
    w = re.sub(r"[^a-z0-9'\-]", "", word.lower())
    return next((k for rx, k in RULES if re.fullmatch(rx, w)), None)


def apply(ep: dict, scenes: list[dict], fps: int = 30) -> int:
    if ep.get("format") != "humor" or ep.get("auto_cues") is False:
        return 0
    n = 0
    for sc in scenes:
        vis = sc.get("visual") or {}
        if vis.get("kind") != "info" or sc.get("speaker"):   # habla otro: el protagonista no gesticula su frase
            continue
        beats, ws, you_used = vis.get("beats") or [], sc.get("words") or [], False
        if sc.get("turns"):   # las frases de otro (says, 21-12-2026) no las gesticula el protagonista
            tr = sc["turns"]
            ws = [w for w in ws if next((t["who"] for t in reversed(tr) if t["from"] <= w["s"]), tr[0]["who"]) == "main"]
        for k, b in enumerate(beats):
            m = _hero(b)
            if not m or not str(b.get("bg") or vis.get("bg") or "").startswith("toon_") or b.get("stage") or b.get("insert"):
                continue
            a = sc["start"] + round(float(b.get("at", 0.0)) * fps)
            z = sc["start"] + round(float(beats[k + 1].get("at", 0.0)) * fps) if k + 1 < len(beats) else 10 ** 9
            # parpadeo al acabar cada frase (20-12-2026), en cualquier pose: instante (s del beat) en que termina una palabra con . ! ?
            ends = [round((w["e"] - a) / fps, 2) for w in ws if a <= w["s"] < z and w["w"].rstrip("\"')").endswith((".", "!", "?"))]
            if ends and "pauses" not in m:
                m["pauses"] = ends
            if m.get("pose") not in TALKY or m.get("pov") or m.get("sign") or "cues" in m:
                continue
            cues: list[list] = []
            for w in ws:
                if not (a <= w["s"] < z):
                    continue
                kd = kind_of(w["w"])
                if not kd or (kd == "you" and you_used):
                    continue
                t = round((w["s"] - a) / fps, 2)
                if cues and t - cues[-1][0] < MIN_GAP_S:
                    # si choca con el anterior, se queda el de más prioridad
                    order = [r[1] for r in RULES] + ["ask"]
                    if order.index(kd) < order.index(cues[-1][1]):
                        cues[-1] = [cues[-1][0], kd]
                    continue
                if len(cues) < MAX_PER_BEAT:
                    cues.append([t, kd]); you_used = you_used or kd == "you"
            if cues:
                m["cues"] = cues; n += len(cues)

    return n
