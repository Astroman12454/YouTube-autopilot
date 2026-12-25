"""La hora que dice la historia (25-12-2026; Luis: «cómo se ve el cielo, el sol, la luna, los fondos, todo eso»).

«It's 3 AM» salía con el sol entrando por la ventana cuando el guion no ponía `time_of_day`. Ahora, sin escribir nada:
  · la tarjeta de hora (`timecard`), la frase que se oye o el titular dicen la hora (3 AM, midnight, at night, the lights go out, sunset…)
    y el beat se lleva su `time_of_day`: cielo, ventanas, luz y grillos;
  · si además queda a oscuras (lights off, the house is asleep, sneak…) y es una sala, `lights: "off"`: solo la luna y lo que dé luz;
  · la hora vale para toda la frase y se mantiene mientras siga el mismo sitio, hasta que otra frase diga otra cosa (morning, 3 PM, two hours later, now…);
    la de una tarjeta vale para su escena, y si el sitio nuevo dice la suya un beat después («IT'S 3 PM»), manda esa desde el principio.
  · y el tiempo igual: «it starts snowing», «in the pouring rain», «a thunderstorm hits» ponen `weather`; dentro de una sala con ventanas, cae al otro lado del cristal.
Lo escrito a mano manda siempre (`"time_of_day": "day"` fuerza el día) y `"auto_hour": false` en el episodio lo apaga."""
from __future__ import annotations

import re

_NUM = {w: i + 1 for i, w in enumerate("one two three four five six seven eight nine ten eleven twelve".split())}
CLOCK = re.compile(rf"\b(\d{{1,2}}|{'|'.join(_NUM)})(?::(\d{{2}})| (?:thirty|fifteen|o'clock))?\s?([ap])\.?\s?m\b", re.I)
SMALL_HOURS = re.compile(r"\b(?:[1-5]|one|two|three|four|five) (?:o'clock )?in the morning\b", re.I)
NIGHT = re.compile(
    r"\b(?:midnight|tonight|bedtime|moonlight|nighttime|middle of the night"
    r"|(?:at|all|last|that|one|every|every single|each|the first|the whole|by|in the) night"
    r"|(?:goes?|went|gets?|is|are|was|it's|in the) (?:pitch |completely )?dark"
    r"|lights? (?:goes? |go |went |are |were )?(?:out|off)|power (?:goes|went|is) out|blackout"
    r"|(?:everyone|everybody|house|family|town|street|neighborhood) (?:is |was |are )?(?:fast )?(?:asleep|sleeping))\b", re.I)
SUNSET = re.compile(r"\b(?:sunset|sundown|dusk|golden hour)\b", re.I)
DAY = re.compile(r"\b(?:morning|sunrise|dawn|noon|midday|afternoon|lunch ?time|breakfast|daylight|wak(?:e|es|ing) up)\b", re.I)
JUMP = re.compile(r"\b(?:later|meanwhile|now|ago|(?:the )?next (?:day|week|month|year)|then one day|(?:day|week|month|year) (?:one|two|three|four|five|six|seven|\d+)"
                  r"|by (?:monday|tuesday|wednesday|thursday|friday|saturday|sunday))\b", re.I)
DARK = re.compile(r"\b(?:dark|lights? (?:goes? |go |went |are |were )?(?:out|off)|power (?:goes|went|is) out|blackout|asleep|sleeping|sneak(?:s|ing)?|tip-?toe(?:s|ing)?|quietly|one sound)\b", re.I)
OUT = re.compile(r"\b(?:lights? \w* ?(?:out|off)|power (?:goes|went|is) out|blackout)\b", re.I)
# sitios con su propio cielo o sin él: ahí la noche no pinta nada
NO_SKY = re.compile(r"moon|space|mars|galax|orbit|heaven|hell|underwater|ocean|cave|pixel|dream|simul|brain|inside|club|disco|rave", re.I)


_SKY_WORDS = [   # (expresión, tiempo)
    (re.compile(r"\b(?:thunderstorm|hurricane|(?:a|the|this) (?:huge |giant |massive |sudden )?storm (?:hits|rolls|is coming|comes|arrives|starts|begins|outside))\b", re.I), "storm"),
    (re.compile(r"\b(?:snowing|snowfall|blizzard|snowstorm|(?:starts?|started|begins?) to snow|in the snow|snow (?:is |starts? |keeps |begins? )?fall(?:s|ing)?|winter snow)\b", re.I), "snow"),
    (re.compile(r"\b(?:raining(?= (?:again|outside|hard|in|on|and|when|while|all|for|so|cats)\b|[^\w ]|$)|downpour|pouring rain|(?:starts?|started|begins?) to (?:rain|pour)|in the rain|(?:it|the rain) (?:rains|pours)|rain (?:is |starts? |keeps |begins? )?fall(?:s|ing)?|rainy)\b", re.I), "rain"),
    (re.compile(r"\b(?:the wind (?:blows|picks up|howls|takes)|a gust of wind|windy)\b", re.I), "wind")]
CLEAR = re.compile(r"\b(?:the (?:rain|snow|storm) (?:stops|ends|is over)|the sun (?:comes|is) (?:out|back)|sunny)\b", re.I)


def weather_of(text: str) -> str | None:
    """`rain`, `snow`, `storm`, `wind` o None. «Make it rain» es dinero y «he storms out» es un enfado."""
    t = re.sub(r"\bmak\w+ it (?:rain|snow)\b|\brain(?:s|ing)? (?:check|money|cash|men)\b|\bbrainstorm\w*", " ", text or "", flags=re.I)
    return next((w for rx, w in _SKY_WORDS if rx.search(t)), None)


def hour_of(text: str) -> str | None:
    """`night`, `sunset`, `day` o None (no dice la hora). Un reloj manda sobre las palabras."""
    t = text or ""
    m = CLOCK.search(t)
    n = (int(m.group(1)) if m.group(1).isdigit() else _NUM[m.group(1).lower()]) if m else 0
    if 1 <= n <= 12:
        h = n % 12 + (12 if m.group(3).lower() == "p" else 0) + int(m.group(2) or 0) / 60
        return "night" if h < 5.5 or h >= 20.5 else "sunset" if 17.5 <= h < 20.5 else "day"
    for rx, name in ((SMALL_HOURS, "night"), (SUNSET, "sunset"), (NIGHT, "night"), (DAY, "day")):
        if rx.search(t):
            return name
    return None


def _sentences(sc: dict) -> list[tuple[int, int, str]]:
    """Las frases de la escena: (fotograma de su primera palabra, el de la última, texto)."""
    out: list[tuple[int, int, str]] = []
    now: list[dict] = []
    ws = sc.get("words") or []
    for i, w in enumerate(ws):
        now.append(w)
        end = w["w"].rstrip("\"')").endswith((".", "!", "?", "…"))
        if end and re.fullmatch(r"[ap]\.m\.", w["w"], re.I) and i + 1 < len(ws) and ws[i + 1]["w"][:1].islower():
            end = False   # «at 3 a.m. their daughter…»
        if end or i + 1 == len(ws):
            out.append((now[0]["s"], now[-1]["s"], " ".join(q["w"] for q in now)))
            now = []
    return out


def _spoken(sc: dict, beats: list[dict], k: int, fps: int) -> str:
    """Las frases ENTERAS que se oyen durante el beat: «The whole house | is asleep» se parte en dos planos, y los dos son de noche."""
    a = sc["start"] + round(float(beats[k].get("at", 0.0)) * fps)
    z = sc["start"] + round(float(beats[k + 1].get("at", 0.0)) * fps) if k + 1 < len(beats) else 10 ** 9
    return " ".join(t for s, e, t in _sentences(sc) if e >= a and s < z)


def _same_place(a: str, b: str) -> bool:
    """El mismo sitio o dos de la misma historia (los sitios hechos para un vídeo empiezan igual: popkitchen, popfridge, popoven)."""
    a, b = a.split("_")[1] if "_" in a else a, b.split("_")[1] if "_" in b else b
    return a == b or (a[:3] == b[:3] and min(len(a), len(b)) > 4)


def _weather(ep: dict, scenes: list[dict], fps: int, base, indoor_sets, windowed_sets) -> int:
    inside, glass, n = None, None, 0
    now: tuple[str, str] | None = None   # (tiempo, sitio)
    for sc in scenes:
        vis = sc.get("visual") or {}
        beats = vis.get("beats") or []
        for k, b in enumerate(beats if vis.get("kind") == "info" else []):
            bg = str(b.get("bg") or vis.get("bg") or "")
            words = f"{b.get('timecard') or ''} {_spoken(sc, beats, k, fps)} {b.get('head', '')} {b.get('hi', '')}"
            w = weather_of(words)
            if b.get("weather") or not bg.startswith("toon_") or b.get("insert"):
                now = None if b.get("weather") else now
                continue
            if w:
                now = (w, bg)
            elif now and (CLEAR.search(words) or JUMP.search(words) or now[1] != bg):
                now = None
            if not now or NO_SKY.search(bg):
                continue
            inside = inside if inside is not None else indoor_sets()
            glass = glass if glass is not None else windowed_sets()
            if base(bg) in inside and (now[0] == "wind" or base(bg) not in glass):
                continue
            b["weather"] = now[0]
            n += 1
    return n


def apply(ep: dict, scenes: list[dict], fps: int = 30) -> int:
    if ep.get("format") != "humor" or ep.get("auto_hour") is False:
        return 0
    from .validate import _toon_base, indoor_sets, windowed_sets
    indoor, n = None, 0
    n += _weather(ep, scenes, fps, _toon_base, indoor_sets, windowed_sets)
    state: tuple[str, bool, str, bool] | None = None   # (hora, a oscuras, sitio, venía de una tarjeta)
    for sc in scenes:
        vis = sc.get("visual") or {}
        beats = vis.get("beats") or []
        if vis.get("kind") != "info":
            state = None
            continue
        if state and state[3]:
            state = None   # «THURSDAY 3:12 AM» es de ese momento, no del resto del vídeo
        place = [str(b.get("bg") or vis.get("bg") or "") for b in beats]
        said = [_spoken(sc, beats, k, fps) for k in range(len(beats))]
        title = [f"{b.get('head', '')} {b.get('hi', '')}" for b in beats]
        card = [str(b.get("timecard") or "") for b in beats]
        hour = [hour_of(card[k]) or hour_of(said[k]) or hour_of(title[k]) for k in range(len(beats))]
        for k, b in enumerate(beats):
            bg, words = place[k], f"{card[k]} {said[k]} {title[k]}"
            dark = bool(DARK.search(words))
            if not bg.startswith("toon_"):
                state = None
                continue
            if b.get("time_of_day"):   # lo escrito a mano manda; a oscuras solo si la frase apaga la luz
                state = None
                if b["time_of_day"] == "night" and not b.get("lights") and OUT.search(words):
                    indoor = indoor if indoor is not None else indoor_sets()
                    if _toon_base(bg) in indoor:
                        b["lights"] = "off"
                continue
            now = hour[k]
            if not now and (k == 0 or place[k - 1] != bg):   # sitio nuevo: ¿dice su hora enseguida?
                j = k + 1
                while j < len(beats) and place[j] == bg and not hour[j]:
                    j += 1
                now = hour[j] if j < len(beats) and place[j] == bg and card[j] else None
            if now:
                state = (now, dark, bg, bool(hour_of(card[k])))
            elif state and (JUMP.search(words) or not (state[2] == bg or k and _same_place(state[2], bg))):
                state = None
            elif state:
                state = (state[0], state[1] or dark, bg, state[3])
            if not state or state[0] == "day" or NO_SKY.search(bg):
                continue
            b["time_of_day"] = state[0]
            n += 1
            if state[0] == "night" and state[1] and not b.get("lights"):
                indoor = indoor if indoor is not None else indoor_sets()
                if _toon_base(bg) in indoor:
                    b["lights"] = "off"
    return n
