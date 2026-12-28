"""SE OYE LO QUE SE DICE (26-12-2026). Con la cámara ya yendo a lo que nombra la frase (`Named.ts`), el oído seguía a lo suyo: «you pass a cow» sin vaca, «he pays» sin caja y
«nobody laughs» sin grillos. Aquí cada frase que nombra algo que suena lo hace sonar en el momento justo, con grabaciones de verdad (`sfx_lib`, dominio público).

- Los ANIMALES y lo que dura, al acabar la palabra; los GOLPES (una foto, un portazo), en la palabra.
- Con medida: nunca dos seguidos (`GAP`), el mismo sonido como mucho dos veces por vídeo y no antes de `AGAIN` segundos, y nada si esa pieza, ese gesto o el guion ya lo hacen sonar.
- «No», «never», «without»… delante de la palabra lo callan. «Hot dog» no ladra.
- La mezcla (`mixdown.py`) baja lo que pise una palabra: aquí no hace falta esconderlo.

`"heard": false` en el guion (o en una escena, `visual.heard`) lo apaga."""
from __future__ import annotations

import re

import numpy as np

from . import sfx as S

GAP, AGAIN, MOST, RATE = 1.1, 7.0, 2, 3.0   # s entre dos sonidos cualesquiera · s entre dos iguales · veces por vídeo · como mucho uno cada RATE segundos de media
NOT = re.compile(r"\b(?:no|not|never|without|isn't|aren't|wasn't|don't|doesn't|didn't|can't|won't|instead of)\s+(?:\w+\s+){0,2}$")
# lo que lleva la palabra y no suena: se tapa antes de buscar
ELSE = re.compile(r"\b(?:(?:food|tennis|basketball|golf|volleyball) courts?|free trials?|trial (?:period|version|run|size)|(?:baby|bridal|meteor) showers?|guinea pigs?|cat (?:nap|walk|person|food)|catwalk|cat's (?:pajamas|meow)|"
                  r"(?:foot|feet|legs?|arms?|hands?|butt) (?:is|are|falls?|fell|goes|went) (?:\w+ )?asleep|cash ?app|bird scooters?|(?:dog|bird|cow) (?:years?|poop|bath|costume|person)|wedding (?:ring|dress|gift|registry)|"
                  r"(?:under|house|just got) arrest|police (?:report|academy)|password manager|train of thought|toilet seat|jump(?:s|ed)? to conclusions|court (?:date|side)|crow's feet|sheep's wool|for the birds)\b")
WHO = r"(?:everybody|everyone|they all|they|people|the (?:whole )?(?:crowd|room|class|jury|audience|office|plane|store|church|table|bar))"
ANIMAL, HIT, LAST = "animal", "hit", "last"

# (qué frase, qué suena, volumen, cómo[, cuánto dura si es de los que duran]). La palabra que manda es el grupo «k»; sin grupo, la primera del trozo.
RULES: list[tuple] = [
    # animales
    (r"(?<!hot )(?<!corn )\b(?P<k>dogs?|pupp(?:y|ies)|barks?|barked|barking)\b", "bark", 0.27, ANIMAL),
    (r"\b(?P<k>cats?|kittens?|kitty|meows?|meowed)\b", "meow", 0.25, ANIMAL),
    (r"\b(?P<k>cows?|moos?)\b", "cow", 0.25, ANIMAL),
    (r"\b(?P<k>pigs?|oinks?)\b", "pig", 0.26, ANIMAL),
    (r"\b(?P<k>sheep|lambs?|goats?)\b", "sheep", 0.25, ANIMAL),
    (r"\b(?P<k>roosters?)\b", "rooster", 0.26, ANIMAL),
    (r"\b(?P<k>hens?|chickens)\b(?! (?:wings?|nuggets?|sandwich|dinner|soup))|\ba (?:live )?(?P<k2>chicken) (?:walks|runs|looks|crosses|stares|steals)\b", "hen", 0.26, ANIMAL),
    (r"\b(?P<k>crows?|ravens?)\b", "crow", 0.26, ANIMAL),
    (r"\b(?P<k>frogs?|toads?)\b", "frog", 0.28, ANIMAL),
    (r"\b(?P<k>bees?|wasps?|hornets?|mosquito(?:e?s)?)\b|\ba (?P<k2>fly)\b", "fly", 0.34, ANIMAL),
    (r"\b(?P<k>birds?|pigeons?)\b", "birds", 0.2, ANIMAL, 1.3),
    # la gente
    (r"\b(?P<k>knock(?:s|ed|ing)?)\b(?! (?:out|it off|over|down|off))", "knock", 0.36, HIT),
    (r"\b(?P<k>doorbell)\b|\b(?:rings?|rang|ringing) (?:the|your|his|her|a|my) (?P<k2>bell)\b", "doorbell", 0.3, HIT),
    (r"\b(?P<k>sneez(?:e|es|ed|ing)|achoo)\b", "sneeze", 0.34, LAST),
    (r"\b(?P<k>cough(?:s|ed|ing)?)\b", "cough", 0.3, LAST),
    (r"\b(?P<k>hiccup(?:s|ed|ing)?)\b", "hic", 0.34, LAST),
    (r"\b(?P<k>snor(?:e|es|ed|ing)|asleep|sleeping)\b", "snort", 0.34, LAST),
    (r"\b(?P<k>(?:burp|belch)(?:s|es|ed|ing)?)\b", "burp", 0.4, LAST),
    (r"\b(?P<k>applau(?:d|ds|ded|se)|standing ovation|round of applause)\b|\b" + WHO + r" (?P<k2>claps?|clapped|is clapping|are clapping)\b", "applause", 0.2, LAST, 1.8),
    (r"\b" + WHO + r" (?P<k>laughs?|laughed|is laughing|are laughing)\b", "crowd_laugh", 0.2, LAST, 1.6),
    (r"\b" + WHO + r" (?P<k>cheers?|cheered|goes wild|go wild|goes crazy|go crazy)\b", "cheer", 0.2, LAST, 1.6),
    (r"\b(?P<k>gasps?|gasped)\b", "gasp", 0.34, LAST),
    (r"\bbab(?:y|ies) (?P<k>cries|cry|cried|crying|starts? crying|screams?)\b|\bcrying (?P<k2>baby)\b", "baby", 0.26, LAST),
    (r"\b(?:" + WHO + r"|he|she|you|your (?:dad|mom|boss|brother|sister)) (?:\w+ )?(?P<k>cr(?:y|ies|ied)|is crying|are crying|starts? crying|sobs?)\b", "sobs", 0.2, LAST, 1.5),
    (r"\b(?:brush(?:es|ed|ing)?) (?:your|his|her|my|their) (?P<k>teeth)\b|\b(?P<k2>toothbrush(?:es)?)\b", "toothbrush", 0.26, LAST),
    (r"\b(?:your|his|her|my) heart (?P<k>stops|beats|pounds|races|drops|is (?:beating|pounding|racing))\b", "heart", 0.5, HIT),
    # el silencio incómodo de los dibujos: grillos
    (r"\b(?P<k>crickets|(?:(?:dead|total|complete|awkward) )?silence)\b|\b(?:nobody|no one) (?P<k2>laughs|laughed|claps|clapped|answers|answered|moves|says (?:anything|a word|a thing)|said (?:anything|a word))\b", "crickets", 0.34, LAST, 1.6),
    # la casa y la calle
    (r"\b(?P<k>slam(?:s|med)?)\b", "slam", 0.42, HIT),
    (r"\b(?P<k>creak(?:s|ed|ing|y)?)\b|\b(?:slowly )?opens? the (?P<k2>door)\b|\bthe door (?P<k3>opens)\b", "creak", 0.28, HIT),
    (r"\b(?:closes?|closed|shuts?) (?:the|your|his|her) (?P<k>door)\b|\bthe door (?P<k2>closes|shuts)\b", "door_big", 0.3, HIT),
    (r"\b(?:locks?|locked) (?:the|your|his|her) (?P<k>door|car|gate)\b", "clunk", 0.46, HIT),
    (r"\b(?P<k>flush(?:es|ed|ing)?|toilet)\b(?! paper)", "flush", 0.38, LAST),
    (r"\b(?P<k>vacuum(?:s|ed|ing)?)\b", "vacuum", 0.33, LAST, 1.5),
    (r"\b(?P<k>shower|faucet|garden hose|pours?|poured|pouring)\b", "water", 0.22, LAST, 1.3),
    (r"\b(?P<k>splash(?:es|ed)?|cannonball|belly flop)\b|\b(?:jumps?|jumped|dives?|dived|dove|falls?|fell) in(?:to)? (?:the|a|your) (?P<k2>pool|water|lake|ocean|river|hot tub)\b", "splash", 0.42, LAST),
    (r"\b(?P<k>shatter(?:s|ed)?)\b|\b(?:breaks?|broke|smash(?:es|ed)?) (?:the|a|your|his|her|my|every) (?:\w+ )?(?P<k2>window|glass|vase|mug|cup|plate|mirror|tv|screen|phone)s?\b", "glass", 0.4, HIT),
    (r"\b(?P<k>explod(?:e|es|ed|ing)|explosion|blows? up|blew up)\b", "quake", 0.5, HIT),
    (r"\b(?P<k>thunder|lightning)\b", "thunder", 0.5, LAST),
    (r"\b(?:on|catch(?:es)?|caught) (?P<k>fire)\b|\bin (?P<k2>flames)\b", "fire", 0.42, LAST, 1.6),
    (r"\b(?P<k>honk(?:s|ed|ing)?)\b", "horn", 0.34, HIT),
    (r"\b(?:the (?:cops?|police)|police|ambulance|fire truck|sirens?|swat)\b", "siren", 0.13, LAST, 1.6),
    (r"\b(?P<k>helicopters?|choppers?)\b", "rotor", 0.36, LAST, 1.8),
    (r"\b(?:the|a|your) (?P<k>train)\b|\b(?P<k2>subway)\b(?! sandwich)", "train", 0.24, LAST),
    (r"\b(?P<k>chainsaws?)\b", "chainsaw", 0.24, LAST),
    (r"\b(?P<k>lawn ?mowers?|mow(?:s|ed|ing)?)\b(?! down)", "mower", 0.24, LAST, 1.7),
    (r"\b(?P<k>jet ?skis?|speedboats?|motorboats?)\b", "engine_boat", 0.26, LAST, 1.6),
    (r"\b(?:revs?|revved|revving) (?:the|his|her|your|their|my) (?P<k>engine|motor|car|truck)\b|\b(?:starts?|started) (?:the|his|her|your|their|my) (?P<k2>car|engine|truck)\b", "engine_car", 0.3, LAST, 1.6),
    (r"\b(?:saws?|sawed|sawing) (?:it|the|a|your|his|her) (?P<k>\w+)", "saw", 0.28, HIT),
    (r"\b(?P<k>hammers?|hammered|hammering)\b", "hammer", 0.36, HIT),
    (r"\b(?P<k>pills?|vitamins?|melatonin|aspirin)\b(?! (?:to swallow))", "pills", 0.3, LAST),
    (r"\b(?P<k>sizzl(?:e|es|ed|ing)|(?:bacon|steaks?|burgers?) on the grill)\b|\b(?:fry|fries|fried|frying|grills?|grilled|grilling) (?:the|a|some|your|his|her|my) (?:\w+ )?(?P<k2>bacon|eggs?|steaks?|burgers?|fish|turkey|chicken)\b", "sizzle", 0.6, LAST, 1.6),
    (r"\b(?P<k>fireworks?)\b", "fireworks", 0.32, LAST),
    (r"\b(?P<k>zips?|zipped|zipper|unzips?)\b", "zipper", 0.34, HIT),
    (r"\b(?P<k>rips?|ripped|tears|tore) (?:it|the|up|your|his|her|open|off)\b", "rip", 0.46, HIT),
    (r"\b(?P<k>duct tape|tapes?|taped|taping)\b(?! measure)", "tape", 0.3, HIT),
    # la oficina, el dinero y los aparatos
    (r"\b(?P<k>typ(?:es|ed|ing)|emails?|e-mails?|keyboard|spreadsheets?|googles?|googled|passwords?)\b", "typing", 0.24, HIT),
    (r"\b(?:takes?|took|taking) (?:a|one|the|your|his|her|another)?\s?(?:\w+ )?(?P<k>photos?|pictures?|pics?|selfies?)\b|\b(?P<k2>selfies?|paparazzi)\b", "shutter", 0.42, HIT),
    (r"\b(?P<k>pays?|paid|jackpot|lottery|cha-?ching|cash)\b(?! attention)|\b(?:costs?|charges? (?:you|him|her)|that'll be|owes? (?:you|him|her|them)|the price is|for only|worth)\b[^.!?]{0,28}?\b(?P<k2>dollars?|bucks|grand)\b", "cash", 0.34, HIT),
    (r"\b(?P<k>beeps?|beeped|beeping)\b", "beep2", 0.26, HIT),
    (r"\b(?:press(?:es|ed)?|push(?:es|ed)?|hits?) (?:the|a|every|that) (?:\w+ )?(?P<k>buttons?)\b", "button", 0.4, HIT),
    (r"\bthe (?:whole )?(?:music|party|room|store|office|restaurant|bar) (?P<k>stops|freezes|goes (?:quiet|silent))\b", "scratch", 0.3, HIT),
    (r"\b(?P<k>coins?|quarters|pennies|nickels|dimes|piggy bank|spare change)\b", "coins", 0.32, LAST),
    (r"\b(?:alarm clock|your alarm|the alarm|snooze)\b", "ring_clock", 0.2, LAST),
    (r"\b(?P<k>microwave|oven)\b (?:dings?|beeps?|goes off)|\b(?P<k2>elevator)\b", "ding", 0.28, HIT),
    (r"\b(?P<k>guilty|objection|order in the court|sentenced|sentences you|case dismissed|verdict|court|trial)\b", "gavel", 0.4, LAST),
    (r"\b(?:church|wedding) (?P<k>bells?)\b|\b(?P<k2>married|weddings?)\b", "church_bell", 0.22, LAST),
    (r"\b(?P<k>cheers)[,!.]|\b(?P<k2>toast)s? to\b|\braises? (?:a|his|her|your|their) (?P<k3>glass)\b", "clink_cup", 0.36, HIT),
    # los golpes de dibujos
    (r"\b(?:falls?|falling|fell) (?P<k>off|down|out of|from|through)\b", "fall_whistle", 0.26, HIT),
    (r"\b(?P<k>jumps?|jumped|bounces?|bounced|trampoline)\b(?! (?:in|into|to conclusions))", "boing", 0.24, HIT),
    (r"\b(?P<k>poof|disappears?|disappeared|vanish(?:es|ed)?)\b", "pop", 0.4, HIT),
    (r"\b(?P<k>magic(?:al|ally)?|abracadabra)\b", "sparkle", 0.24, HIT),
]
_RX = [(re.compile(r[0]), *r[1:]) for r in RULES]
# sonidos que son lo mismo para el oído: si uno ya está sonando ahí, el otro sobra
KIN = [{"crash", "glass", "wood_crash", "car_crash", "collapse", "quake"}, {"applause", "cheer", "slap"}, {"crowd_laugh", "cheer"}, {"ring_clock", "alarm", "alarm_beep", "phone_buzz"}, {"church_bell", "bells"}, {"clink_cup", "clink", "glass"},
       {"slam", "creak", "door_big", "clang"}, {"snort", "snore"}, {"fire", "flame"}, {"water", "splash", "waves", "slurp"}, {"paper", "rip", "crumple"}, {"tape", "zipper"}, {"cash", "coins", "till"}, {"beep2", "alarm", "ding", "phone_buzz"}, {"scribble", "typing", "pen"}, {"fall_whistle", "whoosh"},
       {"knock", "gavel", "hammer", "thump"}, {"gasp", "screams"}, {"siren", "horn"}, {"rotor", "jet", "diesel", "mower", "engine_car", "engine_boat", "chainsaw", "vacuum"}]


def kin(a: str) -> set[str]:
    return {a}.union(*(k for k in KIN if a in k))


def said(words: list[dict]) -> tuple[str, list[int]]:
    """Lo que se dice, en minúsculas y con un espacio entre palabras, y en qué letra empieza cada una."""
    txt, at = "", []
    for w in words:
        at.append(len(txt)); txt += str(w["w"]).lower().replace("’", "'").replace("*", "") + " "
    return txt, at


def heard(words: list[dict], fps: int) -> list[dict]:
    """Todo lo que suena en estas palabras, por orden: [{t, sound, gain, dur, word}] (sin contar todavía con el resto del vídeo)."""
    txt, at = said(words); out = []; txt = ELSE.sub(lambda m: "·" * len(m.group()), txt)
    for rx, sound, gain, how, *rest in _RX:
        for m in rx.finditer(txt):
            if NOT.search(txt[: m.start()]):
                continue
            key = next((k for k in ("k", "k2", "k3") if k in rx.groupindex and m.group(k)), None); pos = m.start(key) if key else m.start(); end = (m.end(key) if key else m.end()) - 1
            i = max(j for j, a in enumerate(at) if a <= pos); j = max(q for q, a in enumerate(at) if a <= end)
            t = words[i]["s"] / fps + 0.02 if how == HIT else words[j]["e"] / fps - 0.04
            out.append({"t": round(t, 3), "sound": sound, "gain": gain, "dur": rest[0] if rest else None, "word": txt[m.start(): m.end()].strip(), "i": i})
    out.sort(key=lambda q: (q["t"], -q["gain"]))
    return out


FX = {"boom": "quake", "fireworks": "fireworks", "splash": "splash", "zzz": "snore", "chirp": "alarm", "siren": "siren", "stink": "fly", "zap": "zap", "notes": "bells"}
SAYS = {"call": "phone_buzz", "alarm": "alarm"}


def already(scenes: list[dict], fps: int) -> list[tuple[float, str]]:
    """Lo que suena por su cuenta (efectos del beat, el móvil, lo que se rompe, el tiempo) y no pasa por las listas de piezas ni de gestos."""
    out = []
    for s in scenes:
        for b in (s.get("visual") or {}).get("beats") or []:
            at = s["start"] / fps + float(b.get("at", 0.0))
            for n in (FX.get(b.get("fx")), SAYS.get(b.get("phone_says")), "glass" if b.get("smash") else None, "phone_buzz" if b.get("call") else None, "fire" if b.get("take") == "burnt" else None, "typing" if b.get("typing") else None, "cash" if b.get("receipt") else None, "scratch" if b.get("music") == "stop" else None):
                if n:
                    out += [(at + 0.3, n), (at + 1.6, n)]
    return out


def plan(scenes: list[dict], fps: int, taken: list[tuple[float, str]], duration: float, only: set[int] | None = None) -> list[dict]:
    """Lo que de verdad suena en el vídeo: sin pisar lo que ya suena, sin repetirse y con medida."""
    out: list[dict] = []; count: dict[str, int] = {}; taken = [*taken, *already(scenes, fps)]
    for si, s in enumerate(scenes):
        v = s.get("visual") or {}
        if v.get("kind") != "info" or v.get("heard") is False or not s.get("words") or only is not None and si not in only:
            continue
        for q in heard(s["words"], fps):
            if any(abs(t - q["t"]) < (2.2 if n == q["sound"] else 1.1) and n in kin(q["sound"]) for t, n in taken):
                continue
            if out and q["t"] - out[-1]["t"] < GAP or count.get(q["sound"], 0) >= MOST or any(p["sound"] == q["sound"] and q["t"] - p["t"] < AGAIN for p in out) or len(out) >= max(2, duration / RATE):
                continue
            count[q["sound"]] = count.get(q["sound"], 0) + 1; out.append({**q, "scene": si})
    return out


def doorbell(seed: int) -> np.ndarray:
    """«Ding-dong»: dos barras de campana, mi y do."""
    n = int(1.7 * S.SR); x = np.zeros(n)
    for at, f in ((0.0, 659.3), (0.42, 523.3)):
        t = np.arange(n - int(at * S.SR)) / S.SR; y = sum(g * np.sin(2 * np.pi * f * h * t) * np.exp(-t * d) for h, g, d in ((1, 1.0, 2.6), (2.0, 0.45, 3.8), (3.01, 0.3, 5.5), (5.42, 0.12, 9.0))); y *= np.minimum(1, t / 0.002); x[len(x) - len(y):] += y
    return x * 0.9 / float(np.max(np.abs(x)))


def make(q: dict, seed: int) -> np.ndarray | None:
    from . import piece_sounds as P, sfx_lib
    n = q["sound"]
    if n == "doorbell":
        return P._loud(doorbell(seed))
    if n == "button":
        return P._loud(S.click(seed))
    if n == "scratch":
        from .sfx2 import record_scratch
        return P._loud(record_scratch(seed))
    if n == "thunder":
        x = sfx_lib.hit("thunder", seed, 0.9); return None if x is None else P._loud(P._edges(x[: int(2.6 * S.SR)], 0.005, 0.6))
    if n == "hammer":
        x = np.zeros(int(1.1 * S.SR)); [P._add(x, P.HIT["hammer"](seed + j), 0.42 * j, 1 - 0.12 * j) for j in range(2)]; return x
    if n in ("gavel", "heart"):
        step = 0.3 if n == "gavel" else 0.62; one = P.HIT[n](seed); x = np.zeros(int((2 * step) * S.SR) + len(one)); [P._add(x, one, step * j, 1 - 0.1 * j) for j in range(3)]; return x
    if n in P.LOOP:
        x = P.LOOP[n](seed, float(q["dur"] or 1.4)); return P._loud(P._edges(x, 0.03, 0.45))
    if n not in P.HIT:
        return None
    x = P.HIT[n](seed); most = 2.2
    return P._edges(x[: int(most * S.SR)], 0.001, 0.4) if len(x) > most * S.SR else x


def place(buf: np.ndarray, scenes: list[dict], fps: int, taken: list[tuple[float, str]], duration: float, only: set[int] | None = None) -> list[tuple[float, str]]:
    """Los pone en la pista. Devuelve [(segundo, sonido)]."""
    done = []
    for n, q in enumerate(plan(scenes, fps, taken, duration, only)):
        x = make(q, 8700 + 31 * n + q["scene"])
        if x is None or float(np.max(np.abs(x))) < 1e-6:
            continue
        S._place(buf, x, q["t"], q["gain"], 0.18 * (1 if n % 2 else -1)); done.append((q["t"], q["sound"]))
    return done
