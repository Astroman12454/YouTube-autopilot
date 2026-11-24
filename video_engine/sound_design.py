"""Diseño sonoro de las escenas vivas: efectos de objeto, de narración y fondos ambientales.

Todo se sintetiza aquí (numpy, determinista, semilla fija): no hay grabaciones de terceros, así que no hay
licencias que documentar ni riesgo de que un sonido parezca una grabación histórica real.
Niveles: cada efecto se normaliza a un pico de referencia (−12 dBFS) y luego se aplica su ganancia en dB del
plan; los fondos ambientales van a ~−36 dBFS RMS. El bus completo se mezcla con ducking bajo la voz (editor.py).
"""
from __future__ import annotations

import numpy as np

SR = 48000
REF_PEAK = 10 ** (-12 / 20)


def _rng(seed: int) -> np.random.Generator:
    return np.random.default_rng(seed)


def _t(d: float) -> np.ndarray:
    return np.arange(int(d * SR)) / SR


def _lp(x: np.ndarray, k: int) -> np.ndarray:
    """Paso bajo barato (media móvil vectorizada)."""
    if k <= 1:
        return x
    c = np.cumsum(np.concatenate([[0.0], x]))
    y = (c[k:] - c[:-k]) / k
    return np.concatenate([np.full(k - 1, y[0] if len(y) else 0.0), y])


def _hp(x: np.ndarray, k: int) -> np.ndarray:
    return x - _lp(x, k)


def _env(n: int, a: float, d: float) -> np.ndarray:
    t = np.arange(n) / SR
    return np.minimum(1, t / max(a, 1e-4)) * np.exp(-t / max(d, 1e-4))


def _norm(x: np.ndarray) -> np.ndarray:
    p = np.max(np.abs(x)) or 1.0
    return x / p * REF_PEAK


# ---------------------------------------------------------------- efectos
def metal_scrape(seed=1):
    t = _t(1.1)
    n = _rng(seed).uniform(-1, 1, len(t))
    tone = sum(np.sin(2 * np.pi * f * t * (1 + 0.04 * np.sin(2 * np.pi * 3 * t))) for f in (620, 1130, 1810))
    x = _hp(n, 6) * 0.6 * (0.6 + 0.4 * np.sin(2 * np.pi * 7 * t)) + tone * 0.15
    clank = np.zeros_like(t)
    i = int(0.95 * SR)
    m = min(len(t) - i, int(0.15 * SR))
    clank[i:i + m] = np.sin(2 * np.pi * 240 * t[:m]) * np.exp(-t[:m] * 30)
    return _norm(x * np.minimum(1, t / 0.08) * np.exp(-np.maximum(t - 0.9, 0) * 12) + clank * 1.5)


def door_creak(seed=2):
    t = _t(1.4)
    f = 180 + 120 * np.sin(2 * np.pi * 0.7 * t) + 40 * np.sin(2 * np.pi * 9 * t)
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = np.sign(np.sin(ph)) * 0.3 + np.sin(ph * 2.01) * 0.3
    x = _lp(x, 8) * (0.5 + 0.5 * np.abs(np.sin(2 * np.pi * 11 * t)))
    return _norm(x * np.minimum(1, t / 0.1) * np.exp(-np.maximum(t - 1.1, 0) * 8))


def water_lap(seed=3, d=3.0):
    t = _t(d)
    n = _rng(seed).uniform(-1, 1, len(t))
    waves = (0.5 + 0.5 * np.sin(2 * np.pi * 0.7 * t)) ** 3 + 0.6 * (0.5 + 0.5 * np.sin(2 * np.pi * 1.13 * t + 1)) ** 4
    return _norm(_lp(n, 40) * waves * np.minimum(1, t / 0.4) * np.minimum(1, (d - t) / 0.5))


def car_pass(seed=4, d=2.6):
    t = _t(d)
    n = _rng(seed).uniform(-1, 1, len(t))
    env = np.exp(-((t - d * 0.5) / (d * 0.22)) ** 2)
    f = 70 * (1.06 - 0.12 * (t / d))
    motor = np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.5 * np.sin(4 * np.pi * np.cumsum(f) / SR)
    x = (_lp(n, 18) * 0.8 + motor * 0.4) * env
    pan = t / d
    return _norm(x), pan


def tension_swell(seed=5, d=1.8):
    t = _t(d)
    x = sum(np.sin(2 * np.pi * f * t) for f in (110, 116.5, 220.4)) * (t / d) ** 2.5
    x[-int(0.04 * SR):] *= np.linspace(1, 0, int(0.04 * SR))
    return _norm(x)


def switch_click(seed=6):
    t = _t(0.12)
    n = _rng(seed).uniform(-1, 1, len(t))
    return _norm(_hp(n, 3) * np.exp(-t * 90) + np.sin(2 * np.pi * 2400 * t) * np.exp(-t * 120) * 0.4)


def low_hum(seed=7, d=2.5):
    t = _t(d)
    x = np.sin(2 * np.pi * 60 * t) + 0.4 * np.sin(2 * np.pi * 120 * t)
    return _norm(x * np.minimum(1, t / 0.3) * np.minimum(1, (d - t) / 0.4)) * 0.6


def reveal_hit(seed=8):
    t = _t(1.6)
    body = np.sin(2 * np.pi * (42 + 50 * np.exp(-t * 14)) * t) * np.exp(-t * 2.4)
    air = _hp(_rng(seed).uniform(-1, 1, len(t)), 4) * np.exp(-t * 18) * 0.25
    return _norm(body + air)


def clock_tick(seed=9, d=2.0):
    t = _t(d)
    x = np.zeros_like(t)
    for k in range(int(d / 0.5)):
        i = int(k * 0.5 * SR)
        m = min(len(t) - i, int(0.03 * SR))
        x[i:i + m] += np.sin(2 * np.pi * (3200 if k % 2 else 2600) * t[:m]) * np.exp(-t[:m] * 260)
    return _norm(x)


def metal_clatter(seed=10):
    t = _t(0.9)
    x = np.zeros_like(t)
    r = _rng(seed)
    for k, at in enumerate((0.0, 0.11, 0.19, 0.31, 0.45)):
        i = int(at * SR)
        m = len(t) - i
        f = r.uniform(900, 2600)
        x[i:] += np.sin(2 * np.pi * f * t[:m]) * np.exp(-t[:m] * (30 + k * 8)) * (1 - k * 0.15)
    return _norm(x)


def paper_slide(seed=11):
    t = _t(0.6)
    n = _rng(seed).uniform(-1, 1, len(t))
    return _norm(_hp(_lp(n, 4), 20) * np.sin(np.pi * t / 0.6) ** 1.5)


def paper_unfold(seed=12):
    t = _t(0.9)
    n = _rng(seed).uniform(-1, 1, len(t))
    crinkle = (_rng(seed + 1).uniform(0, 1, len(t)) > 0.995).astype(float)
    return _norm(_hp(_lp(n, 3), 15) * 0.5 * np.sin(np.pi * t / 0.9) + _lp(crinkle, 20) * 6)


def photo_flick(seed=13):
    t = _t(0.25)
    n = _rng(seed).uniform(-1, 1, len(t))
    return _norm(_hp(n, 4) * np.exp(-t * 25) + np.sin(2 * np.pi * 300 * t) * np.exp(-t * 40) * 0.3)


def paper_whoosh(seed=14):
    t = _t(0.9)
    n = _rng(seed).uniform(-1, 1, len(t))
    return _norm(_lp(n, 6) * np.sin(np.pi * t / 0.9) ** 2 * (0.6 + 0.4 * np.sin(2 * np.pi * 14 * t)))


def pin(seed=15):
    t = _t(0.15)
    return _norm(np.sin(2 * np.pi * 1700 * t) * np.exp(-t * 60) + _hp(_rng(seed).uniform(-1, 1, len(t)), 3) * np.exp(-t * 200))


def string_pull(seed=16):
    t = _t(0.9)
    n = _rng(seed).uniform(-1, 1, len(t))
    return _norm(_hp(n, 10) * 0.4 * np.sin(np.pi * t / 0.9) + np.sin(2 * np.pi * 180 * t) * np.exp(-t * 6) * 0.2)


def stamp(seed=17):
    t = _t(0.35)
    return _norm(np.sin(2 * np.pi * 75 * t) * np.exp(-t * 12) + _lp(_rng(seed).uniform(-1, 1, len(t)), 4) * np.exp(-t * 50) * 0.6)


# ------------------------------------------------------------- AV3: efectos por evento de personaje/objeto
def footstep_gravel(seed=31):
    """Pisada sobre grava/alquitrán: golpe sordo + granulado corto."""
    t = _t(0.22)
    r = _rng(seed)
    thump = np.sin(2 * np.pi * (70 + 40 * np.exp(-t * 40)) * t) * np.exp(-t * 38)
    grit = _hp(r.uniform(-1, 1, len(t)), 3) * np.exp(-t * 26) * (r.uniform(0, 1, len(t)) > 0.6)
    return _norm(thump * 0.8 + _lp(grit, 2) * 0.9)


def footstep_wood(seed=51):
    """Pisada interior: suela y breve resonancia de tablón, sin gravilla."""
    t = _t(.23)
    n = _rng(seed).uniform(-1, 1, len(t))
    thump = np.sin(2 * np.pi * 105 * t) * np.exp(-t * 30)
    knock = np.sin(2 * np.pi * 280 * t) * np.exp(-t * 42) * .3
    return _norm((thump * .85 + knock + _lp(n, 20) * .18) * np.minimum(1, t / .002))


def footstep_stone(seed=52):
    """Suela sobre baldosa: ataque duro, cola muy corta y seca."""
    t = _t(.15)
    n = _rng(seed).uniform(-1, 1, len(t))
    x = np.sin(2 * np.pi * 190 * t) * .55 + _hp(n, 4) * .24
    return _norm(x * _env(len(t), .001, .025))


def footstep_soft(seed=53):
    """Alfombra: contacto amortiguado, sin resonancia metálica."""
    t = _t(.16)
    n = _rng(seed).uniform(-1, 1, len(t))
    x = np.sin(2 * np.pi * 70 * t) * .4 + _lp(n, 65) * .2
    return _norm(x * _env(len(t), .004, .035))


def paddle_splash(seed=32):
    """Palada: entrada de la pala (chapoteo) y arrastre del agua."""
    t = _t(0.7)
    r = _rng(seed)
    n = r.uniform(-1, 1, len(t))
    plop = np.sin(2 * np.pi * (380 + 500 * np.exp(-t * 30)) * t) * np.exp(-t * 30) * 0.4
    wash = _lp(_hp(n, 6), 3) * np.exp(-t * 6) * np.minimum(1, t / 0.02)
    drops = _lp((r.uniform(0, 1, len(t)) > 0.997).astype(float), 8) * np.exp(-t * 4) * 3
    return _norm(plop + wash + drops)


def water_push(seed=33):
    """Empuje de la balsa al separarse de la orilla: masa de agua grave."""
    t = _t(1.4)
    n = _rng(seed).uniform(-1, 1, len(t))
    return _norm(_lp(n, 40) * np.sin(np.pi * t / 1.4) ** 2 + _lp(_hp(n, 4), 3) * 0.25 * np.exp(-t * 3))


def grate_rattle(seed=34):
    """Tirón de una rejilla atornillada: traqueteo metálico corto que no se suelta."""
    t = _t(0.45)
    r = _rng(seed)
    x = np.zeros_like(t)
    for k, at in enumerate((0.0, 0.035, 0.07, 0.12)):
        i = int(at * SR)
        m = len(t) - i
        f = (520, 760, 610, 900)[k]
        x[i:] += np.sin(2 * np.pi * f * t[:m]) * np.exp(-t[:m] * 45) * (1 - k * 0.18)
    grit = _hp(r.uniform(-1, 1, len(t)), 3) * np.exp(-t * 30) * 0.3
    return _norm(x + grit)


def searchlight_on(seed=35):
    """Encendido de reflector: chasquido de relé + zumbido eléctrico que se asienta."""
    t = _t(1.6)
    clunk = np.sin(2 * np.pi * 95 * t) * np.exp(-t * 25) + _hp(_rng(seed).uniform(-1, 1, len(t)), 3) * np.exp(-t * 60) * 0.5
    hum = (np.sin(2 * np.pi * 120 * t) + 0.3 * np.sin(2 * np.pi * 240 * t)) * np.minimum(1, t / 0.15) * np.exp(-t * 1.2) * 0.35
    return _norm(clunk + hum)


def foghorn(seed=36):
    """Sirena de niebla lejana (sintetizada, genérica): dos tonos graves con cola de eco."""
    t = _t(3.2)
    env = np.minimum(1, t / 0.25) * np.minimum(1, np.maximum(0, (2.2 - t) / 0.6))
    tone = (np.sin(2 * np.pi * 110 * t) + 0.6 * np.sin(2 * np.pi * 165 * t) + 0.25 * np.sin(2 * np.pi * 220 * t)) * env
    echo = np.concatenate([np.zeros(int(0.35 * SR)), tone[: len(t) - int(0.35 * SR)]]) * 0.35
    return _norm(_lp(tone + echo, 6))


# --------------------------------------------------------- sincronía de gestos
def pen_scratch(seed=41):
    """Un único trazo audible de pluma, no una ráfaga de escritura a destiempo."""
    t = _t(.115)
    noise = _rng(seed).uniform(-1, 1, len(t))
    x = _hp(noise, 8) * _env(len(t), .004, .042)
    return _norm(x * .8)


def tool_tap(seed=42):
    """Impacto corto de cincel/herramienta sincronizado con el contacto del gesto."""
    t = _t(.16)
    noise = _rng(seed).uniform(-1, 1, len(t))
    x = .6 * np.sin(2 * np.pi * 380 * t) + .4 * _hp(noise, 3)
    return _norm(x * _env(len(t), .002, .036))


def cloth_rustle(seed=43):
    t = _t(.22)
    noise = _rng(seed).uniform(-1, 1, len(t))
    return _norm(_lp(noise, 14) * _env(len(t), .018, .072))


def soft_thud(seed=44):
    t = _t(.25)
    x = np.sin(2 * np.pi * 92 * t) + .15 * _rng(seed).uniform(-1, 1, len(t))
    return _norm(x * _env(len(t), .002, .065))


def lid_creak(seed=45):
    t = _t(.5)
    phase = 2 * np.pi * np.cumsum(150 + 45 * np.sin(2 * np.pi * 2.5 * t)) / SR
    return _norm(np.sin(phase) * np.minimum(1, t / .08) * np.exp(-t * 4))


def lid_latch(seed=46):
    t = _t(.18)
    x = np.sin(2 * np.pi * 310 * t) + .25 * _rng(seed).uniform(-1, 1, len(t))
    return _norm(x * _env(len(t), .001, .025))


def wood_creak_old(seed=71):
    """Low, irregular timber strain; no fabricated screams or violent impact."""
    t = _t(.65)
    n = _rng(seed).uniform(-1, 1, len(t))
    pitch = 115 + 35 * np.sin(2 * np.pi * 2.1 * t)
    phase = np.cumsum(pitch) / SR
    return _norm((np.sin(2 * np.pi * phase) * .7 + _lp(n, 35) * .35) * _env(len(t), .04, .19))


def footstep_mud(seed=72):
    t = _t(.27)
    n = _rng(seed).uniform(-1, 1, len(t))
    return _norm((np.sin(2 * np.pi * 67 * t) * .65 + _lp(n, 24) * .38) * _env(len(t), .003, .055))


def lantern_handle(seed=73):
    t = _t(.22)
    n = _rng(seed).uniform(-1, 1, len(t))
    return _norm((np.sin(2 * np.pi * 690 * t) * .3 + _hp(n, 6) * .23) * _env(len(t), .002, .04))


# Short foley sounds designed for the visible mechanical contact, rather than
# using a dramatic hit or a generic wooden creak for every object.
def car_latch(seed=81):
    t = _t(.24)
    n = _rng(seed).uniform(-1,1,len(t))
    body = np.sin(2*np.pi*95*t)*np.exp(-t*31)
    click = _hp(n,5)*np.exp(-t*94)*.33
    return _norm((body+click)*np.minimum(1,t/.002))


def car_hinge(seed=82):
    t = _t(.42)
    n = _rng(seed).uniform(-1,1,len(t))
    f = 260+55*np.sin(2*np.pi*4*t)
    tone = np.sin(2*np.pi*np.cumsum(f)/SR)*.25
    return _norm((tone+_lp(n,15)*.35)*np.sin(np.pi*t/.42)**2)


def seat_contact(seed=83):
    t = _t(.34)
    n = _rng(seed).uniform(-1,1,len(t))
    return _norm((.45*np.sin(2*np.pi*83*t)+.2*_lp(n,18))*_env(len(t),.012,.09))


def chair_shift(seed=84):
    t = _t(.39)
    n = _rng(seed).uniform(-1,1,len(t))
    tone = np.sin(2*np.pi*np.cumsum(135+27*np.sin(2*np.pi*8*t))/SR)
    return _norm((tone*.3+_lp(n,10)*.4)*_env(len(t),.025,.11))


def handset_lift(seed=85):
    t = _t(.16)
    n = _rng(seed).uniform(-1,1,len(t))
    return _norm((.4*np.sin(2*np.pi*460*t)+.3*_hp(n,5))*_env(len(t),.001,.022))


def paper_handling(seed=86):
    t = _t(.38)
    n = _rng(seed).uniform(-1,1,len(t))
    env = np.sin(np.pi*t/.38)**2
    return _norm(_hp(_lp(n,3),13)*env*(.7+.3*np.sin(2*np.pi*12*t)**2))


def typewriter_key(seed=61):
    t=_t(.065)
    noise=_rng(seed).uniform(-1,1,len(t))
    return _norm((_hp(noise,4)*.65+np.sin(2*np.pi*930*t)*.35)*_env(len(t),.0007,.012))


def transit_roll(seed=62,d=2.6,rail=False):
    t=_t(max(.10,min(15.,d)))
    noise=_rng(seed).uniform(-1,1,len(t))
    u=t/max(d,.1)
    speed=np.sin(np.pi*np.clip(u,0,1))**2
    f=(48 if rail else 67)+speed*(27 if rail else 38)
    phase=2*np.pi*np.cumsum(f)/SR
    motor=np.sin(phase)+.28*np.sin(2*phase)
    rolling=_lp(noise,18)*(1+.25*np.sin(2*np.pi*8*t))
    if rail:
        rolling+=_hp(noise,8)*np.maximum(0,np.sin(2*np.pi*4.5*t))**16*.38
    x=(.48*motor+.7*rolling)*np.sin(np.pi*np.clip(u,0,1))**1.3
    return _norm(x)


def train_roll(seed=62,d=2.6):
    return transit_roll(seed,d,True)


def bus_roll(seed=63,d=2.6):
    return transit_roll(seed,d,False)


EVENTS = {"typewriter_key":typewriter_key,"train_roll":train_roll,"bus_roll":bus_roll,"car_latch":car_latch,"car_hinge":car_hinge,"seat_contact":seat_contact,
          "chair_shift":chair_shift,"handset_lift":handset_lift,"paper_handling":paper_handling, "wood_creak_old": wood_creak_old, "footstep_mud": footstep_mud, "lantern_handle": lantern_handle,
          "metal_scrape": metal_scrape, "door_creak": door_creak, "water_lap": water_lap, "car_pass": car_pass,
          "tension_swell": tension_swell, "switch_click": switch_click, "low_hum": low_hum, "reveal_hit": reveal_hit,
          "clock_tick": clock_tick, "metal_clatter": metal_clatter, "paper_slide": paper_slide, "paper_unfold": paper_unfold,
          "photo_flick": photo_flick, "paper_whoosh": paper_whoosh, "pin": pin, "string_pull": string_pull, "stamp": stamp,
          "footstep_gravel": footstep_gravel, "footstep_wood": footstep_wood, "footstep_stone": footstep_stone, "footstep_soft": footstep_soft, "paddle_splash": paddle_splash, "water_push": water_push,
          "grate_rattle": grate_rattle, "searchlight_on": searchlight_on, "foghorn": foghorn,
          "pen_scratch": pen_scratch, "tool_tap": tool_tap, "cloth_rustle": cloth_rustle,
          "soft_thud": soft_thud, "lid_creak": lid_creak, "lid_latch": lid_latch}


# ------------------------------------------------------------- fondos ambientales
def bed(kind: str, d: float, seed: int = 21) -> np.ndarray:
    t = _t(d)
    r = _rng(seed)
    n = r.uniform(-1, 1, len(t))
    if kind == "rain_bed":
        x = _hp(n, 3) * 0.6 + _lp(n, 30) * 0.4
    elif kind == "water_bed":
        x = _lp(n, 60) * (0.5 + 0.5 * np.sin(2 * np.pi * 0.35 * t) ** 2)
    elif kind == "street_night":
        x = _lp(n, 120) * 0.8 + np.sin(2 * np.pi * 52 * t) * 0.05
    elif kind == "clinical_room":
        x = _lp(n,150)*.7 + .025*np.sin(2*np.pi*50*t)
    elif kind == "station_air":
        x = _lp(n,95)*(.6+.15*np.sin(2*np.pi*.16*t))
    elif kind == "warehouse_air":
        x = _lp(n,220)*.75 + _lp(n,40)*.10
    elif kind == "hotel_room_tone":
        x = _lp(n,270)*.8
    elif kind == "office_hum":
        x = np.sin(2 * np.pi * 60 * t) * 0.2 + np.sin(2 * np.pi * 120 * t) * 0.1 + _lp(n, 200) * 0.5
    elif kind == "prison_tone":
        x = _lp(n, 150) * 0.6
        for at in np.arange(1.7, d, 3.9):   # golpes metálicos lejanos
            i = int(at * SR)
            m = min(len(t) - i, int(0.8 * SR))
            x[i:i + m] += np.sin(2 * np.pi * 330 * t[:m]) * np.exp(-t[:m] * 5) * 0.25
    elif kind == "rural_wind_bed":
        x = _lp(n, 68) * (0.55 + 0.45 * np.sin(2 * np.pi * 0.13 * t))
    elif kind == "barn_ambience":
        x = _lp(n, 125) * .65 + _lp(n, 28) * .15
    elif kind == "wind_bed":
        x = _lp(n, 90) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.17 * t))
    else:  # room_tone
        x = _lp(n, 250) * 0.6
    rms = np.sqrt(np.mean(x ** 2)) or 1.0
    x = x / rms * 10 ** (-36 / 20)
    fade = np.minimum(1, t / 0.25) * np.minimum(1, (d - t) / 0.25)
    return x * fade


# Los reflejos tempranos son deliberadamente discretos; no sustituyen una
# reverberación de convolución ni se aplican a la voz del narrador.
ACOUSTIC_SPACES = {
    "dry": (),  # exteriores abiertos y detalles sin sala
    "room": ((0.033, 0.095), (0.067, 0.050)),
    "wood": ((0.042, 0.11), (0.086, 0.060)),
    "stone": ((0.058, 0.14), (0.117, 0.095), (0.204, 0.035)),
    "hall": ((0.079, 0.15), (0.162, 0.085), (0.27, 0.038)),
    "corridor": ((0.066, 0.12), (0.143, 0.080)),
}


def acoustic_space(anim: dict) -> str:
    """Material del decorado; solo se añade acústica de una sala que existe."""
    explicit = anim.get("acoustic_space")
    if explicit in ACOUSTIC_SPACES:
        return explicit
    setting = str(anim.get("setting") or "").lower()
    place = str(anim.get("place") or "").lower()
    src = setting + " " + place
    if place in ("transport","parking"):
        return "dry"
    if place == "warehouse":
        return "hall"
    if place in ("clinical","interview"):
        return "stone"
    if place == "hotel":
        return "room"
    if any(v in src for v in ("street", "outdoor", "exterior", "water", "forest", "bay", "open_air")):
        return "dry"
    if any(v in src for v in ("gallery", "museum", "cathedral", "church")):
        return "hall"
    if any(v in src for v in ("corridor", "hallway", "tunnel", "passage")):
        return "corridor"
    if any(v in src for v in ("prison", "cell", "vault", "stone", "bank")):
        return "stone"
    if any(v in src for v in ("room", "bedroom", "attic", "wood", "period_room")):
        return "wood"
    return "room"


def _spatial_event(out: np.ndarray, pan: np.ndarray | None, gain: float,
                   space: str, max_len: int) -> tuple[np.ndarray, np.ndarray]:
    """Contacto seco a tiempo exacto + reflejos breves con retardo positivo.

    Reflejos hacia lados opuestos al sonido directo. No introduce pre-eco.
    """
    if max_len <= 0:
        return np.zeros(0), np.zeros(0)
    direct = np.asarray(out[:max_len], dtype=np.float64) * gain
    l, r = np.zeros(max_len), np.zeros(max_len)
    if pan is None:
        l[:len(direct)] = direct
        r[:len(direct)] = direct
    else:
        p = np.clip(np.asarray(pan[:len(direct)]), 0, 1)
        l[:len(direct)] = direct * (1 - p) * 1.4
        r[:len(direct)] = direct * p * 1.4
    taps = ACOUSTIC_SPACES.get(space, ())
    if taps and len(direct):
        for k, (delay, level) in enumerate(taps):
            shift = round(delay * SR)
            if shift >= max_len:
                continue
            m = min(len(direct), max_len - shift)
            # Una reflexión del lado opuesto; valores bajos para preservar la localización.
            if pan is None:
                l[shift:shift + m] += direct[:m] * level * (0.45 if k % 2 else 0.70)
                r[shift:shift + m] += direct[:m] * level * (0.70 if k % 2 else 0.45)
            else:
                # Con panorámica 100 % izquierda/derecha, ninguna reflexión
                # debe colarse artificialmente al canal silenciado.
                p = np.clip(np.asarray(pan[:m]), 0, 1)
                l[shift:shift + m] += direct[:m] * level * (1 - p) * 1.4 * (0.45 if k % 2 else 0.70)
                r[shift:shift + m] += direct[:m] * level * p * 1.4 * (0.70 if k % 2 else 0.45)
    return l, r


def render_scene(anim: dict, d: float) -> tuple[np.ndarray, np.ndarray]:
    """(izquierda, derecha) del diseño sonoro de un plano."""
    n = int(d * SR)
    L, R = np.zeros(n), np.zeros(n)
    if anim.get("bed"):
        b = bed(anim["bed"], d)
        L[: len(b)] += b[:n]
        R[: len(b)] += b[:n]
    space = acoustic_space(anim)
    for ordinal, ev in enumerate(anim.get("sfx", [])):
        fn = EVENTS.get(ev.get("sound"))
        if not fn:
            continue
        # Rotate deterministic surface/contact variations, without changing timing.
        name = ev.get("sound")
        varied = name in ("footstep_gravel","footstep_wood","footstep_stone","footstep_soft","footstep_mud",
                          "paper_handling","cloth_rustle","chair_shift","pen_scratch")
        if name in ("train_roll","bus_roll","car_pass") and ev.get("duration") is not None:
            out=fn(seed=100+ordinal*37,d=max(.1,min(15.,float(ev["duration"]))))
        else:
            out = fn(seed=100+ordinal*37) if varied or name=="typewriter_key" else fn()
        pan = None
        if isinstance(out, tuple):
            out, pan = out
        if ev.get("pan_from") is not None and ev.get("pan_to") is not None:
            pan=np.linspace(np.clip(float(ev["pan_from"]),0,1),np.clip(float(ev["pan_to"]),0,1),len(out))
        if pan is None and ev.get("pan") is not None:
            pan = np.full(len(out), min(max(float(ev["pan"]), 0.0), 1.0))
        g = 10 ** (float(ev.get("gain_db", -6)) / 20)
        i = int(max(0.0, float(ev.get("at", 0))) * SR)
        if i >= n:
            continue
        # Reserve tail for reflections, while bounding memory to the scene.
        wet_n = min(n - i, len(out) + round(.3 * SR))
        ll, rr = _spatial_event(out, pan, g, space, wet_n)
        L[i:i + wet_n] += ll
        R[i:i + wet_n] += rr
    return L, R
