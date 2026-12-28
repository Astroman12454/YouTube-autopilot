"""CAÍDAS Y RESBALONES (28-12-2026, Luis: «hay que mejorar las caídas y los resbalones y eso»).

Había una sola caída para todo: tieso como un tablón, girando alrededor de los pies. Aquí se lee la frase y se elige la que cuenta —resbala, tropieza, se cae de plano, se desmaya, sale despedido, cae de lo alto, rueda,
patina o casi se cae— y se apunta en la mascota (`"spill"`); la dibuja `render/src/Spills.ts`. Con los mismos segundos de cada golpe se ponen los sonidos, también los de quien actúa en un plano puesto a mano (`seq`).
En el guion basta con `"pose": "fall"`; a mano, cualquiera de `NAMES` («slip», «trip», «faint»…) y manda lo escrito.
"""
from __future__ import annotations

import re

FPS = 30
# Con qué nombres se pide = Spills.ts SPILL_POSE. `fall`: la que diga la frase
NAMES = {"fall": "slip", "slip": "slip", "trip": "trip", "faceplant": "plank", "faint": "faint", "knocked": "blast", "splat": "splat", "tumble": "tumble", "slide": "slide", "almost_fall": "close"}
POSES = tuple(n for n in NAMES if n != "fall")
KINDS = ("slip", "trip", "plank", "faint", "blast", "splat", "tumble", "slide", "close")
# Fotograma de cada golpe y con qué fuerza = Spills.ts SPILLS.hits
HITS = {"slip": ((15, 1), (21, 0.45)), "trip": ((21, 1), (32, 0.5)), "plank": ((20, 1), (25, 0.5)), "faint": ((21, 0.3), (27, 1), (46, 0.25)), "blast": ((13, 1), (24, 0.5)), "splat": ((11, 1), (21, 0.45)),
        "tumble": ((7, 0.6), (15, 0.6), (23, 0.6), (32, 0.8)), "slide": (), "close": ()}
COVER = {"slip": 9, "trip": 14, "plank": 17, "faint": 14, "blast": 8, "splat": 7, "tumble": 12, "slide": 4, "close": 8}   # en qué fotograma empieza si abre el vídeo
SCRAMBLE = ((1.9, 14), (1.5, 8))                                    # cuánto corre en el sitio antes de resbalar, según lo que dure el plano (s, fotogramas)
SUDDEN = ("banana", "soap", "toy")                                  # …salvo si pisa algo de golpe
HASTE, BY = 1.7, {"tumble": 24}                                     # lo más que se acelera para que el golpe quepa en un plano corto
CUT_LEAD, ACTOR_LEAD = 0.1, 0.3                                     # = InfoScene.CUT_LEAD y KitSets.play: el gesto entra ya empezado

_DAY = r"(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday)"
_WHO = r"(?:you|him|her|me|them|it|rocco|earl|gary|\w+)"
WORDS: list[tuple[str, str]] = [
    ("faint", r"\bpass(?:es|ed)? out\b|\bfaint(?:s|ed|ing)?\b|\bblack(?:s|ed)? out\b|\blos(?:es|t|e) consciousness\b|\bdrops? dead\b|\bout cold\b|\bcollaps(?:e|es|ed)\b(?! into)|\b(?:your|his|her|my) (?:knees|legs) (?:buckle|give (?:out|way)|gave (?:out|way))"),
    ("close", r"\b(?:almost|nearly) (?:falls?|fell|slips?|slipped|trips?|tripped|wipes? out)\b|\b(?:catch(?:es)?|caught) (?:your|his|her|my) balance\b|\b(?:wobbl|teeter)\w+\b"),
    ("plank", r"\bface[- ]?(?:plants?|first|down)\b|\bflat on (?:your|his|her|my) face\b|\btimber\b|\bso do(?:es)? (?:you|he|she|rocco|earl)\b|\b(?:drops?|falls?|goes down) like\b|\btoo tired\b|\bexhausted\b"),
    ("tumble", r"\btumbl(?:e|es|ed|ing)\b|\broll(?:s|ed|ing)? (?:all the way |right )?(?:down|away|off|into)\b|\bdown (?:the|your|a|his|her|all the)(?: \w+)? (?:stairs|steps|hill|escalator|slope|mountain)\b|\bsomersaults?\b"),
    ("trip", r"\btrip(?:s|ped|ping)?\b(?! to\b)|\bstumbl\w+\b|\bsprinklers?\b|\bcan'?t (?:even )?walk\b|\b(?:catch(?:es)?|caught) (?:your|his|her|my) foot\b|\bmistake\b"),
    ("slide", r"\b(?:slid(?:e|es|ing)?|skid(?:s|ded|ding)?|glid(?:e|es|ed|ing)) (?:right |all the way |straight |down |back )?(?:across|down|past|through|into|along|home)\b"),
    ("slip", r"\bslip(?:s|ped|pery|ping)?\b|\b(?:black |the |on |thin )ice\b|\bicy\b|\bbananas?\b|\bwet floor\b|\bsoap\w*\b|\bpuddles?\b|\bmopp\w+\b|\bskat\w+\b|\bgreas\w+\b|\bwax\w*\b"),
    ("splat", rf"\b(?:crash[- ])?land(?:s|ed|ing)?\b|\b(?:falls?|fell|drops?|dropped|jumps?|jumped) (?:\w+ )?(?:from|out of|off|through)\b|\bout (?:of )?(?:the|a|your|his) window\b|\bfrom the (?:sky|roof|ceiling)\b|\bparachut\w+\b|\b(?:arriv|board|wake up|wakes up)\w*(?: on)? {_DAY}\b"),
    ("blast", rf"\bexplo\w+\b|\bblast\w*\b|\bbl(?:ow|ows|ew|own) (?:you |him |her |me )?(?:up|away|back|out)\b|\bkick(?:s|ed)? back\b|\bknock(?:s|ed)? (?:{_WHO} )?(?:down|over|back|out)\b|\b(?:hit|hits|punch\w*|tackl\w+|push\w*|shov\w+|kick\w*|headbutt\w*) (?:you|him|her|me)\b"
              r"|\b(?:slam|smash|crash|bump|run|runs|ran|walk|walks|fly|flies|sprint)\w* (?:\w+ )?(?:into|through|straight into)\b|\binto (?:a|the) (?:\w+ )?(?:wall|door|tree|pole|glass)\b|\bairbag\b|\bbounc\w+ (?:back|off)\b"),
]
_WORDS = [(k, re.compile(p, re.I)) for k, p in WORDS]
# Con qué se resbala o tropieza, si la frase lo nombra: se ve en el suelo y él lo pisa = SlipThings.THINGS. `"thing"` a mano manda; `"thing": ""`, nada
SLIPS_ON = (("banana", r"\bbananas?\b"), ("soap", r"\bsoap\w*\b"), ("ice", r"\bblack ice\b|\bicy\b|\b(?:on|of) (?:the |some |a patch of )?ice\b"), ("puddle", r"\bpuddles?\b|\bwet floor\b|\bmopp\w+\b|\bspill(?:s|ed)?\b"), ("toy", r"\btoy (?:car|truck)s?\b|\btoys?\b"))
TRIPS_ON = (("sprinkler", r"\bsprinklers?\b"), ("toy", r"\btoys?\b"), ("rock", r"\b(?:over|on|a|the) (?:\w+ )?(?:rocks?|stones?|boulders?)\b"))
THINGS = tuple(dict.fromkeys(n for n, _ in SLIPS_ON + TRIPS_ON))
ICED = re.compile(r"ice|rink|snow|sled|pond", re.I)                  # todo el suelo es hielo: un charco helado encima no se ve
# Lo que cuesta un dineral, o la mala noticia, no le tira: le desmaya
BILL = re.compile(r"\b(?:paying|bill|bills|price|costs?|insurance|total|invoice|rent|deductible|fees?|dollars|tuition|receipt|taxes|owe|owes)\b|\$\d", re.I)
LANDS = re.compile(r"\bland(?:s|ed|ing)?\b|\b(?:falls?|fell|drops?|dropped|jumps?|jumped)\b|\bparachut\w+|\bfrom the (?:sky|roof|ceiling)\b", re.I)
OUT = re.compile(r"\bpass(?:es|ed)? out\b|\bfaint(?:s|ed)?\b|\bblack(?:s|ed)? out\b|\bcollaps(?:es|ed|e)\b(?! into)|\bdrops? dead\b|\bout cold\b", re.I)
FLOOR = {"lie", "sleep", "dead", "faint", "fall", *POSES}


def told(text: str) -> str | None:
    """La caída que dice la frase con todas las letras."""
    return next((k for k, r in _WORDS if r.search(text)), None)


def kind(text: str, mood: str = "", place: str = "", nth: int = 0, state: str | None = None, around: str = "", inside: bool = False) -> str:
    """Qué caída cuenta el plano: lo que se oye en él, y si no lo dice, su frase entera (`around`: «You arrive | Thursday»). `nth`: cuántas caídas sin pista lleva el vídeo: la primera, un resbalón; la siguiente, otra."""
    if k := told(text) or told(around):
        if k == "splat" and inside:                                 # bajo techo no se cae del cielo: por la ventana, sale despedido; el que «arrive Wednesday», entra rodando
            both = f"{text} {around}"
            return "blast" if re.search(r"\bwindow\b", both, re.I) else k if LANDS.search(both) else "tumble"
        return k
    if BILL.search(text) and mood in ("shock", "cry", "scared", "sad"):
        return "faint"
    if re.search(r"ice|rink|snow|pool|shower|wash|bath", place):
        return "slip"
    if state == "drunk":
        return ("trip", "plank")[nth % 2]
    return ("slip", "trip", "plank")[nth % 3]


def thing(kd: str, text: str, around: str = "", place: str = "") -> str | None:
    """Con qué se resbala o tropieza, si la frase lo dice."""
    for n, r in SLIPS_ON if kd == "slip" else TRIPS_ON if kd == "trip" else ():
        if re.search(r, text, re.I) or re.search(r, around, re.I):
            return None if n == "ice" and ICED.search(place) else n
    return None


def haste(kd: str, dur: float | None, cover: bool = False) -> float:
    """En un plano corto, más deprisa: el golpe tiene que verse = Spills.hasteOf."""
    if cover or dur is None or not HITS[kd]:
        return 1.0
    return min(HASTE, max(1.0, (BY.get(kd) or max(HITS[kd], key=lambda h: h[1])[0]) / (dur * FPS * 0.6)))


def pre(kd: str, dur: float | None, path: bool = False, cover: bool = False, on: str | None = None) -> int:
    """Fotogramas que corre en el sitio antes de que se le vayan los pies = Spills.preOf."""
    if kd != "slip" or path or cover or dur is None or on in SUDDEN:
        return 0
    return next((f for s, f in SCRAMBLE if dur >= s), 0)


def hits(kd: str, dur: float | None = None, path: bool = False, cover: bool = False, on: str | None = None) -> list[tuple[float, float]]:
    """(segundo del gesto, fuerza) de cada golpe = Spills.hitsOf."""
    p, h = pre(kd, dur, path, cover, on), haste(kd, dur, cover)
    return [((p + f) / FPS / h, w) for f, w in HITS[kd]]


def sentences(vis: dict, ws: list[dict], start: int, fps: int) -> list[str]:
    """La frase entera en la que cae el principio de cada beat."""
    out = []
    for b in vis.get("beats") or []:
        a = start + round(float(b.get("at", 0.0)) * fps); i = next((n for n, w in enumerate(ws) if w["s"] >= a), None)
        if i is None:
            out.append(""); continue
        j = i
        while i > 0 and not re.search(r"[.!?…][\"'”’)]*$", ws[i - 1]["w"]):
            i -= 1
        while j < len(ws) - 1 and not re.search(r"[.!?…][\"'”’)]*$", ws[j]["w"]):
            j += 1
        out.append(" ".join(w["w"] for w in ws[i:j + 1]).lower())
    return out


def _mascots(b: dict) -> list[dict]:
    g = b.get("graphic")
    return [m for m in (g if isinstance(g, list) else [g]) if isinstance(m, dict) and m.get("type") == "mascot"]


def apply(ep: dict, scenes: list[dict], fps: int = 30) -> int:
    """Pone nombre a cada caída del humor. Devuelve cuántas."""
    if ep.get("format") != "humor":
        return 0
    from . import buzz
    from .gags import beat_texts
    from .validate import _toon_base, indoor_sets
    n = blind = 0
    states = buzz.states(ep)
    for si, sc in enumerate(scenes):
        vis = sc.get("visual") or {}
        if vis.get("kind") != "info":
            continue
        was: dict[bool, str] = {}; ws = sc.get("words") or []
        for b, text, around in zip(vis.get("beats") or [], beat_texts(vis, ws, sc["start"], fps), sentences(vis, ws, sc["start"], fps)):
            bg = str(b.get("bg") or vis.get("bg") or "")
            for m in _mascots(b) if bg.startswith("toon_") else []:
                main = str(m.get("who") or "earl") == "earl"; pose = str(m.get("pose") or "")
                if pose in ("lie", "dead") and OUT.search(text) and was.get(main) not in FLOOR and not b.get("stage") and not re.search(r"bed|motel|hotel|hospital|couch|sofa", bg):
                    pose = "faint"                                  # «he passes out» era aparecer ya tumbado
                was[main] = pose or was.get(main, "")
                if pose not in NAMES:
                    continue
                if not m.get("spill"):
                    if pose != "fall":
                        m["spill"] = NAMES[pose]
                    else:
                        m["spill"] = kind(text, str(m.get("mood") or ""), bg, blind, m.get("state") or (states[si] if main and si < len(states) else None), around, _toon_base(bg) in indoor_sets()); blind += told(text) is None and told(around) is None
                        if m["spill"] == "trip" and any(re.search(r, text, re.I) for o, r in SLIPS_ON if o in ("banana", "soap", "puddle")):
                            m["spill"] = "slip"                     # «trips on a banana peel»: eso es un resbalón
                if "thing" not in m and (on := thing(m["spill"], text, around, bg)):
                    m["thing"] = on
                m["pose"] = "fall"; n += 1
                if b.get("cam") in ("face", "prop"):
                    b.pop("cam")                                    # de cerca, una caída es un trozo de camisa que cruza la pantalla
                b.setdefault("nudge", False)                        # la caída, de una vez: el corte de relleno caía a mitad del batacazo
    return n


# ------------------------------------------------------------------ cómo suena
def cues(kd: str, dur: float, inside: bool = True, *, p: int = 0, path: bool = False, on: str | None = None, h: float = 1.0) -> list[tuple[float, str, float]]:
    """[(segundo del gesto, sonido, volumen)] de una caída: el patinazo, el silbido de lo que cae, cada golpe con su fuerza y los pajaritos."""
    big, H = ("fall" if inside else "fall_soft"), [((p + f) / FPS, w) for f, w in HITS[kd]]
    out: list[tuple[float, str, float]] = []
    if kd == "slip":
        out += [((j + 0.4) * 0.08, "step_tile" if inside else "step_gravel", 0.09) for j in range(round(p / 2.4))]          # los pies que no agarran
        out += [((p + 1) / FPS, "skid", 0.22)] + ([] if path else [((p + 3) / FPS, "whistle_up", 0.1)]) + ([((p + 1) / FPS, "splash", 0.12)] if on == "puddle" else [])
    elif kd == "trip":
        out += [(0.0, "thump", 0.16)] + [(f / FPS, "step_tile" if inside else "step_gravel", 0.12) for f in (7, 10, 12.5)] + [(13 / FPS, "swish", 0.14)]
    elif kd == "plank":
        out += [(8 / FPS, "creak", 0.12)]
    elif kd == "faint":
        out += [(9 / FPS, "whistle_down", 0.1)]
    elif kd == "blast":
        out += [(0.0, "swish", 0.2), (2 / FPS, "whistle_up", 0.09)]
    elif kd == "splat":
        out += [(0.0, "whistle_down", 0.15)]
    elif kd == "tumble":
        out += [(0.0, "swish", 0.12)]
    elif kd == "slide":
        out += [(0.05, "skid", 0.2), (0.55, "skid", 0.12)]
    elif kd == "close":
        out += [(0.1, "skid", 0.16), (0.2, "whistle_up", 0.09), (0.5, "swish", 0.1), (0.9, "step_tile" if inside else "step_gravel", 0.14)]
    out = [(t / h, n, g) for t, n, g in out]; H = [(t / h, w) for t, w in H]
    for t, w in H:
        out.append((t, big if w >= 0.8 else "flop" if kd == "faint" else "thump", 0.36 if w >= 0.8 and kd != "faint" else 0.22 if w >= 0.8 else 0.08 + 0.24 * w))
    if kd == "splat":
        out.append((H[0][0], "quake", 0.12))
    if H and kd != "faint":
        far = max(H, key=lambda x: x[1])[0] + 0.5
        if far + 0.7 < dur:
            out.append((far, "robin", 0.07))
    return sorted(out)


def _runs(beats: list[dict], total: float) -> list[tuple[float, float]]:
    """Desde cuándo y hasta cuándo dura el gesto de cada beat: el que no trae `graphic` sigue con el de antes = InfoScene.gAt."""
    at = [float(b.get("at", 0.0)) for b in beats]; g: list[float] = []
    for k, b in enumerate(beats):
        g.append(at[k] if k == 0 or b.get("graphic") is not None else g[k - 1])
    out = []
    for k in range(len(beats)):
        j = k
        while j + 1 < len(beats) and g[j + 1] == g[j]:
            j += 1
        out.append((g[k], at[j + 1] if j + 1 < len(beats) else total))
    return out


def lead_of(si: int, k: int, b: dict, kd: str) -> tuple[float, bool]:
    """Con cuánto adelanto entra el gesto y si es la portada = InfoScene.leadIn."""
    if k:
        return 0.0, False
    return (COVER[kd] / FPS, True) if si == 0 and b.get("cam") in (None, "whip") and not b.get("slowmo") else (CUT_LEAD, False)


def actor_cues(props: list, dur: float, inside: bool) -> list[tuple[float, str, float]]:
    """Las caídas de quien actúa en un plano puesto a mano (`seq`), que no sonaban."""
    out: list[tuple[float, str, float]] = []
    for pr in props:
        o = pr[4] if len(pr) > 4 and isinstance(pr[4], dict) else {}
        seq = [q for q in o.get("seq") or [] if isinstance(q, dict)] or ([{**o, "t": 0}] if o.get("sync") or (o.get("pose") in NAMES and o.get("sync") is None and not o.get("calm") and not o.get("asleep")) else [])
        for i, q in enumerate(seq):
            pose = str(q.get("pose") or "")
            if pose not in NAMES or not isinstance(q.get("t") or 0.0, (int, float)):
                continue
            at = float(q.get("t") or 0.0); end = float(seq[i + 1].get("t") or 0.0) if i + 1 < len(seq) else None
            kd = str(q.get("spill") or NAMES[pose]); lead = float(o.get("lead", ACTOR_LEAD)) if i == 0 and o.get("seq") else 0.0
            on = q.get("thing") or None; long = (end if end is not None else dur) - at; p = pre(kd, long, on=on)
            out += [(at + t - lead, n, 0.8 * g) for t, n, g in cues(kd, (end if end is not None else dur) - at, inside, p=p, on=on, h=haste(kd, long)) if at - 0.02 <= at + t - lead < (end if end is not None else dur) - 0.02]
    return out[:24]


def place(buf, scene: dict, si: int, fps: int) -> list[tuple[float, str]]:
    """Pone en la mezcla los sonidos de las caídas de una escena 3D. Devuelve [(segundo, sonido)] para las pruebas."""
    from . import foley, piece_sounds, sfx, sfx_lib
    from .validate import _toon_base, indoor_sets
    v = scene.get("visual") or {}; beats = v.get("beats") or []; start, total = scene["start"] / fps, scene["frames"] / fps; done: list[tuple[float, str]] = []
    runs = _runs(beats, total); played: set[tuple[float, int]] = set()

    def put(at: float, name: str, gain: float, seed: int, pan: float) -> None:
        x = sfx_lib.hit(name, seed, 0.9) if name in sfx_lib.NAMES else None
        if x is None and name in foley.MAKE:
            x = foley.MAKE[name](seed)
        if x is not None:
            sfx._place(buf, x, start + at, gain, pan); done.append((round(start + at, 2), name))

    for k, b in enumerate(beats):
        bg = str(b.get("bg") or v.get("bg") or ""); a = float(b.get("at", 0.0)); z = float(beats[k + 1].get("at", 0.0)) if k + 1 < len(beats) else total
        if not bg.startswith("toon_") or z - a < 0.2 or b.get("freeze"):
            continue
        inside = _toon_base(bg) in indoor_sets(); g0, end = runs[k]
        props = piece_sounds.timed(piece_sounds._places().get(bg[5:], []), b.get("marks_at"))
        for n, (t, name, gain) in enumerate(actor_cues(props, z - a, inside)):   # quien actúa en el sitio («a lady faints»), sea un plano a mano o no
            put(a + t, name, gain, 5300 + si * 41 + k * 7 + n, 0.0)
        if b.get("insert"):
            continue
        slow = 4.0 if b.get("slowmo") else 1.0
        for j, m in enumerate(_mascots(b)[:2]):
            kd = m.get("spill") or (NAMES.get(str(m.get("pose"))) if m.get("pose") in NAMES else None)
            if m.get("pose") not in NAMES or not kd or (g0, j) in played:
                continue
            played.add((g0, j)); lead, cover = lead_of(si, k, b, kd); pan = max(-0.35, min(0.35, (float(m.get("x") or 0.5) - 0.5) * 0.8)); arrive = 0.0
            if m.get("path"):                                       # corre, y se cae al llegar (los pasos los pone sfx._toon_foley)
                arrive = min(z - a - 0.4, float(m.get("move_s") or 1.2))
            dur = end - g0 + lead - arrive
            on = m.get("thing") or None
            for n, (t, name, gain) in enumerate(cues(kd, dur, inside, p=pre(kd, dur, bool(m.get("path")), cover, on), path=bool(m.get("path")), on=on, h=haste(kd, dur, cover))):
                at = g0 + arrive + (t - lead) * slow
                if g0 - 0.12 <= at < g0:
                    at = g0                                         # el patinazo que cae justo antes del corte suena con él
                if g0 <= at < end - 0.03:
                    put(at, name, gain * (0.8 if j else 1.0), 5100 + si * 43 + k * 7 + n + 3 * j, pan)
    return done
