"""Fumado, borracho o de resaca (28-12-2026, Luis: «hay que mejorar las caras y eso de los vídeos de fumado y bebido»).

«You're so drunk you can't walk straight» salía con la cara y el andar de siempre, y fumado se le pasaba el colocón en cuanto el plano pedía
otra cara. Ahora es un ESTADO del protagonista: lo dice la historia y dura hasta que la historia diga otra cosa. Aquí se lee la narración y
se apunta en cada escena cómo va (`buzz`) y, si va borracho, en qué segundos le da el hipo (`hics`, en las pausas de la voz, nunca encima de
una palabra). La cara, el cuerpo y los andares los dibuja `render/src/Tipsy.ts`.

A mano: `"state": "drunk" | "stoned" | "hungover" | "sober"` en la mascota (o en la pieza `actor`). En el protagonista vale desde ese plano
hasta que se escriba otro; en los demás, solo en ese plano. `"hics": false` en el guion quita el hipo.
"""
from __future__ import annotations

import re

STATES = ("stoned", "drunk", "hungover", "sober")
CAST = ("dad", "mom", "brother", "sister", "girlfriend", "cop", "boss", "doctor", "cashier", "grandma", "santa", "loretta", "mei", "margaret")
_HOW = r"(?:so|too|really|absolutely|completely|totally|way too|very|still|super|pretty|a little|kinda|just|blackout|already|this)"
STONED = re.compile(rf"\bzaza\b|\bstoned\b|\bedibles?\b|\bon (?:the |some |an? |two |too many )?(?:gumm(?:y|ies)|weed)\b|\b(?:high|baked) as (?:a kite|hell)\b"
                    rf"|\b(?:you|you're|you are|you were|you get|you got|i'm|he's|earl is|rocco is) (?:{_HOW} )*(?:high|baked)\b(?! (?:up|above|school|five|in the|on the|enough|bread|cookies|a|the|some))", re.I)
DRUNK = re.compile(rf"\b(?:drunk|tipsy|plastered|sloshed|shitfaced|wasted|hammered)\b", re.I)
# «he hammered the nail», «you wasted ten years», «a drunk guy»: no es que vaya borracho él
_NOT_DRUNK = re.compile(r"(?<!got )(?<!get )(?<!gets )(?<!so )(?<!absolutely )\bhammered (?:the|a|an|it|his|her|your|my|in|into|down|nails?|at (?:the|a|your|his) (?:door|nail|wall|keys))\b|\bwasted (?:my|your|the|a|an|his|her|our|time|it|all|money|years?|\d+|one|two|three|four|five|ten|half|so)\b"
                        r"|\b(?:a|an|the|some|that|this|one|every|any|other|two|three|\d+) (?:\w+ )?(?:drunk|wasted|hammered|tipsy)(?! (?:on|as|and|again|now|too|at)\b)(?= \w)", re.I)
HANGOVER = re.compile(r"\bhung ?over\b|\bhangovers?\b", re.I)
MORNING = re.compile(r"\b(?:the next (?:morning|day)|(?:you|he|earl|rocco) wakes? up|it's morning|the morning after)\b", re.I)
SOBER = re.compile(r"\bsober(?:s|ed)?\b(?! (?:guy|friend|driver|person))|\bit (?:finally )?wears off\b|\byou come down\b", re.I)
HERO = re.compile(r"\b(?:you|you're|your|i|i'm|we|we're|earl|rocco)\b", re.I)
HIC_GAP_S, HIC_EVERY_S, HIC_FIRST_S, HIC_MAX, HIC_ROOM_S = 0.24, 4.6, 0.9, 7, 0.36   # hueco mínimo de la voz; lo que separa dos; ninguno antes; como mucho; lo que tiene que quedar de plano (si no, el bote se corta a medias)
_SAID = re.compile(r"[.!?]+")


def _sentences(text: str) -> list[str]:
    return [s.strip() for s in _SAID.split(text) if s.strip()]


def _who(sentence: str, at: int) -> str | None:
    """De quién habla esa frase: `hero`, alguien del reparto o nadie (un borracho cualquiera)."""
    before = sentence[:at].lower()
    near = [(m.end(), "hero") for m in HERO.finditer(before) if not (m.group(0).lower() == "your" and re.match(r" \w+", before[m.end():]))]   # «your uncle is drunk»: tu tío, no tú
    for c in CAST:
        near += [(m.end(), c) for m in re.finditer(rf"\b{c}\b(?!'s \w)", before)]
    near += [(m.end(), "") for m in re.finditer(r"\b(?:your|the|his|her|a|an|some) (?!whole|entire|same)(\w+)(?= (?:is|are|was|were|gets?|got|shows?|comes?|looks?)\b)", before) if m.group(1) not in CAST]
    if not near:
        return "hero" if at < 25 else None
    comma = before.rfind(",")   # «Earl finds Grandma's cookies, cooked on zaza»: el colgado es quien manda en la frase, no la última que se nombra
    return (max(near) if max(near)[0] > comma else min(near))[1] or None


def told(text: str) -> dict[str, str]:
    """Lo que cuenta esta frase: {quién: cómo va}. Quién = `hero` o el nombre del reparto."""
    out: dict[str, str] = {}
    for s in _sentences(text.replace("’", "'")):
        odd = [m.span() for m in _NOT_DRUNK.finditer(s)]
        for rx, how in ((SOBER, "sober"), (DRUNK, "drunk"), (STONED, "stoned"), (HANGOVER, "hungover")):
            for m in rx.finditer(s):
                if how == "drunk" and any(a <= m.start() < b for a, b in odd):
                    continue
                w = _who(s, m.start())
                if w:
                    out[w] = how
    return out


def _hero(b: dict) -> dict | None:
    from .gestures import CAST2
    gs = b.get("graphic") if isinstance(b.get("graphic"), list) else [b.get("graphic")]
    return next((g for g in gs if isinstance(g, dict) and g.get("type") == "mascot" and g.get("who") not in CAST2), None)


def written(vis: dict, key: str = "state") -> list[str]:
    """Los estados del protagonista escritos a mano en la escena, en orden. `key="mood"`: el ánimo «stoned» de los guiones de antes, que se usaba también para los borrachos."""
    return [str(s) for b in vis.get("beats") or [] if (s := (_hero(b) or {}).get(key)) in STATES]


def states(ep: dict) -> list[str | None]:
    """Cómo va el protagonista en cada escena."""
    scenes, now, out = ep.get("scenes") or [], None, []
    for i, sc in enumerate(scenes):
        text, vis = str(sc.get("narration") or ""), sc.get("visual") or {}
        hand, says = written(vis), told(text).get("hero")
        if hand:
            now = hand[-1]
        elif says:
            now = says
        elif now is None and written(vis, "mood"):
            now, hand = written(vis, "mood")[-1], ["mood"]
        elif now == "drunk" and MORNING.search(text):   # se despierta: ya no va borracho, va de resaca
            now = "hungover"
        out.append(None if now in (None, "sober") else now)
        if i == 1 and (hand or says) and not written(scenes[0].get("visual") or {}) and not told(str(scenes[0].get("narration") or "")).get("hero"):
            out[0] = out[1]   # «You're at the drive-thru. You don't have a car. You're absolutely cooked on zaza»: ya lo iba en el primer plano
    return out


def gait_mood(g: dict, state: str | None = None) -> str:
    """Con qué andares va (= Tipsy.gaitMood): asustado huye como cualquiera; con lo demás manda cómo va."""
    m = str(g.get("mood") or "smug")
    s = g.get("state") or state
    return m if m in ("scared", "shock") or s not in ("stoned", "drunk", "hungover") else s


def hic_times(scenes: list[dict], fps: int = 30, total: int | None = None) -> list[float]:
    """Segundos del vídeo en que le da el hipo: en los huecos de la voz con él en pantalla y borracho. Primero los finales de frase."""
    ws = [(w["s"], w["e"], str(w["w"]), sc) for sc in scenes for w in sc.get("words") or []]
    end = total if total is not None else max((e for _, e, _, _ in ws), default=0)
    cand = []
    for k, (s, e, w, sc) in enumerate(ws):
        nxt = ws[k + 1][0] if k + 1 < len(ws) else end
        gap = (nxt - e) / fps
        at = e / fps + min(0.1, gap * 0.3)
        if sc.get("buzz") != "drunk" or gap < HIC_GAP_S or not _seen(sc, e, fps) or _cut(sc, e, fps) / fps - at < HIC_ROOM_S:
            continue
        cand.append((at, gap, w.rstrip("\"')").endswith((".", "!", "?"))))
    out: list[float] = []
    for t, gap, stop in sorted(cand, key=lambda c: (-(c[1] >= 0.36), -c[2], c[0])):
        if t >= HIC_FIRST_S and t < end / fps - 1.0 and all(abs(t - u) >= HIC_EVERY_S for u in out) and len(out) < HIC_MAX:
            out.append(t)
    return sorted(round(t, 3) for t in out)


def _cut(sc: dict, frame: int, fps: int) -> int:
    """Dónde se acaba el plano de ese momento: el siguiente plano de la escena o el final de la escena."""
    ats = [sc["start"] + round(float(b.get("at", 0.0)) * fps) for b in (sc.get("visual") or {}).get("beats") or []]
    return min([a for a in ats if a > frame] + [sc["start"] + sc["frames"]])


def _seen(sc: dict, frame: int, fps: int) -> bool:
    """¿Está él en el plano de ese momento? (en los planos con la cámara puesta a mano, si es una de las piezas del sitio)"""
    vis = sc.get("visual") or {}
    b = next((b for b in reversed(vis.get("beats") or []) if sc["start"] + round(float(b.get("at", 0.0)) * fps) <= frame), None)
    if not b or b.get("stage"):
        return False
    if b.get("insert") == "plano":
        return hero_piece(str(b.get("bg") or vis.get("bg") or ""))
    if b.get("insert"):
        return False
    g = _hero(b) if b.get("graphic") is not None else next((h for q in reversed(vis["beats"][:vis["beats"].index(b)]) if (h := _hero(q))), None)
    return bool(g) and not g.get("pov")


def hero_piece(bg: str) -> bool:
    """¿Sale él en ese sitio? Como `actor`, o dentro de otra pieza (montado en el toro, al volante)."""
    from .validate import _kit_place

    def has(o: object) -> bool:
        return isinstance(o, dict) and (o.get("who") == "hero" or any(has(v) for v in o.values())) or isinstance(o, list) and any(has(v) for v in o)
    return any(has(q) or q and q[0] == "mech_bull" and len(q) > 4 and "who" not in (q[4].get("rider") or {"who": 0}) for q in _kit_place(bg))   # en el toro, si no se dice quién, él


def apply(ep: dict, scenes: list[dict], fps: int = 30) -> int:
    """`buzz` en cada escena, `hics` donde toca y `state` en quien nombra la frase («Grandma is hammered»). Devuelve cuántas escenas llevan estado."""
    if ep.get("format") != "humor":
        return 0
    from .gestures import CAST2
    others: dict[str, str] = {}
    for src, sc, st in zip(ep.get("scenes") or [], scenes, states(ep)):
        if st:
            sc["buzz"] = st
        others.update({k: v for k, v in told(str(src.get("narration") or "")).items() if k != "hero"})
        for b in (sc.get("visual") or {}).get("beats") or []:
            for g in (b.get("graphic") if isinstance(b.get("graphic"), list) else [b.get("graphic")]):
                if isinstance(g, dict) and g.get("type") == "mascot" and g.get("who") in CAST2 and g["who"] in others:
                    g.setdefault("state", others[g["who"]])
    if ep.get("hics") is not False:
        for t in hic_times(scenes, fps):
            sc = next(s for s in reversed(scenes) if s["start"] / fps <= t)
            sc.setdefault("hics", []).append(t)
    return sum(1 for s in scenes if s.get("buzz"))
