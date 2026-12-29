"""SONIDO DE LOS GESTOS (24-12-2026, «mira entero el motor»): solo sonaban los pasos, las caídas y lo que se lanza; un puñetazo, una palmada,
un beso, un bocado o un ronquido salían mudos. Cada gesto suena en el instante en que se VE: los tiempos son los mismos que en el render
(Gestures.ts, Toon3D.actArms), contando con que el gesto arranca adelantado en los cortes (`lead`, = InfoScene CUT_LEAD y OPEN_LEAD).
Sonidos cortos, de dibujos, y siempre por debajo de la voz."""
from __future__ import annotations

import functools
import math

import numpy as np

from . import sfx as S

PLOP_AT = 0.2                                          # = Spills.ts
CUT_LEAD, OPEN_LEAD = 0.1, 0.4                      # = InfoScene.tsx
JAB_HZ, SHOVE_AT, FIVE_AT = 2.3, 0.26, 0.42         # = Gestures.ts
JAB_T0 = 0.12 + 0.16 / JAB_HZ
CLAP_W, HOP_W, SNEAK_W, SHAKE_W = 8.5, 6.2, 3.2, 15   # = Gestures.ts
SORE_S, SORE_AT = 2.2, 0.5                          # = Gestures.ts
EAT_S, BITE_AT = 1.6, 0.42                          # = actArms «eat»: el bocado, en cuanto llega a la boca
TOGETHER = ("high_five", "handshake")               # los hacen los dos a la vez: suenan una
MAX_REPS = 6


def _t(sec: float) -> np.ndarray:
    return np.arange(int(S.SR * sec)) / S.SR


def _norm(x: np.ndarray, peak: float = 0.9) -> np.ndarray:
    m = float(np.max(np.abs(x))) if len(x) else 0.0
    return x * (peak / m) if m > 0 else x


def _strong(x: np.ndarray) -> float:
    """Los 80 ms más fuertes: lo que se percibe como volumen de un golpe."""
    n = int(0.08 * S.SR)
    if len(x) <= n:
        return float(np.sqrt(np.sum(x ** 2) / n)) if len(x) else 0.0
    c = np.concatenate([[0.0], np.cumsum(x ** 2)]); return float(np.sqrt(np.max(c[n:] - c[:-n]) / n))


LONG = 1.9   # s, lo más que dura el sonido de un gesto
HIC_GAIN, BUBBLE_S = 0.34, 0.98   # el hipo, y lo que tarda en romperse la pompa que echa (= Tipsy.tipsyPass)


def _real(name: str, seed: int, synth: np.ndarray) -> np.ndarray:
    """La grabación (sfx_lib, 26-12-2026) con el mismo volumen percibido que la síntesis a la que sustituye; sin archivos, la síntesis."""
    from . import sfx_lib
    x = sfx_lib.hit(name, seed, 0.9); want = _strong(synth)
    if x is None or not len(x):
        return synth
    y = x * min(0.95 / 0.9, want / max(1e-9, _strong(x)))
    for k in (1.4, 2.0, 2.8, 4.0):   # un golpe muy picudo se queda flojo aunque su pico llegue arriba: se le aprieta el pico, no se le sube el volumen
        if _strong(y) >= 0.8 * want:
            break
        y = np.tanh(k * x); y *= min(0.95 / float(np.max(np.abs(y))), want / max(1e-9, _strong(y)))
    if len(y) > LONG * S.SR:   # un gesto dura lo que dura: un ronquido grabado de 2,2 s se montaba encima del siguiente
        n = int(LONG * S.SR); m = int(0.25 * S.SR); y = y[:n].copy(); y[-m:] *= np.linspace(1, 0, m) ** 1.5
    return y


def recorded(name: str):
    """Decorador: la síntesis de siempre, sustituida por la toma grabada `name`."""
    def deco(f):
        @functools.wraps(f)
        def g(seed: int, *a) -> np.ndarray:
            return _real(name, seed, f(seed, *a))
        g.synth = f
        return g
    return deco


@recorded("clap_one")
def slap(seed: int) -> np.ndarray:
    """Palmada seca: tres chasquidos casi juntos y un poco de cuerpo."""
    t = _t(0.2); n = len(t); x = np.zeros(n)
    for j, (d, g) in enumerate(((0.0, 1.0), (0.007, 0.7), (0.015, 0.5))):
        a = int(d * S.SR); x[a:] += g * S._band(n - a, 900, 4800, seed + j) * np.exp(-t[: n - a] * 62)
    return _norm(x + 0.35 * np.sin(2 * np.pi * 210 * t) * np.exp(-t * 55))


@recorded("punch")
def thump(seed: int) -> np.ndarray:
    """Golpe blando en el cuerpo: grave corto que cae."""
    t = _t(0.3)
    return _norm(np.sin(2 * np.pi * (125 * t - 95 * t ** 2)) * np.exp(-t * 17) + 0.45 * S._band(len(t), 160, 1100, seed) * np.exp(-t * 42))


def pow_(seed: int) -> np.ndarray:
    """Puñetazo de dibujos: chasquido y golpe a la vez."""
    a, b = thump(seed), _norm(_real("smack", seed, slap.synth(seed + 7))); x = np.zeros(max(len(a), len(b))); x[: len(a)] += 0.7 * a; x[: len(b)] += b
    return _norm(x)


def smooch(seed: int) -> np.ndarray:
    """Beso: el aire que entra subiendo de tono y el «mua» que se corta."""
    t = _t(0.16); n = len(t); up = np.clip(t / 0.085, 0, 1)
    f = 1500 + 2300 * up; squeak = np.sin(2 * np.pi * np.cumsum(f) / S.SR) * up ** 2 * (t < 0.085) * 0.5
    air = S._band(n, 1800, 6500, seed) * up ** 2 * (t < 0.088) * 0.8
    a = int(0.086 * S.SR); tt = t[: n - a]; popx = np.zeros(n); popx[a:] = np.sin(2 * np.pi * (780 * tt - 2600 * tt ** 2)) * np.exp(-tt * 70)
    return _norm(squeak + air + popx)


@recorded("bite")
def crunch(seed: int) -> np.ndarray:
    """Bocado crujiente: varios granos cortos que se apagan."""
    r = np.random.default_rng(seed); t = _t(0.3); n = len(t); x = np.zeros(n)
    for j in range(9):
        a = int((0.012 + 0.021 * j + r.uniform(0, 0.012)) * S.SR); m = min(n - a, int(0.05 * S.SR)); x[a:a + m] += (1 - 0.08 * j) * S._band(m, 700, 5200, seed + j) * np.exp(-_t(0.05)[:m] * r.uniform(70, 130))
    return _norm(x)


@recorded("gulp")
def glug(seed: int) -> np.ndarray:
    """Tres tragos: burbuja que sube de tono."""
    x = np.zeros(int(S.SR * 0.62)); t = _t(0.11); f = 170 + 260 * (t / t[-1]) ** 1.6
    one = np.sin(2 * np.pi * np.cumsum(f) / S.SR) * np.sin(np.pi * np.clip(t / t[-1], 0, 1)) ** 0.7
    for j in range(3):
        a = int((0.02 + 0.19 * j) * S.SR); x[a:a + len(one)] += one * (1 - 0.18 * j)
    return _norm(x)


@recorded("snort")
def snore(seed: int) -> np.ndarray:
    """Ronquido: entra el aire rascando y sale silbando flojito."""
    t = _t(1.9); n = len(t); inn = (t < 0.95); e = np.where(inn, np.sin(np.pi * np.clip(t / 0.95, 0, 1)) ** 0.8, 0.0)
    rasp = (0.55 + 0.45 * np.sign(np.sin(2 * np.pi * (27 + 5 * np.sin(2 * np.pi * 0.9 * t)) * t))) * S._band(n, 90, 900, seed)
    out = np.where((t > 1.12) & (t < 1.85), np.sin(np.pi * np.clip((t - 1.12) / 0.73, 0, 1)), 0.0); f = 760 + 130 * np.sin(2 * np.pi * 5.5 * t)
    return _norm(_norm(rasp * e) + 0.16 * np.sin(2 * np.pi * np.cumsum(f) / S.SR) * out + 0.1 * S._band(n, 900, 3500, seed + 1) * out)


def pluck(seed: int, f: float = 196.0) -> np.ndarray:
    """Nota de cuerda pellizcada (de puntillas, como en los dibujos). Desde el 26-12-2026 es un violonchelo de verdad, llevado a la nota."""
    from . import sfx_lib
    base, hz = ("pizz_a3", 220.0) if f > 170 else ("pizz_d3", 146.8); real = sfx_lib.hit(base, seed, 0.9)
    if real is not None:
        k = f / hz; n = min(int(0.75 * S.SR), int(len(real) / k)); y = np.interp(np.arange(n) * k, np.arange(len(real)), real); return _norm(y * np.exp(-np.arange(n) / S.SR * 3.2) * np.minimum(1, (n - np.arange(n)) / (0.06 * S.SR)))
    n = int(S.SR * 0.42); p = max(2, int(S.SR / f)); buf = np.random.default_rng(seed).uniform(-1, 1, p); buf = (buf + np.roll(buf, 1)) / 2; x = np.empty(n)
    for a in range(0, n, p):   # cada vuelta de la cuerda, un poco más apagada
        m = min(p, n - a); x[a:a + m] = buf[:m]; buf = 0.982 * 0.5 * (buf + np.roll(buf, 1))
    return _norm(x * np.exp(-_t(0.42)[:n] * 5.5))


def chatter(seed: int) -> np.ndarray:
    """Castañeteo de dientes."""
    x = np.zeros(int(S.SR * 0.75)); one = S.click(seed)[: int(0.03 * S.SR)]
    for j in range(12):
        a = int(0.058 * j * S.SR); m = min(len(one), len(x) - a); x[a:a + m] += one[:m] * (0.7 + 0.3 * (j % 2))
    return _norm(x)


@recorded("pen")
def scribble(seed: int) -> np.ndarray:
    """Bolígrafo sobre el papel, a trazos."""
    t = _t(1.1)
    return _norm(S._band(len(t), 2600, 8200, seed) * np.abs(np.sin(2 * np.pi * 4.7 * t)) ** 1.5 * np.minimum(1, (t[-1] - t) / 0.12))


@recorded("heart")
def heart(seed: int) -> np.ndarray:
    """Latido: dos golpes sordos (sin archivo, dos golpes de cuerpo)."""
    a = thump.synth(seed); x = np.zeros(int(0.5 * S.SR)); x[: len(a)] += a; b = int(0.2 * S.SR); m = min(len(a), len(x) - b); x[b:b + m] += 0.7 * a[:m]
    return _norm(x)


def swish(seed: int) -> np.ndarray:
    return _norm(S.whoosh(seed, 0.24))


def riff(seed: int) -> np.ndarray:
    """Acorde de guitarra eléctrica de aire: quinta con distorsión que se va apagando, con un toque de palanca."""
    t = _t(0.95); r = np.random.default_rng(seed); f0 = 82.4 * (2 ** ([0, 3, 5][seed % 3] / 12)); bend = 1 + 0.006 * np.sin(2 * np.pi * 5.5 * t) * np.clip((t - 0.3) / 0.2, 0, 1); x = np.zeros(len(t))
    for k, (m, g) in enumerate(((1, 1.0), (1.4983, 0.9), (2, 0.8), (2.9966, 0.35))):
        ph = np.cumsum(f0 * m * bend * (1 + r.uniform(-0.002, 0.002))) / S.SR + 0.013 * k; x += g * (2 * (ph % 1) - 1)
    x = np.tanh(3.2 * x * (0.25 + 0.75 * np.exp(-t * 2.2))) * (1 - np.exp(-t * 260))
    return _norm(S._lp(x, 3400) * np.minimum(1, (t[-1] - t) / 0.25))


def rub(seed: int) -> np.ndarray:
    """Se frota los ojos: chirridos de goma cortos, uno por puño (Attitudes.RUB_W)."""
    x = np.zeros(int(0.92 * S.SR)); r = np.random.default_rng(seed); t = _t(0.105); u = t / t[-1]
    for j in range(5):
        up = j % 2 == 0; f = r.uniform(0.96, 1.04) * (780 + 520 * (u if up else 1 - u) ** 1.3) * (1 + 0.03 * np.sin(2 * np.pi * 70 * t)); ph = 2 * np.pi * np.cumsum(f) / S.SR
        one = (np.sin(ph) + 0.35 * np.sin(2 * ph) + 0.18 * np.sin(3 * ph)) * np.sin(np.pi * u) ** 0.8; a = int(math.pi / RUB_W * j * S.SR); m = min(len(one), len(x) - a); x[a:a + m] += one[:m] * (1 - 0.1 * j)
    return _norm(x)


def twinge(seed: int) -> np.ndarray:
    """La punzada de la espalda (Gestures.sorePain): las vértebras que crujen, tres chasquidos secos muy juntos, y una cuerda que se tensa y se queda temblando."""
    x = np.zeros(int(0.62 * S.SR)); r = np.random.default_rng(seed)
    for j, (at, g) in enumerate(((0.0, 1.0), (0.034, 0.7), (0.061, 0.85))):
        t = _t(0.03); f = r.uniform(1500, 2100) * (1 - 0.1 * j); one = (np.sin(2 * np.pi * f * t) + 0.8 * r.normal(0, 1, len(t))) * np.exp(-t * 190); a = int(at * S.SR); x[a:a + len(one)] += g * one
    t = _t(0.5); f = 430 + 210 * (1 - np.exp(-t * 22)) + 16 * np.sin(2 * np.pi * 13 * t) * np.exp(-t * 3); ph = 2 * np.pi * np.cumsum(f) / S.SR
    s = (np.sin(ph) + 0.5 * np.sin(2 * ph) + 0.28 * np.sin(3 * ph) + 0.14 * np.sin(5 * ph)) * np.minimum(1, t / 0.004) * np.exp(-t * 7.5); a = int(0.07 * S.SR); m = min(len(s), len(x) - a); x[a:a + m] += 0.8 * s[:m]
    return _norm(x)


# ------------------------------------------------- en hora con la voz (26-12-2026): = `onVoice` de Natural.ts
VOICE: list | None = None   # los golpes de voz del vídeo entero, [[segundo, fuerza]] (lips.track); los pone run.py antes de los efectos
SOFT = 0.66                 # = Natural.SOFT


def on_voice(bt: float, start: float, per: float, key: float) -> tuple[float, int]:
    """En qué punto de su vuelta va un gesto que se repite y qué vuelta es: su golpe (segundo `key` de cada vuelta de `per`) cae en una palabra fuerte."""
    if not VOICE or bt < 0:
        return bt % per, max(0, math.floor(bt / per))
    at0, n = 0.0, 0
    for a, k in VOICE:
        at = a - start - key
        if k < SOFT or at < at0:
            continue
        if not n and at0 == 0 and at <= 0.35:
            if bt < at:
                return 0.0, 0
            at0 = at
            continue
        if at < at0 + 0.8 * per:
            continue
        m = max(1, math.floor((at - at0) / per + 0.5))
        one = (at - at0) / m
        if bt < at:
            u = (bt - at0) / one
            i = min(m - 1, math.floor(u))
            return (u - i) * per, n + i
        at0, n = at, n + m
    u = (bt - at0) / per
    i = math.floor(u)
    return (u - i) * per, n + i


def voice_hits(dur: float, start: float, per: float, key: float) -> list[float]:
    """Los segundos del gesto en los que da su golpe, si dura `dur` y empezó en el segundo `start` del vídeo."""
    out, last = [], -1.0
    for j in range(int(dur * 60) + 1):
        x = on_voice(j / 60, start, per, key)[0]
        if last >= 0 and last < key <= x:
            out.append(j / 60)
        last = x
    return out


def pop(seed: int) -> np.ndarray:
    from . import piece_sounds
    return piece_sounds.pop(seed)


@recorded("hic")
def hic(seed: int) -> np.ndarray:
    """¡Hic!: una bocanada que se corta en seco (28-12-2026). Sin grabación, un pitido de garganta que sube."""
    n = int(0.17 * S.SR); t = np.arange(n) / S.SR; f = 210 + 190 * (t / 0.17) ** 0.6; p = 2 * np.pi * np.cumsum(f) / S.SR
    x = (np.sin(p) + 0.5 * np.sin(2 * p) + 0.3 * np.sin(5 * p) + 0.25 * np.random.default_rng(seed).normal(size=n)) * np.clip(t / 0.012, 0, 1) * np.clip((0.17 - t) / 0.008, 0, 1)
    return 0.9 * x / np.max(np.abs(x))


def drill(seed: int) -> np.ndarray:
    """Taladro de mano: el motor coge vueltas, se frena al morder y suelta."""
    n = int(0.74 * S.SR); t = np.arange(n) / S.SR; f = 96 + 62 * np.clip(t / 0.12, 0, 1) - 30 * np.clip((t - 0.16) / 0.1, 0, 1) + 34 * np.clip((t - 0.6) / 0.06, 0, 1)
    p = np.cumsum(f) / S.SR; x = 2 * (p % 1) - 1 + 0.5 * np.sin(2 * np.pi * 7 * p) + 0.35 * np.random.default_rng(seed).normal(size=n) * (0.5 + 0.5 * np.sin(2 * np.pi * 3 * p))
    return 0.9 * x / np.max(np.abs(x)) * np.clip(t / 0.02, 0, 1) * np.clip((0.74 - t) / 0.08, 0, 1)


def _named(name: str, dur: float | None = None):
    """Un sonido de los decorados (piece_sounds.py), usado por un gesto. `dur`: los que suenan seguidos, cuánto."""
    def f(seed: int) -> np.ndarray:
        from . import piece_sounds as P
        if dur is None:
            return P.HIT[name](seed)
        x = np.asarray(P.LOOP[name](seed, dur))[:int(dur * S.SR)].copy(); m = int(0.12 * S.SR); x[:m] *= np.linspace(0, 1, m); x[-m:] *= np.linspace(1, 0, m); return x
    return f


# USAR LO QUE LLEVA (= compases de Tools.ts, 26-12-2026): segundos de cada vuelta y [(parte del compás, sonido, volumen)]
TOOLS: dict[str, tuple[float, list[tuple[float, str, float]]]] = {
    "broom": (0.95, [(0.0, "rub", 0.15), (0.5, "rub", 0.13)]), "vacuum": (1.25, [(0.02, "vacuum", 0.16)]), "snow_shovel": (1.7, [(0.24, "crunch", 0.15), (0.53, "swish", 0.18)]), "spade": (1.25, [(0.16, "crunch", 0.2), (0.55, "swish", 0.16)]),
    "baseball_bat": (2.0, [(0.49, "swish", 0.28)]), "golf_club": (2.4, [(0.57, "swish", 0.2), (0.6, "slap", 0.2)]), "leaf_blower": (3.2, [(0.01, "vacuum", 0.17), (0.4, "vacuum", 0.17)]), "drill": (1.2, [(0.12, "drill", 0.17)]),
    "dumbbell": (1.35, []), "watering_can": (2.8, [(0.05, "glug", 0.09), (0.3, "glug", 0.08), (0.55, "glug", 0.09), (0.8, "glug", 0.08)]), "sponge": (0.72, [(0.0, "rub", 0.1), (0.5, "rub", 0.08)]), "plunger": (0.8, [(0.5, "glug", 0.16)]),
    "wrench": (1.1, [(0.2, "rub", 0.07), (0.7, "rub", 0.06)]), "tv_remote": (0.8, [(0.02, "click", 0.16)]), "hand_fan": (0.36, [(0.25, "swish", 0.05)]), "fishing_rod": (2.4, [(0.1, "swish", 0.14)]), "umbrella": (3.0, []),
    "toothbrush": (0.26, [(0.0, "toothbrush", 0.2)]), "laptop": (0.5, [(0.0, "typing", 0.18)]), "controller": (1.6, [(0.02, "typing", 0.1)])}
LONG_ONES = {"toothbrush": 1.5, "typing": 1.6, "vacuum": 1.25}   # estos llenan solos varias vueltas: no se pisan
# lo que ya tiene su propio gesto: `use` lo busca solo (= Tools.useAs)
USE_OWN = {"hammer": "hammer", "salt": "sprinkle", "magnifier": "inspect", "notepad": "write", "three_sweater": "inspect", "smartphone": "phone"}


MAKE = {"heart": heart, "twinge": twinge, "rub": rub, "riff": riff, "slap": slap, "thump": thump, "pow": pow_, "smooch": smooch, "crunch": crunch, "glug": glug, "snore": snore, "pluck": pluck,
        "chatter": chatter, "scribble": scribble, "swish": swish, "pop": pop, "drill": drill, "click": lambda seed: S.click(seed), "vacuum": _named("vacuum", 1.25), "toothbrush": _named("toothbrush"), "typing": _named("typing")}

# Lo que se recoge del suelo; lo demás lo saca de detrás de la espalda, con su «pop» (= Hold2.FROM_FLOOR, 26-12-2026)
FROM_FLOOR = {
    "bag", "trash_bag", "cash", "wallet", "card", "ball", "football", "bowling_ball", "tennis_ball", "snowball", "smartphone", "six_socks", "sweater",
    "three_sweater", "jacket", "tiny_shirt", "reunion_tee", "gift", "parcel", "moving_box", "moving_box_gary", "suitcase", "briefcase", "purse", "bucket",
    "plant_pot", "pillow", "newspaper", "letter", "note", "receipt", "ticket", "scratch_ticket", "wet_paper", "coupon", "car_keys", "store_key", "teddy",
    "dog_treat", "lint", "screw", "garden_hose", "leaf_blower", "snow_shovel", "spade", "quarter", "broom", "vacuum", "watering_can", "fishing_rod", "umbrella", "dumbbell",
    "baseball_bat", "golf_club", "string_lights", "toilet_paper", "lid_box", "lid_box_red", "ice_bag", "controller", "tv_remote", "flashlight", "mushroom",
    "match", "duct_tape", "tape_measure", "bomb", "fire_extinguisher", "photo", "list"}


# Cuántas maneras hay de hacer cada gesto, contando la de siempre (= Attitudes.ts VARIANTS), y cuáles solo valen si está solo.
VARIANTS = {"cheer": 6, "recoil": 6, "facepalm": 3, "laugh": 4, "scream": 4, "shiver": 3, "clap": 3, "look": 4}
SOLO_VARIANTS = {("facepalm", 1), ("cheer", 5), ("recoil", 5), ("laugh", 3)}
# …y las que solo valen con un ánimo (= `only` y `not` de Attitudes.ts)
ONLY_MOODS = {("clap", 1): {"smug", "bored", "angry", "neutral", "disgust", "evil", "confused", "stoned"}, ("clap", 2): {"happy", "love", "shock"}}
NOT_MOODS = {("scream", 1): {"angry"}, ("laugh", 3): {"evil"}}
POSE_MOOD = {"cheer": "happy", "clap": "happy", "laugh": "happy", "scream": "scared", "recoil": "shock", "shiver": "scared", "facepalm": "sad", "look": "confused"}   # = Toon3D.POSE_MOOD
# compases de esas versiones (= Attitudes.ts)
STRUM_W, HEEL_S, STOMP_W, SLOW_CLAP_S, RUB_S, RUB_W = 13.2, 1.45, 11, 0.78, 3.6, 17


def variety_seed(beats: list[dict]) -> int:
    """Por dónde empieza la variedad de gestos del vídeo (= InfoScene.varietySeed)."""
    b = beats[0] if beats else {}
    return sum(ord(c) for c in f"{b.get('head') or ''}{b.get('hi') or ''}") % 97


def variant(pose: str, start: int, *, pair: bool = False, prop: str | None = None, mood: str | None = None) -> int:
    """Qué versión del gesto se ve (0 = la de siempre; = Attitudes.variantOf)."""
    n = VARIANTS.get(pose, 1)
    if n == 1 or prop:
        return 0
    m = POSE_MOOD.get(pose, "neutral") if mood == "neutral" else mood or "smug"   # sin ánimo en el guion, InfoScene pone «smug»
    for i in range(n):
        v = (start + i) % n
        k = (pose, v)
        if (pair and k in SOLO_VARIANTS) or (k in ONLY_MOODS and m not in ONLY_MOODS[k]) or m in NOT_MOODS.get(k, ()):
            continue
        return v
    return 0


# A MITAD DE PLANO, OTRA MANERA DE HACERLO (27-12-2026): celebrar, gritar o reírse más de un segundo pasa a otra versión en una palabra fuerte (= Keys.poseKeys con `moves` y Attitudes.versionOf)
CYCLE = {"cheer": (0, 1, 2, 3), "shrug": (0, 1, 2), "flex": (0, 2, 1), "wave": (0, 1, 2), "scream": (0, 1, 2), "laugh": (0, 1, 2), "shiver": (0, 1, 2)}
ENTER, LEAD, ANTIC, NEAR, FIRST, FAR, SWAP = 0.55, 0.1, 0.09, 0.58, 0.14, 1.3, 1.15   # = Keys.ts


def _hash(a: float, b: float = 0) -> float:
    x = math.sin(a * 127.1 + b * 311.7 + 74.7) * 43758.5453
    return x - math.floor(x)


def swap_times(dur: float, start: float, mute: bool = False) -> list[float]:
    """Segundos del gesto en que pasa a otra manera de hacerlo."""
    voice = [(a - start, k) for a, k in VOICE or []]
    at0, n, i, big, out = ENTER, 0, 0, 0.0, []
    for _ in range(200):
        first, at = at0 + (NEAR if n else FIRST), None
        while i < len(voice):
            t = voice[i][0] + (0.16 if mute else 0)
            if t >= first and voice[i][1] >= (0.8 if mute else 0.5):
                at = t
                break
            i += 1
        h = _hash(math.floor(at0 * 30 + 0.5))
        fill = at0 + (FAR - 0.45 * h if n else 0.72 - 0.22 * h)
        if at is None or at > fill + 0.3:
            at, top = fill, 0.3
            for t, k in ([] if mute else voice):
                if t > fill + 0.25:
                    break
                if t >= first and k > top:
                    top, at = k, t
        if at - LEAD - ANTIC > dur:
            break
        if at - big >= SWAP:
            big = at
            out.append(at - LEAD)
        at0, n = at, n + 1
    return out


def swapped(pose: str, var: int, kv: int, *, pair: bool = False, mood: str | None = None) -> int:
    """Qué versión toca tras `kv` cambios si el plano empezó con `var` (= Attitudes.versionOf)."""
    c = CYCLE.get(pose)
    if not c or not kv or (pose, var) == ("laugh", 3):              # la carcajada grabada ocupa todo el cuerpo: no se cambia a mitad
        return var
    m = POSE_MOOD.get(pose, "neutral") if mood == "neutral" else mood or "smug"
    i0 = c.index(var) if var in c else -1
    for j in range(len(c)):
        v = c[(i0 + kv + j) % len(c)]
        k = (pose, v)
        if (pair and k in SOLO_VARIANTS) or (k in ONLY_MOODS and m not in ONLY_MOODS[k]) or m in NOT_MOODS.get(k, ()) or (v == var and j < len(c) - 1):
            continue
        return v
    return var


def acted(pose: str, dur: float, *, pair: bool = False, prop: str | None = None, first: bool = False, var: int = 0, start: float = 0.0, mood: str | None = None, mute: bool = False, swaps: bool = True) -> list[tuple[float, str, float]]:
    """Los sonidos del gesto en el plano entero, con sus cambios de manera."""
    cuts = [] if prop or not swaps or pose not in CYCLE else swap_times(dur, start, mute)
    out: list[tuple[float, str, float]] = []
    for kv in range(len(cuts) + 1):
        a, z = cuts[kv - 1] if kv else 0.0, cuts[kv] if kv < len(cuts) else dur
        out += [e for e in events(pose, dur, pair=pair, prop=prop, first=first, var=swapped(pose, var, kv, pair=pair, mood=mood), start=start) if a <= e[0] < z]
    return out


def events(pose: str, dur: float, *, pair: bool = False, prop: str | None = None, first: bool = False, var: int = 0, start: float = 0.0) -> list[tuple[float, str, float]]:
    """[(segundo del GESTO, sonido, volumen)] de un gesto que dura `dur`. `first`: el gesto acaba de empezar (no venía del beat anterior).
    `var`: qué versión del gesto se ve (`variant`). `start`: en qué segundo del vídeo empieza."""
    out: list[tuple[float, str, float]] = []

    def rep(t0: float, step: float, name: str, gain: float, top: int = MAX_REPS) -> None:
        for j in range(top):
            if t0 + j * step >= dur - 0.03:
                break
            out.append((t0 + j * step, name, gain * (1 - 0.06 * j)))

    if pose == "punch":
        rep(JAB_T0, 1 / JAB_HZ, "pow" if pair else "swish", 0.34 if pair else 0.16)
    elif pose == "shove":
        out += [(SHOVE_AT - 0.12, "swish", 0.2), (SHOVE_AT, "thump", 0.36)] if pair else [(JAB_T0, "swish", 0.16)]
    elif pose == "high_five" and pair:
        out.append((FIVE_AT, "slap", 0.4))
    elif pose == "kiss":
        out.append((0.5 if pair else 0.6, "smooch", 0.3))
    elif pose == "hug":
        out.append((0.28, "thump", 0.13))
    elif pose == "pat" and pair:
        rep(math.pi / 7.5, math.pi / 7.5, "thump", 0.12, 4)
    elif pose == "shake":   # le sacude: un golpe sordo por vaivén (Gestures.SHAKE_W)
        rep(0.12, 2 * math.pi / SHAKE_W, "thump", 0.13, 6)
    elif pose == "facepalm":
        if var != 2:   # pellizcarse la nariz no suena
            out.append((0.3, "slap", 0.2))
    elif pose == "recoil" and var == 1:   # salto del susto: despega y cae
        out += [(0.04, "swish", 0.15), (0.45, "thump", 0.2)]
    elif pose == "recoil" and var == 4:   # la mano al pecho: el corazón
        rep(0.3, 0.73, "heart", 0.2, 3)
    elif pose == "recoil" and var == 5:   # se da la vuelta y se tapa
        out.append((0.04, "swish", 0.15))
    elif pose == "look" and var == 1:   # se frota los ojos: no se lo cree
        rep(0.1, RUB_S, "rub", 0.13, 2)
    elif pose == "clap" and not prop and var == 1:   # despacio, con retintín
        rep(0.3, SLOW_CLAP_S, "slap", 0.24, 5)
    elif pose == "clap" and not prop:
        rep(math.pi / 2 / CLAP_W, math.pi / CLAP_W, "slap", 0.2, 8)
    elif pose == "cheer" and var == 4:   # guitarra de aire: dos acordes
        rep(0.1, 1.15, "riff", 0.15, 2)
    elif pose == "cheer" and var == 5:   # taconazo: despega, choca los talones y cae
        rep(0.24, HEEL_S, "swish", 0.13, 2); rep(0.6, HEEL_S, "slap", 0.13, 2); rep(0.86, HEEL_S, "thump", 0.17, 2)
    elif pose == "scream" and var == 3:   # pataleta
        rep(math.pi / STOMP_W, math.pi / STOMP_W, "thump", 0.14, 8)
    elif pose == "cheer" and var == 1:   # «¡sí!»: el puño que baja
        rep(0.25, 0.95, "swish", 0.13, 3)
    elif pose == "cheer" and var == 3:   # encogido y… salta
        rep(0.62, 1.75, "swish", 0.13, 2); rep(1.02, 1.75, "thump", 0.12, 2)
    elif pose == "cheer" and var == 0:
        rep(math.pi / HOP_W, math.pi / HOP_W, "thump", 0.07, 5)
    elif pose == "jump":
        rep(0.18, 1.0, "swish", 0.13, 3); rep(0.78, 1.0, "thump", 0.2, 3)
    elif pose == "eat":
        rep(BITE_AT, EAT_S, "crunch", 0.2, 3)
    elif pose == "drink":
        rep(0.55, 2.4, "glug", 0.2, 2)
    elif pose == "spin":
        out += [(0.3, "swish", 0.18), (0.95, "swish", 0.15)]
    elif pose == "sneak":
        rep(math.pi / SNEAK_W / 2, math.pi / SNEAK_W / 2, "pluck", 0.17, 6)   # pie arriba, pie abajo
    elif pose in ("shiver", "cold"):
        rep(0.15, 1.5, "chatter", 0.09, 2)
        if var == 1 and pose == "shiver":   # a saltitos de un pie a otro
            rep(math.pi / 9.4, math.pi / 9.4, "thump", 0.06, 6)
    elif pose in ("write", "sign"):
        rep(0.2, 1.4, "scribble", 0.1, 2)
    elif pose in ("dead", "faint", "lie") and first:   # se tira al suelo (Gestures.WHOLE.lie)
        out.append((PLOP_AT, "thump", 0.26))
    elif pose == "use" and prop in TOOLS:
        turn, hits = TOOLS[prop]; last: dict[str, float] = {}
        for j in range(24):
            for u, name, gain in hits:
                at = (j + u) * turn
                if at < dur - 0.03 and at - last.get(name, -9.0) >= LONG_ONES.get(name, 0.0) - 0.02 and len(out) < 14:
                    out.append((at, name, gain * (1 - 0.03 * min(j, 6)))); last[name] = at
    elif pose == "grab":
        if prop and not pair and prop not in FROM_FLOOR and not prop.startswith("phone_"):
            out += [(0.05, "swish", 0.08), (0.32, "swish", 0.16), (0.53, "pop", 0.3)]
        else:
            out += [(0.1, "swish", 0.13)] + ([(0.38, "thump", 0.07)] if prop and not pair else [])
    elif pose == "sore":   # la espalda: cada punzada, en la palabra fuerte (Gestures.sorePain)
        out += [(t, "twinge", 0.22 * (1 - 0.12 * j)) for j, t in enumerate(voice_hits(dur, start, SORE_S, SORE_AT)[:3])]
    return [(t, n, g) for t, n, g in out if t < dur - 0.02]


# LO QUE RUEDA O LLEVA MOTOR (26-12-2026): lo que empuja (Push.ts) o donde va subido (Rides.ts) se oye mientras se ve; antes, mudo.
# ride: (bucle de piece_sounds, velocidad de la cinta, dB medios en marcha, dB parado o None si calla, cada cuántos segundos chirría la rueda)
WHEELS: dict[str, tuple[str, float, float, float | None, float]] = {
    "cart": ("roll_cart", 1.0, -28.0, None, 0), "push_cart": ("roll_cart", 1.0, -27.0, None, 0), "push_stroller": ("roll_hard", 1.3, -33.0, None, 0), "push_barrow": ("roll_hard", 0.8, -31.0, None, 0.8),
    "push_dolly": ("roll_hard", 0.92, -30.0, None, 0), "push_bin": ("roll_hard", 0.72, -28.0, None, 0), "push_mower": ("mower", 1.0, -26.0, -29.0, 0), "car": ("engine_car", 1.0, -29.0, -31.5, 0),
    "clothes_car": ("engine_car", 1.0, -29.0, -31.5, 0), "jetski": ("engine_boat", 1.0, -27.0, -29.0, 0), "golf": ("ev", 1.0, -31.0, -36.0, 0), "scooter": ("ev", 1.35, -31.0, None, 0), "bumper": ("ev", 0.8, -30.0, -33.0, 0)}


def eek(seed: int) -> np.ndarray:
    """La rueda de la carretilla que pide aceite."""
    t = _t(0.17); u = t / 0.17; f = (1480 + 90 * (seed % 5)) * (1 + 0.34 * np.sin(np.pi * u) ** 0.7); ph = 2 * np.pi * np.cumsum(f) / S.SR
    return (np.sin(ph) + 0.45 * np.sin(2 * ph + 1) + 0.25 * np.sin(3 * ph)) * np.sin(np.pi * u) ** 0.8 * (0.8 + 0.2 * np.sin(2 * np.pi * 61 * t))


@functools.lru_cache(maxsize=1)
def _scrolls() -> dict[str, float]:
    """Los sitios que pasan corriendo por detrás (pieza `scroller`) y a cuántos metros por segundo: ahí se rueda aunque él vaya quieto o saludando."""
    from . import piece_sounds as P
    v = {n: max([abs(float(q[4].get("v", 0))) for q in props if q and q[0] == "scroller" and len(q) > 4 and isinstance(q[4], dict)], default=0.0) for n, props in P._places().items()}; return {n: x for n, x in v.items() if x >= 1}


def wheels(ride: str, pose: str, dur: float, seed: int, slow: bool = False, passing: float = 0.0) -> np.ndarray | None:
    """Lo que suena la rueda o el motor durante `dur` segundos, ya a su volumen; None si está parado y no lleva motor. `passing`: a cuánto pasa el sitio por detrás."""
    from . import piece_sounds as P
    name, rate, on, idle, squeak = WHEELS[ride]; go = pose in ("walk", "run") or passing >= 1; db = on if go else idle
    if db is None or dur < 0.3:
        return None
    k = rate * (1.2 if pose == "run" or passing > 3 else 1.0) * (0.5 if slow else 1.0); n = int(dur * S.SR); x = np.asarray(P.LOOP[name](seed, dur * k + 0.1)); x = np.interp(np.arange(n) * k, np.arange(len(x)), x); x = x / max(1e-9, float(np.sqrt(np.mean(x ** 2))))
    if squeak and go:
        step = squeak / k * rate
        for j in range(int((dur - 0.3) / step) + 1):
            i = int((0.16 + j * step) * S.SR); y = eek(seed + j); m = min(len(y), n - i); x[i:i + m] += 1.5 * y[:m]
    i, j = int(0.05 * S.SR), int(0.1 * S.SR); x[:i] *= np.linspace(0, 1, i); x[-j:] *= np.linspace(1, 0, j)
    return x * 10 ** (db / 20)


PLUCK_HZ = (196.0, 146.8, 220.0, 164.8, 185.0)   # las notas de las puntillas, en orden


def place(buf: np.ndarray, scene: dict, si: int, fps: int) -> list[tuple[float, str]]:
    """Pone los sonidos de los gestos de una escena 3D. Devuelve [(segundo, sonido)] para las pruebas."""
    v = scene.get("visual") or {}
    beats = v.get("beats") or []
    start, total = scene["start"] / fps, scene["frames"] / fps
    done: list[tuple[float, str]] = []
    prev: dict[int, str] = {}
    base, used = variety_seed(beats), {}   # veces que ha salido ya cada gesto (= InfoScene, `_nth`)
    for k, b in enumerate(beats):
        nth: dict[int, int] = {}
        for x in (b.get("graphic") if isinstance(b.get("graphic"), list) else [b.get("graphic")]):
            if isinstance(x, dict) and x.get("type") == "mascot":
                key = (str(x.get("who") or "earl") != "earl", x.get("pose")); used[key] = used.get(key, -1) + 1; nth[id(x)] = used[key]
        a = float(b.get("at", 0.0))
        z = float(beats[k + 1].get("at", 0.0)) if k + 1 < len(beats) else total
        if b.get("insert") or b.get("freeze") or z - a < 0.2 or not str(b.get("bg") or v.get("bg") or "").startswith("toon_"):
            continue
        g = b.get("graphic")
        who = [x for x in (g if isinstance(g, list) else [g]) if isinstance(x, dict) and x.get("type") == "mascot"][:2]
        slow = 4.0 if b.get("slowmo") else 1.0
        lead = OPEN_LEAD if si == 0 and k == 0 else CUT_LEAD if k == 0 else 0.0
        both = next((str(m.get("pose")) for m in who if m.get("pose") in TOGETHER), None)
        for j, m in enumerate(who):
            pose = both or str(m.get("pose") or "")
            if both and j:
                continue
            pan = max(-0.35, min(0.35, (float(m.get("x") or 0.5) - 0.5) * 0.8))
            if m.get("ride") in WHEELS:   # las ruedas o el motor, todo el plano
                x = wheels(m["ride"], pose, z - a, 7300 + si * 53 + k * 7 + j, slow > 1, _scrolls().get(str(b.get("bg") or v.get("bg") or "").replace("toon_", "", 1), 0.0))
                if x is not None:
                    S._place(buf, x, start + a, 1.0, pan); done += [(round(start + a + q, 2), WHEELS[m["ride"]][0]) for q in range(int(z - a) + 1)]
            for n, (t, name, gain) in enumerate(acted(pose, (z - a) + lead, pair=len(who) > 1, prop=m.get("prop"), first=prev.get(j) != pose and (pose not in ("lie", "dead", "sleep") or prev.get(j) not in (None, "fall", "lie", "dead", "sleep")), mood=m.get("mood"), mute=bool(j), swaps=not m.get("ride"),
                                                          var=variant(pose, base + nth.get(id(m), 0), pair=len(who) > 1, prop=m.get("prop"), mood=m.get("mood")), start=start + a - lead)):
                at = a + (t - lead) * slow
                if at < a - 0.02 or at >= z - 0.02:
                    continue
                seed = 7100 + si * 53 + k * 7 + n + 3 * j
                x = pluck(seed, PLUCK_HZ[n % len(PLUCK_HZ)]) if name == "pluck" else MAKE[name](seed)
                S._place(buf, x, start + at, gain * (0.8 if j else 1.0), pan)
                done.append((round(start + at, 2), name))
            prev[j] = pose
        if b.get("fx") == "zzz":   # duerme: ronca mientras dura
            for n in range(3):
                at = a + 0.25 + 2.3 * n
                if at + 1.0 > z:
                    break
                S._place(buf, snore(7900 + si * 11 + n), start + at, 0.17)
                done.append((round(start + at, 2), "snore"))
    for n, t in enumerate(scene.get("hics") or []):   # borracho: el hipo, en las pausas de la voz, y la pompa que se rompe (buzz.py, Tipsy.ts)
        S._place(buf, hic(8300 + si * 7 + n), t, HIC_GAIN)
        done.append((round(t, 2), "hic"))
        if t + BUBBLE_S < start + total:
            S._place(buf, pop(8400 + si * 7 + n), t + BUBBLE_S, 0.07)
            done.append((round(t + BUBBLE_S, 2), "pop"))
    return done
