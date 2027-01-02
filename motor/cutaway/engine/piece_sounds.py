"""SONIDO DE LO QUE PASA EN EL SITIO (25-12-2026, repaso de los 12 vídeos de Navidad: «sigue mejorando los vídeos hasta que queden lo más
perfectos posibles»). Sonaban los gestos (foley.py), los rótulos y el clima, pero las PIEZAS del escenario eran mudas: la casa se caía, el
gato tiraba la tele, la cafetería cruzaba el desierto y la gente gritaba sin que se oyera nada. Aquí cada pieza que se mueve suena en el
instante en que se ve (los tiempos son los de Pieces4/5.ts, en segundos desde que entra el plano), el grupo de gente (`crowd`) se oye, y el
guion puede pedir uno suelto con `"snd": [["crash", 0.4], ["horn", 1.0, 0.3]]` en el beat (nombre, segundo, volumen).

Todo es síntesis propia (numpy) más las grabaciones de `sfx_lib`. Siempre por debajo de la voz."""
from __future__ import annotations

import functools
import json
import math
import re
from pathlib import Path

import numpy as np

from . import sfx as S
from .buzz import gait_mood

SR = S.SR
PLACES_FILE = Path(__file__).resolve().parent.parent / "render" / "src" / "kit_places.json"
HAMMER_HZ, HAMMER_HIT = 2.1, 0.72        # = Gestures.ts
PLATES = {"n": 8, "first": 2, "at": 0.42, "step": 0.3}   # = Props28.PLATES
SALT_W = 19.0                            # = Gestures.ts
BUILD_HITS = [(n + HAMMER_HIT) / HAMMER_HZ for n in range(3)]   # = Pieces5.BUILD_HITS


# ------------------------------------------------------------------ herramientas
def _t(sec: float) -> np.ndarray:
    return np.arange(max(1, int(SR * sec))) / SR


def _norm(x: np.ndarray, peak: float = 0.9) -> np.ndarray:
    m = float(np.max(np.abs(x))) if len(x) else 0.0
    return x * (peak / m) if m > 1e-9 else x


def _add(x: np.ndarray, y: np.ndarray, at: float, g: float = 1.0) -> None:
    i = int(at * SR)
    if 0 <= i < len(x):
        m = min(len(y), len(x) - i); x[i:i + m] += g * y[:m]


def _ring(partials, dur: float, seed: int, tick: float = 0.3) -> np.ndarray:
    """Golpe metálico: parciales [(Hz, caída, volumen)] y un chasquido al principio."""
    t = _t(dur); r = np.random.default_rng(seed); x = np.zeros(len(t))
    for f, d, g in partials:
        x += g * np.sin(2 * np.pi * f * (1 + r.uniform(-0.012, 0.012)) * t + r.uniform(0, 6.28)) * np.exp(-t * d)
    n = min(len(t), int(0.02 * SR)); x[:n] += tick * S._band(n, 1500, 9000, seed + 1) * np.exp(-t[:n] * 220)
    return _norm(x)


def _sweep(f0: float, f1: float, dur: float, harm=((1, 1.0),), curve: float = 1.0) -> np.ndarray:
    t = _t(dur); u = (t / t[-1]) ** curve if len(t) > 1 else t; f = f0 * (f1 / f0) ** u; ph = 2 * np.pi * np.cumsum(f) / SR
    return sum(g * np.sin(h * ph) for h, g in harm)


def _edges(x: np.ndarray, a: float = 0.06, b: float = 0.12) -> np.ndarray:
    n = len(x); i, j = max(1, min(n // 2, int(a * SR))), max(1, min(n // 2, int(b * SR))); x = x.copy()
    x[:i] *= np.linspace(0, 1, i); x[-j:] *= np.linspace(1, 0, j)
    return x


def _lib(name: str, seed: int, synth: np.ndarray) -> np.ndarray:
    from . import sfx_lib
    x = sfx_lib.hit(name, seed, 0.9)
    return synth if x is None else x


def _voice(f0: np.ndarray, formants, top: int = 16, breath: float = 0.0, seed: int = 0) -> np.ndarray:
    """Garganta de dibujos: armónicos de `f0` pesados por los formantes [(Hz, ancho, volumen)], con algo de aire."""
    ph = 2 * np.pi * np.cumsum(f0) / SR; x = np.zeros(len(f0)); m = float(np.mean(f0))
    for h in range(1, top + 1):
        f = h * m
        if f > 7000:
            break
        a = sum(g * math.exp(-0.5 * ((f - c) / w) ** 2) for c, w, g in formants) + 0.02
        x += a / h ** 0.35 * np.sin(h * ph)
    if breath:
        x = _norm(x) + breath * S._band(len(f0), 700, 5200, seed)
    return x


# ------------------------------------------------------------------ golpes
def clink(seed):
    r = np.random.default_rng(seed); k = r.uniform(0.86, 1.2)
    return _ring([(2150 * k, 26, 1.0), (3480 * k, 34, 0.7), (5320 * k, 46, 0.45), (7900 * k, 60, 0.25)], 0.32, seed)


def clatter(seed):
    r = np.random.default_rng(seed); x = np.zeros(int(0.85 * SR))
    for j in range(9):
        _add(x, clink(seed + j), 0.03 + 0.085 * j * r.uniform(0.6, 1.1), 0.75 * 0.87 ** j)
        if j % 3 == 0:
            _add(x, S.knock(seed + j), 0.03 + 0.09 * j, 0.6)
    return _norm(x)


def hammer(seed):
    x = np.zeros(int(0.42 * SR)); _add(x, S.knock(seed), 0, 1.0); _add(x, _ring([(1180, 30, 0.6), (2460, 38, 0.5), (3900, 55, 0.3)], 0.3, seed), 0, 0.55)
    t = _t(0.25); _add(x, np.sin(2 * np.pi * (95 * t - 60 * t ** 2)) * np.exp(-t * 22), 0, 0.8)
    return _norm(x)


def creak(seed, dur=0.7):
    """Madera o bisagra que cruje: tirones que se aceleran en una caja que resuena."""
    r = np.random.default_rng(seed); t = _t(dur); imp = np.zeros(len(t)); a, hz = 0.01, r.uniform(13, 18)
    while a < dur - 0.03:
        imp[int(a * SR)] += r.uniform(0.5, 1.0); hz *= 1.035; a += 1 / hz * r.uniform(0.75, 1.3)
    tt = _t(0.09); body = sum(g * np.sin(2 * np.pi * f * tt) * np.exp(-tt * d) for f, d, g in ((430, 45, 1.0), (790, 60, 0.8), (1370, 80, 0.6), (2300, 110, 0.35)))
    return _edges(_norm(np.convolve(imp, body)[:len(t)]), 0.02, 0.06)


def thud(seed):
    t = _t(0.45); return _lib("punch_big", seed, _norm(np.sin(2 * np.pi * (78 * t - 38 * t ** 2)) * np.exp(-t * 11) + 0.35 * S._band(len(t), 90, 700, seed) * np.exp(-t * 26)))


def collapse(seed):
    """Se cae entero: crujido, golpe grave, tablas y escombro."""
    x = np.zeros(int(2.3 * SR)); _add(x, _norm(S.crack(seed)), 0, 0.7); _add(x, _norm(S.boom(seed)), 0.05, 0.9); _add(x, _norm(S.rubble(seed, 2.0)), 0.1, 0.8)
    r = np.random.default_rng(seed)
    for j in range(8):
        _add(x, _lib("box", seed + j, S.knock(seed + j)), 0.12 + 0.13 * j * r.uniform(0.7, 1.2), 0.55 * 0.9 ** j)
    return _norm(x)


def quake(seed):
    x = np.zeros(int(2.8 * SR)); _add(x, _norm(S.boom(seed)), 0, 1.0); _add(x, _norm(S.boom(seed + 3)), 0.16, 0.6); _add(x, _norm(S.rubble(seed, 2.4)), 0.12, 0.6)
    return _norm(x)


def glass(seed):
    from .sfx2 import glass_break
    return _lib("glass", seed, _norm(glass_break(seed)))


def crash(seed):
    """Aparato que revienta contra el suelo: plástico, cristal y un chispazo."""
    x = np.zeros(int(1.2 * SR)); _add(x, thud(seed), 0, 0.8); _add(x, _lib("box", seed, S.knock(seed)), 0.0, 0.8); _add(x, glass(seed), 0.03, 0.8); _add(x, zap(seed), 0.12, 0.35); _add(x, clatter(seed), 0.2, 0.35)
    return _norm(x)


def wood_crash(seed):
    x = np.zeros(int(1.3 * SR)); _add(x, thud(seed), 0, 1.0); _add(x, _norm(S.crack(seed)), 0.0, 0.6)
    for j in range(5):
        _add(x, _lib("box", seed + j, S.knock(seed + j)), 0.02 + 0.11 * j, 0.7 * 0.8 ** j)
    _add(x, glass(seed + 1), 0.08, 0.5)
    return _norm(x)


def car_crash(seed):
    from .sfx2 import metal_tear
    x = np.zeros(int(1.6 * SR)); _add(x, thud(seed), 0, 1.0); _add(x, _norm(metal_tear(seed, 0.8)), 0.0, 0.55); _add(x, glass(seed), 0.05, 0.6); _add(x, lid(seed), 0.45, 0.3)
    return _norm(x)


def pop(seed):
    t = _t(0.14); return _norm(np.sin(2 * np.pi * (420 * t + 2600 * t ** 2)) * np.exp(-t * 42) + 0.3 * S._band(len(t), 900, 5000, seed) * np.exp(-t * 90))


def clunk(seed):
    """Enchufe o palanca enorme."""
    x = np.zeros(int(0.6 * SR)); _add(x, thud(seed), 0, 1.0); _add(x, _ring([(310, 14, 1.0), (520, 18, 0.7), (910, 26, 0.4)], 0.5, seed), 0.0, 0.7)
    return _norm(x)


def lid(seed):
    return _ring([(520, 9, 1.0), (870, 11, 0.8), (1390, 15, 0.6), (2210, 22, 0.4), (3300, 30, 0.25)], 0.6, seed)


def clang(seed):
    """Reja de la celda."""
    x = np.zeros(int(1.4 * SR)); _add(x, _ring([(240, 3.2, 1.0), (410, 4, 0.8), (676, 5, 0.6), (1130, 7, 0.45), (1760, 10, 0.3)], 1.3, seed, 0.6), 0, 1.0); _add(x, thud(seed), 0, 0.8)
    return _norm(x)


def slam(seed):
    x = np.zeros(int(0.7 * SR)); _add(x, thud(seed), 0, 1.0); _add(x, S.knock(seed), 0, 0.8); _add(x, rattle(seed, 0.35), 0.03, 0.4)
    return _norm(x)


def strike(seed):
    """Cerilla: rasca y prende."""
    t = _t(0.62); n = len(t); a = np.clip(t / 0.11, 0, 1) ** 2 * (t < 0.13); b = np.where(t >= 0.13, np.exp(-(t - 0.13) * 8), 0)
    return _norm(a * S._band(n, 2200, 9000, seed) + b * S._band(n, 900, 7000, seed + 1))


def flame(seed):
    t = _t(0.95); n = len(t); e = np.clip(t / 0.06, 0, 1) * np.exp(-t * 4.2)
    x = e * S._band(n, 70, 900, seed) + 0.35 * e * S._band(n, 1200, 5200, seed + 1); return _norm(x)


def rip(seed, dur=0.5):
    """Papel que se rasga."""
    t = _t(dur); n = len(t); f = 65 + 95 * t / dur; saw = (np.cumsum(f) / SR) % 1.0
    return _edges(_norm(S._band(n, 1500, 8500, seed) * (0.25 + 0.75 * saw) * (0.5 + 0.5 * t / dur)), 0.01, 0.03)


def tape(seed):
    """Cinta americana: el tirón y el corte."""
    x = np.zeros(int(0.8 * SR)); t = _t(0.55); saw = (np.cumsum(38 + 40 * t / 0.55) / SR) % 1.0; _add(x, _norm(S._band(len(t), 900, 6500, seed) * (0.15 + 0.85 * saw ** 2)), 0, 0.9); _add(x, rip(seed + 1, 0.12), 0.58, 0.8)
    return _norm(x)


def crumple(seed):
    r = np.random.default_rng(seed); x = np.zeros(int(0.7 * SR))
    for j in range(24):
        m = int(r.uniform(0.008, 0.03) * SR); a = int(r.uniform(0, 0.62) * SR); x[a:a + m] += r.uniform(0.3, 1.0) * S._band(m, 1800, 9000, seed + j)[: len(x[a:a + m])] * np.hanning(m)[: len(x[a:a + m])]
    return _norm(x)


def zipper(seed):
    t = _t(0.55); saw = (np.cumsum(90 + 160 * t / 0.55) / SR) % 1.0
    return _edges(_norm(S._band(len(t), 2200, 8000, seed) * (0.2 + 0.8 * saw)), 0.02, 0.03)


def burp(seed):
    """Eructo largo de dibujos animados."""
    dur = 1.15; t = _t(dur); r = np.random.default_rng(seed); wob = np.interp(t, np.linspace(0, dur, 26), r.uniform(0.78, 1.25, 26))
    f0 = (96 - 26 * t / dur) * wob; x = _voice(f0, [(330, 130, 1.0), (640, 160, 0.8), (1150, 240, 0.35), (2300, 400, 0.15)], 26, 0.12, seed)
    flap = 0.55 + 0.45 * np.sign(np.sin(2 * np.pi * np.cumsum(24 * wob) / SR)); env = np.clip(t / 0.05, 0, 1) * (1 - 0.35 * np.exp(-((t - 0.5) / 0.09) ** 2)) * np.clip((dur - t) / 0.2, 0, 1)
    return _norm(S._lp(x * flap, 3200) * env)


def tv_on(seed):
    x = np.zeros(int(0.7 * SR)); _add(x, S.click(seed), 0, 0.8); t = _t(0.5); _add(x, S._band(len(t), 700, 9000, seed) * np.exp(-t * 7), 0.03, 0.5); _add(x, _sweep(180, 7400, 0.35) * np.exp(-_t(0.35) * 9), 0.03, 0.3)
    return _norm(x)


def tv_off(seed):
    x = np.zeros(int(0.5 * SR)); _add(x, S.click(seed), 0, 0.8); _add(x, _sweep(5200, 90, 0.3, ((1, 1.0), (2, 0.3))) * np.exp(-_t(0.3) * 6), 0.01, 0.6)
    return _norm(x)


def power_down(seed):
    """Se va la luz: todo baja de tono y se para."""
    d = 1.35; x = _sweep(230, 26, d, ((1, 1.0), (2, 0.55), (3, 0.4), (5, 0.22), (7, 0.12)), 0.8); t = _t(d); x = x * np.clip((d - t) / 0.5, 0, 1); _add(x, clunk(seed), 0, 0.7)
    return _norm(x)


def power_up(seed):
    d = 1.15; x = _sweep(42, 260, d, ((1, 1.0), (2, 0.55), (3, 0.4), (5, 0.22), (7, 0.12)), 0.7); t = _t(d); x = np.concatenate([x * np.clip(t / 0.15, 0, 1) * np.clip((d - t) / 0.12, 0, 1), np.zeros(int(0.7 * SR))]); _add(x, clunk(seed), 0, 0.6); _add(x, S.sparkle(seed), 0.95, 0.45)
    return _norm(x)


def zap(seed):
    t = _t(0.42); gate = (np.sin(2 * np.pi * 118 * t) > 0.1) * (np.sin(2 * np.pi * 13 * t + seed) > -0.5)
    return _norm(S._band(len(t), 1200, 9000, seed) * gate * np.exp(-t * 6))


def ding(seed):
    return _ring([(2093, 5.5, 1.0), (4186, 8, 0.35), (6300, 13, 0.18)], 0.9, seed, 0.1)


def shop_bell(seed):
    x = np.zeros(int(1.3 * SR)); _add(x, ding(seed), 0, 1.0); _add(x, _ring([(2637, 6, 1.0), (5274, 9, 0.35)], 0.8, seed + 1, 0.1), 0.13, 0.8); _add(x, ding(seed + 2), 0.3, 0.4)
    return _norm(x)


def beep2(seed):
    x = np.zeros(int(0.42 * SR)); t = _t(0.1); one = (np.sin(2 * np.pi * 1850 * t) + 0.25 * np.sin(2 * np.pi * 3700 * t)) * np.clip((0.1 - t) / 0.015, 0, 1)
    for j in range(2):
        _add(x, one, 0.17 * j)
    return _norm(x)


def wrong(seed):
    t = _t(0.5); x = np.sign(np.sin(2 * np.pi * 148 * t)) + 0.6 * np.sign(np.sin(2 * np.pi * 157 * t)); return _edges(_norm(S._lp(x, 1500)), 0.01, 0.05)


def cash(seed):
    """Caja registradora."""
    x = np.zeros(int(1.2 * SR)); _add(x, S.click(seed), 0, 0.7); _add(x, _lib("box", seed, S.knock(seed)), 0.05, 0.4)
    for j, f in enumerate((2637, 3322)):
        _add(x, _ring([(f, 5, 1.0), (f * 2.01, 8, 0.4)], 0.9, seed + j, 0.2), 0.14 + 0.06 * j, 0.9)
    return _norm(x)


def horn(seed):
    """Claxon: dos toques cortos."""
    x = np.zeros(int(0.75 * SR)); r = np.random.default_rng(seed); k = r.uniform(0.92, 1.1)
    for a, d in ((0.0, 0.16), (0.27, 0.34)):
        t = _t(d); s = sum(np.sin(2 * np.pi * f * k * h * t) / h for f in (392, 494) for h in (1, 2, 3, 4, 5)); _add(x, _edges(S._lp(s, 3000), 0.012, 0.04), a)
    return _norm(x)


def speaker(seed):
    """Altavoz del autoservicio que se abre."""
    from .sfx2 import radio_static
    x = np.zeros(int(0.6 * SR)); _add(x, S.click(seed), 0, 0.8); _add(x, _edges(_norm(radio_static(0.42, seed)), 0.02, 0.08), 0.04, 0.6); _add(x, ding(seed), 0.02, 0.25)
    return _norm(x)


def slide_open(seed):
    t = _t(0.38); x = np.concatenate([_edges(S._band(len(t), 350, 3200, seed) * np.sin(np.pi * t / 0.38) ** 0.6, 0.02, 0.05) * 0.7, np.zeros(int(0.2 * SR))]); _add(x, S.knock(seed), 0.36, 0.7)
    return _norm(x)


def shutter(seed):
    x = np.zeros(int(0.35 * SR)); _add(x, S.click(seed), 0, 0.9); _add(x, S.click(seed + 1), 0.055, 0.6); _add(x, _sweep(3200, 7600, 0.24) * np.linspace(0.0, 1, int(0.24 * SR)), 0.08, 0.06)
    return _norm(x)


def bells(seed):
    x = np.zeros(int(2.4 * SR))
    for j, f in enumerate((523, 659, 784, 1046)):
        _add(x, _ring([(f, 2.0, 1.0), (f * 2.0, 3, 0.5), (f * 2.76, 4.5, 0.35), (f * 5.4, 9, 0.15)], 1.5, seed + j, 0.15), 0.24 * j, 0.9 - 0.12 * j)
    return _norm(x)


def fall_whistle(seed, dur=0.9):
    t = _t(dur); f = 1750 * (380 / 1750) ** (t / dur) * (1 + 0.012 * np.sin(2 * np.pi * 7 * t)); return _edges(_norm(np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.08 * S._band(len(t), 1500, 5000, seed)), 0.03, 0.03)


def flop(seed):
    t = _t(0.16); return _norm(S._band(len(t), 250, 2600, seed) * np.exp(-t * 34) + 0.6 * np.sin(2 * np.pi * (190 * t - 300 * t ** 2)) * np.exp(-t * 30))


def salt(seed):
    t = _t(0.11); return _norm(S._band(len(t), 3800, 11000, seed) * np.exp(-((t - 0.04) / 0.026) ** 2))


def bark(seed):
    x = np.zeros(int(0.62 * SR)); r = np.random.default_rng(seed); k = r.uniform(0.9, 1.15)
    for a in (0.0, 0.3):
        t = _t(0.16); f = k * (420 + 160 * np.sin(np.pi * t / 0.16) - 900 * t); _add(x, _voice(f, [(820, 260, 1.0), (1500, 350, 0.7), (2700, 500, 0.3)], 14, 0.45, seed) * np.sin(np.pi * np.clip(t / 0.16, 0, 1)) ** 0.5, a)
    return _norm(x)


def squeak(seed):
    """Patito de goma: aprietas (sube) y sueltas (baja), con aire (30-12-2026)."""
    r = np.random.default_rng(seed); k = r.uniform(0.85, 1.25); x = np.zeros(int(0.3 * SR))
    for a, d, f0, f1, v in ((0.0, 0.1, 900, 1500, 1.0), (0.13, 0.12, 1350, 820, 0.7)):
        t = _t(d); f = k * (f0 + (f1 - f0) * t / d); ph = 2 * np.pi * np.cumsum(f) / SR; _add(x, (np.sin(ph) + 0.5 * np.sin(2 * ph) + 0.25 * np.sin(3 * ph)) * np.sin(np.pi * t / d) ** 0.6 * v, a)
    return _norm(x)


def boing(seed):
    from .sfx2 import boing as b
    return _norm(b(seed))


def jingle(seed):
    """Sintonía de informativo: cuatro notas de metal y un golpe."""
    x = np.zeros(int(1.5 * SR))
    for j, (f, a, d) in enumerate(((392, 0.0, 0.16), (392, 0.17, 0.16), (523, 0.34, 0.18), (784, 0.53, 0.8))):
        t = _t(d); v = sum(np.sin(2 * np.pi * f * h * q * t) / h ** 1.1 for h in range(1, 8) for q in (1.0, 1.004, 0.5)); _add(x, S._lp(v, 4200) * np.clip(t / 0.02, 0, 1) * np.exp(-t * (2.2 if d > 0.5 else 5)), a, 0.9)
    _add(x, thud(seed), 0.53, 3.0)
    return _norm(x)


def feedback(seed):
    """Acople del micrófono."""
    t = _t(0.95); f = 2850 * (1 + 0.006 * np.sin(2 * np.pi * 5 * t)); e = np.clip(t / 0.3, 0, 1) ** 2 * np.clip((0.95 - t) / 0.12, 0, 1)
    x = np.zeros(int(1.1 * SR)); _add(x, thump_mic(seed), 0, 0.8); _add(x, (np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.3 * np.sin(4 * np.pi * np.cumsum(f) / SR)) * e, 0.08, 0.6)
    return _norm(x)


def thump_mic(seed):
    t = _t(0.12); return _norm(np.sin(2 * np.pi * 110 * t) * np.exp(-t * 40) + 0.3 * S._band(len(t), 200, 2500, seed) * np.exp(-t * 60))


def stretch(seed):
    """Goma o tela que se estira."""
    t = _t(0.55); f = 260 + 520 * (t / 0.55) ** 1.5; am = 0.4 + 0.6 * np.clip(np.sin(2 * np.pi * np.cumsum(28 + 40 * t / 0.55) / SR), 0, 1)
    return _edges(_norm((np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.6 * S._band(len(t), 500, 3000, seed)) * am), 0.03, 0.04)


# ------------------------------------------------------------------ fondos que duran lo que el plano
def rattle(seed, dur):
    """Puerta que tiembla en el marco."""
    r = np.random.default_rng(seed); x = np.zeros(int(dur * SR)); a = 0.0
    while a < dur:
        m = min(int(0.045 * SR), len(x) - int(a * SR)); tt = np.arange(max(0, m)) / SR
        if m > 8:
            x[int(a * SR):int(a * SR) + m] += r.uniform(0.4, 1.0) * (S._band(m, 700, 4200, seed + int(a * 99)) * np.exp(-tt * 110) + 0.7 * np.sin(2 * np.pi * 205 * tt) * np.exp(-tt * 80))
        a += r.uniform(0.045, 0.085)
    return _norm(x)


def scrape(seed, dur):
    """Un edificio que se arrastra: roce grave, chinas y suelo que tiembla."""
    n = int(dur * SR); r = np.random.default_rng(seed); x = S._band(n, 60, 520, seed) * S._lfo(n, 2.7, seed, 0.6) + 0.45 * S._band(n, 1100, 4200, seed + 1) * S._lfo(n, 6.5, seed + 1, 0.9) + 0.4 * np.sin(2 * np.pi * 43 * np.arange(n) / SR) * S._lfo(n, 4, seed + 2, 0.7)
    for _ in range(int(dur * 14)):
        a = int(r.uniform(0, max(1, n - 1500))); m = min(1300, n - a); x[a:a + m] += r.uniform(0.2, 0.6) * S._band(m, 1500, 6500, int(r.integers(1e6))) * np.exp(-np.arange(m) / SR * 90)
    return _norm(x)


def diesel(seed, dur):
    n = int(dur * SR); t = np.arange(n) / SR; f = 37 * (1 + 0.04 * np.sin(2 * np.pi * 0.9 * t)); ph = np.cumsum(f) / SR; x = sum(np.sin(2 * np.pi * h * ph) / h ** 0.7 for h in range(1, 13)) * (0.7 + 0.3 * np.sin(2 * np.pi * ph / 2)) + 1.1 * S._band(n, 120, 1500, seed) * (0.5 + 0.5 * np.sin(2 * np.pi * 2 * ph))
    return _norm(S._lp(x, 2400))


def roll(seed, dur):
    """Ruedas duras sobre el suelo (26-12-2026; hay grabación, y con la cesta de alambre para el carro)."""
    n = int(dur * SR); return _norm(S._band(n, 120, 1800, seed) * S._lfo(n, 11, seed, 0.7))


def ev(seed, dur):
    """Motorcito eléctrico (carro de golf, patinete, coche de choque): zumbido con su pitido de engranajes."""
    n = int(dur * SR); t = np.arange(n) / SR; f = 118 * (1 + 0.012 * np.sin(2 * np.pi * 0.7 * t + seed)); ph = np.cumsum(f) / SR
    return _norm(sum(g * np.sin(2 * np.pi * h * ph) for h, g in ((1, 0.5), (2, 1.0), (3, 0.6), (4, 0.45), (6, 0.3), (11, 0.14))) * (0.86 + 0.14 * np.sin(2 * np.pi * 9 * t)) + 0.5 * S._band(n, 250, 2600, seed + 1))


def rotor(seed, dur):
    n = int(dur * SR); t = np.arange(n) / SR; ph = (t * 11.5) % 1.0; x = S._band(n, 60, 950, seed) * np.exp(-ph * 5.5) + 0.5 * np.sin(2 * np.pi * 46 * t) * np.exp(-ph * 4) + 0.1 * np.sin(2 * np.pi * 910 * t)
    return _norm(x)


def fire(seed, dur):
    n = int(dur * SR); return _norm(S.fire(n, seed)) if n > 2000 else np.zeros(max(1, n))


def sizzle(seed, dur):
    n = int(dur * SR); return _norm(S._band(n, 3200, 10500, seed) * S._lfo(n, 8, seed, 0.6) + 0.3 * S._band(n, 200, 900, seed + 1))


def slurp(seed, dur):
    n = int(dur * SR); t = np.arange(n) / SR; am = 0.35 + 0.65 * np.abs(np.sin(2 * np.pi * 10.5 * t + np.sin(2 * np.pi * 1.3 * t))); f = 900 + 500 * np.sin(2 * np.pi * 0.8 * t)
    return _norm((S._band(n, 350, 2300, seed) + 0.5 * np.sin(2 * np.pi * np.cumsum(f) / SR) * S._band(n, 5, 60, seed + 1)) * am)


def water(seed, dur):
    from .sfx2 import rushing_water
    return _norm(rushing_water(dur, seed))


def birds(seed, dur):
    r = np.random.default_rng(seed); x = np.zeros(int(dur * SR)); a = 0.08
    while a < dur - 0.1:
        f = r.uniform(2700, 4300)
        for j in range(int(r.integers(2, 6))):
            t = _t(r.uniform(0.045, 0.09)); d = len(t) / SR; k = r.choice([-1, 1]) * r.uniform(500, 1400); _add(x, np.sin(2 * np.pi * (f * t + k * t ** 2 / (2 * d))) * np.sin(np.pi * t / d) ** 1.2, a + j * r.uniform(0.09, 0.13), r.uniform(0.4, 1.0))
        a += r.uniform(0.45, 0.95)
    return _norm(x)


def waves(seed, dur):
    n = int(dur * SR); t = np.arange(n) / SR; return _norm(S._band(n, 150, 3800, seed, -0.5) * (0.3 + 0.7 * np.clip(np.sin(2 * np.pi * t / 3.4 + 0.6), 0, 1) ** 1.3))


def belt(seed, dur):
    n = int(dur * SR); t = np.arange(n) / SR; x = 0.6 * sum(np.sin(2 * np.pi * 96 * h * t) / h for h in (1, 2, 3, 5)) + 0.5 * S._band(n, 200, 1600, seed); 
    for j in range(int(dur * 4.5)):
        _add(x, S.knock(seed + j), j / 4.5, 0.55)
    return _norm(x)


def jet(seed, dur):
    n = int(dur * SR); t = np.arange(n) / SR; return _norm(S._band(n, 40, 700, seed, -0.4) + 0.08 * np.sin(2 * np.pi * 1240 * t) + 0.3 * np.sin(2 * np.pi * 58 * t))


def alarm(seed, dur):
    n = int(dur * SR); t = np.arange(n) / SR; on = ((t * 3.2) % 1) < 0.5; return _norm(np.sin(2 * np.pi * 1480 * t) * on + 0.2 * np.sin(2 * np.pi * 2960 * t) * on)


def static(seed, dur):
    n = int(dur * SR); return _norm(S._band(n, 900, 9500, seed) * S._lfo(n, 12, seed, 0.5))


def vacuum(seed, dur):
    from .sfx2 import leaf_blower
    return _norm(leaf_blower(dur, seed))


def purr(seed, dur):
    n = int(dur * SR); t = np.arange(n) / SR; return _norm(S._band(n, 70, 420, seed) * (0.5 + 0.5 * np.sin(2 * np.pi * 25 * t)) ** 2 * (0.6 + 0.4 * np.sin(2 * np.pi * 0.8 * t)))


def siren(seed, dur):
    from .sfx2 import siren as si
    return _norm(si(dur, seed))


def crackle_paper(seed, dur):
    x = np.zeros(int(dur * SR)); a = 0.0; j = 0
    while a < dur:
        _add(x, crumple(seed + j), a, 0.9); a += 0.42; j += 1
    return _norm(x)


def printer(seed, dur):
    """Impresora atascada: el carro va y viene y el papel no sale."""
    n = int(dur * SR); t = np.arange(n) / SR; ph = (t * 3.1) % 1.0; f = np.where(ph < 0.5, 610, 780); x = 0.5 * np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * (ph % 0.5 < 0.42) + S._band(n, 1300, 6200, seed) * (0.35 + 0.65 * (ph % 0.5 < 0.1))
    return _norm(S._lp(x, 5200))


def gulls(seed, dur):
    r = np.random.default_rng(seed); x = np.zeros(int(dur * SR)); a = 0.1
    while a < dur - 0.15:
        for j in range(int(r.integers(2, 4))):
            d = r.uniform(0.2, 0.32); t = _t(d); f = r.uniform(1500, 1900) * (1 - 0.33 * (t / d) ** 1.4); _add(x, (np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.5 * np.sin(4 * np.pi * np.cumsum(f) / SR) + 0.25 * np.sin(6 * np.pi * np.cumsum(f) / SR)) * np.sin(np.pi * t / d) ** 0.7, a + j * 0.3, 0.9 - 0.2 * j)
        a += r.uniform(1.0, 1.6)
    return _norm(x)


def club_bass(seed, dur):
    """El bar de al lado: bombo y bajo, como a través de la pared."""
    x = np.zeros(int(dur * SR)); beat = 60 / 124
    for j in range(int(dur / beat) + 1):
        t = _t(0.3); _add(x, np.sin(2 * np.pi * (58 * t + 6 * np.exp(-t * 30) / 6)) * np.exp(-t * 9), j * beat, 1.0); tt = _t(0.2); _add(x, np.sin(2 * np.pi * (55 if j % 4 < 2 else 65.4) * tt) * np.exp(-tt * 6), (j + 0.5) * beat, 0.6)
        n = int(0.05 * SR); _add(x, S._band(n, 5000, 11000, seed + j) * np.exp(-np.arange(n) / SR * 70), (j + 0.5) * beat, 0.22)
    return _norm(x)


def night(seed, dur):
    return _norm(S.crickets(max(4000, int(dur * SR)), seed))


def tick(seed, dur):
    x = np.zeros(int(dur * SR))
    for j in range(int(dur / 0.25) + 1):
        _add(x, _ring([(2300 if j % 2 else 1750, 90, 1.0), (4100, 130, 0.4)], 0.08, seed + j, 0.5), 0.02 + 0.25 * j)
    return _norm(x)


def snore(seed, dur):
    from .foley import snore as one
    x = np.zeros(int(dur * SR)); a = 0.0
    while a < dur - 0.3:
        _add(x, one(seed), a); a += 1.9
    return _norm(x)


# ------------------------------------------------------------------ la gente
VOWEL_A = [(780, 220, 1.0), (1250, 260, 0.7), (2600, 450, 0.25)]
VOWEL_O = [(470, 160, 1.0), (880, 220, 0.6), (2400, 450, 0.18)]


def _people(dur: float, seed: int, n: int, make) -> np.ndarray:
    r = np.random.default_rng(seed); x = np.zeros(int(dur * SR))
    for j in range(n):
        v, at = make(r, j)
        _add(x, _norm(v), at, r.uniform(0.35, 1.0))
    return _norm(x)


def cheer(seed, dur):
    """Gritos de ánimo: muchas voces que suben («wooo») y palmas."""
    def one(r, j):
        d = min(dur, r.uniform(0.5, 1.1)); t = _t(d); f = r.uniform(230, 520) * (1 + 0.28 * np.sin(np.pi * t / d)) * (1 + 0.015 * np.sin(2 * np.pi * 6 * t)); return _voice(f, VOWEL_O if j % 3 else VOWEL_A, 14, 0.25, seed + j) * np.sin(np.pi * t / d) ** 0.6, r.uniform(0, max(0.01, dur - d * 0.6))
    x = _people(dur, seed, int(7 + 6 * dur), one); a = S.applause(max(0.6, dur), seed); m = min(len(x), len(a)); x[:m] += 0.7 * a[:m]
    return _edges(_norm(x), 0.05, 0.15)


def crowd_laugh(seed, dur):
    def one(r, j):
        hz = r.uniform(4.4, 6.2); d = min(dur, r.uniform(0.7, 1.5)); t = _t(d); f = r.uniform(170, 390) * (1 - 0.22 * t / d); return _voice(f, VOWEL_A, 14, 0.3, seed + j) * np.clip(np.sin(2 * np.pi * hz * t), 0, 1) ** 0.7 * np.exp(-t * 0.9), r.uniform(0, max(0.01, dur - 0.5))
    return _edges(_people(dur, seed, 9, one), 0.05, 0.15)


def gasp(seed, dur=0.55):
    def one(r, j):
        t = _t(0.38); return S._band(len(t), 700, 5200, seed + j) * (t / 0.38) ** 1.6 * np.clip((0.38 - t) / 0.03, 0, 1), r.uniform(0, 0.09)
    return _people(0.55, seed, 7, one)


def screams(seed, dur):
    def one(r, j):
        d = min(dur, r.uniform(0.5, 1.2)); t = _t(d); f = r.uniform(430, 860) * (1 + 0.22 * np.sin(np.pi * t / d) + 0.03 * np.sin(2 * np.pi * 7 * t)); return _voice(f, VOWEL_A, 10, 0.3, seed + j) * np.sin(np.pi * t / d) ** 0.4, r.uniform(0, max(0.01, dur - d * 0.5))
    return _edges(_people(dur, seed, int(5 + 4 * dur), one), 0.04, 0.15)


def sobs(seed, dur):
    def one(r, j):
        d = min(dur, r.uniform(0.45, 0.8)); t = _t(d); f = r.uniform(290, 520) * (1.12 - 0.35 * t / d) * (1 + 0.03 * np.sin(2 * np.pi * 8 * t)); return _voice(f, VOWEL_O, 12, 0.35, seed + j) * np.abs(np.sin(np.pi * t / d * 3)) ** 0.7 * np.clip((d - t) / 0.1, 0, 1), r.uniform(0, max(0.01, dur - 0.4))
    return _edges(_people(dur, seed, 7, one), 0.05, 0.15)


# ------------------------------------------------------------------ grabaciones de verdad encima de la síntesis (25-12-2026)
def _loud(x: np.ndarray, ref: float = 0.24) -> np.ndarray:
    """Mismo volumen percibido para todos: los 80 ms más fuertes, a `ref` (sin pasar de 0,9 de pico). Así el volumen de cada `Cue` significa lo mismo."""
    n = int(0.08 * SR); p = float(np.max(np.abs(x))) if len(x) else 0.0
    if p < 1e-9:
        return x
    c = np.concatenate([[0.0], np.cumsum(x ** 2)]); r = math.sqrt(float(np.max(c[n:] - c[:-n])) / n) if len(x) > n else math.sqrt(float(np.mean(x ** 2)))
    y = x * min(0.9 / p, ref / max(r, 1e-9))
    if r * min(0.9 / p, ref / max(r, 1e-9)) >= 0.8 * ref:
        return y
    # lo que es todo picos (rasgar papel, monedas, teclas) no llegaba: un chasquido suelto ponía el tope y el resto se quedaba catorce decibelios por debajo (26-12-2026). Se le aplastan los picos.
    for k in (1.5, 2.2, 3.2, 4.6, 6.6, 9.5):
        y = np.tanh(k * x / p); c = np.concatenate([[0.0], np.cumsum(y ** 2)]); r = math.sqrt(float(np.max(c[n:] - c[:-n])) / n) if len(y) > n else math.sqrt(float(np.mean(y ** 2)))
        y = y * min(0.9 / float(np.max(np.abs(y))), ref / max(r, 1e-9))
        if r * min(0.9 / float(np.max(np.abs(np.tanh(k * x / p)))), ref / max(r, 1e-9)) >= 0.8 * ref:
            break
    return y


def _tape_of(names, synth, extra=()):
    """Golpe hecho con tomas grabadas [(nombre, segundo, volumen)] (Lumina SFX, `sfx_lib/NOTICE.md`) más lo que haga falta de síntesis; sin archivos o sin
    ffmpeg, la síntesis entera de siempre."""
    from . import sfx_lib

    def f(seed):
        got = [(sfx_lib.hit(n, seed + k, 0.9), t, g) for k, (n, t, g) in enumerate(names)]
        if any(x is None for x, _, _ in got):
            return synth(seed)
        got += [(e(seed), t, g) for e, t, g in extra]; x = np.zeros(max(int(t * SR) + len(y) for y, t, _ in got))
        for y, t, g in got:
            _add(x, y, t, g)
        return _norm(x)
    f.synth = synth
    return f


def _bed_of(name, synth, mix: float = 0.0):
    """Ambiente grabado en bucle, con la síntesis mezclada por debajo (`mix`)."""
    from . import sfx_lib

    def f(seed, dur):
        like = synth(seed, dur); x = sfx_lib.bed(name, len(like), seed, like)
        return like if x is like else _norm(x + mix * like)
    f.synth = synth
    return f


def _foley(name: str, seed: int) -> np.ndarray:
    from . import foley   # aquí dentro: foley.py también mira este módulo
    return foley.MAKE[name](seed)


def scratch(seed: int) -> np.ndarray:
    """Una mano para el disco (26-12-2026, «the music stops»): zas hacia atrás, zas hacia delante y un último roce; el surco suena a banda estrecha que sube y baja de tono."""
    dur = 0.62; t = _t(dur); r = np.random.default_rng(seed); v = np.zeros(len(t))
    for t0, d, g in ((0.0, 0.17, 1.0), (0.18, 0.13, -0.85), (0.33, 0.24, 0.45)):   # velocidad del disco bajo la aguja en cada tirón
        u = np.clip((t - t0) / d, 0, 1); v += g * np.sin(np.pi * u) ** 0.8 * ((u > 0) & (u < 1))
    s = np.abs(v); ph = 2 * np.pi * np.cumsum(140 + 1500 * s) / SR; x = 0.55 * np.sign(np.sin(ph)) * np.abs(np.sin(ph)) ** 0.6 + 0.35 * np.sin(2.02 * ph) + 0.2 * np.sin(3.1 * ph + 1)
    n = S._band(len(t), 900, 6500, seed + 2); x = (x * (0.75 + 0.25 * r.standard_normal(len(t))) + 0.75 * n) * np.clip(s, 0, 1) ** 0.7
    k = int(0.004 * SR); x = np.convolve(x, np.hanning(max(3, k // 12)) / np.hanning(max(3, k // 12)).sum(), "same"); return _norm(np.tanh(1.6 * x))


def _step(name: str):
    def f(seed: int) -> np.ndarray:
        from . import sfx_lib
        x = sfx_lib.hit(name, seed, 0.9)
        return x if x is not None else np.zeros(1)
    return f


STEPS = {True: ("step_wood", "step_tile"), False: ("step_gravel", "step_grass")}   # dentro y fuera (= sfx.py, los del protagonista)
HIT_SYNTH = {"clink": clink, "clatter": clatter, "hammer": hammer, "creak": creak, "thud": thud, "collapse": collapse, "quake": quake, "glass": glass, "crash": crash, "wood_crash": wood_crash,
       "car_crash": car_crash, "pop": pop, "clunk": clunk, "lid": lid, "clang": clang, "slam": slam, "strike": strike, "flame": flame, "rip": rip, "tape": tape, "crumple": crumple,
       "zipper": zipper, "burp": burp, "tv_on": tv_on, "tv_off": tv_off, "power_down": power_down, "power_up": power_up, "zap": zap, "ding": ding, "shop_bell": shop_bell, "beep2": beep2,
       "wrong": wrong, "cash": cash, "horn": horn, "speaker": speaker, "slide_open": slide_open, "shutter": shutter, "bells": bells, "fall_whistle": fall_whistle, "flop": flop,
       "salt": salt, "bark": bark, "boing": boing, "gasp": gasp, "sparkle": S.sparkle, "splash": lambda s: _norm(S.splash(s)), "whoosh": lambda s: _norm(S.whoosh(s, 0.45)), "gavel": lambda s: _norm(S.knock(s)), "jingle": jingle, "feedback": feedback, "stretch": stretch,
       "crunch": lambda seed: _foley("crunch", seed), "scribble": lambda seed: _foley("scribble", seed), "scratch": lambda seed: scratch(seed), **{n: _step(n) for q in STEPS.values() for n in q}}
LOOP_SYNTH = {"rattle": rattle, "scrape": scrape, "diesel": diesel, "rotor": rotor, "fire": fire, "sizzle": sizzle, "slurp": slurp, "water": water, "birds": birds, "waves": waves, "belt": belt,
        "jet": jet, "alarm": alarm, "static": static, "vacuum": vacuum, "purr": purr, "siren": siren, "paper": crackle_paper, "printer": printer, "gulls": gulls, "club_bass": club_bass, "crickets": night, "tick": tick, "snore": snore, "cheer": cheer, "crowd_laugh": crowd_laugh, "screams": screams, "sobs": sobs,
        "roll_cart": roll, "roll_hard": roll, "mower": diesel, "engine_car": diesel, "engine_boat": diesel, "ev": ev}   # ruedas y motores (foley.WHEELS)
TAKES = {   # nombre: tomas grabadas [(toma, segundo, volumen)] y síntesis que se le suma
    "slam": ([("door_big", 0, 1.0), ("door_slam", 0.0, 0.5)], [(thud, 0, 0.35)]), "clang": ([("cell_slam", 0, 1.0)], [(lambda s: _ring([(240, 3.2, 1.0), (410, 4, 0.8), (676, 5, 0.6), (1130, 7, 0.45)], 1.1, s, 0.0), 0.02, 0.3)]),
    "creak": ([("creak", 0, 1.0)], []), "horn": ([("horn", 0, 1.0)], []), "zipper": ([("zipper", 0, 1.0)], []), "rip": ([("rip", 0, 1.0)], []), "crumple": ([("paper_ball", 0, 1.0)], []), "tape": ([("tape_pull", 0, 1.0)], []), "burp": ([("burp", 0, 1.0)], []), "boing": ([("boing", 0, 1.0)], []), "fall_whistle": ([("whistle_down", 0, 1.0)], []),
    "knock": ([("door_knock", 0, 1.0), ("door_knock", 0.21, 0.85), ("door_knock", 0.42, 1.0)], []),
    "bark": ([("bark", 0, 1.0)], []), "shutter": ([("shutter", 0, 1.0)], []), "flop": ([("flop", 0, 1.0)], []), "lid": ([("lid", 0, 1.0)], []), "clunk": ([("clunk", 0, 1.0)], [(thud, 0.0, 0.7)]),
    "hammer": ([("nail", 0, 1.0), ("hammer", 0, 0.4)], []), "collapse": ([("collapse", 0, 1.0), ("rubble", 0.35, 0.7)], [(thud, 0.05, 0.6)]),
    "car_crash": ([("car_crash", 0, 1.0)], []), "wood_crash": ([("planks", 0, 1.0), ("collapse", 0.05, 0.5)], [(thud, 0.0, 0.6)]), "quake": ([("quake", 0, 1.0)], [(lambda s: _norm(S.boom(s)), 0.0, 0.8)]),
    "splash": ([("splash", 0, 1.0)], []), "cash": ([("till", 0, 0.8), ("coins", 0.1, 0.8)], [(ding, 0.0, 0.7)]), "zap": ([("arc", 0, 1.0)], []), "slide_open": ([("slide_door", 0, 1.0)], []),
    "crash": ([("smash", 0, 1.0), ("shards", 0.03, 0.8), ("arc", 0.16, 0.3)], [(thud, 0, 0.6)]), "clink": ([("ting", 0, 1.0)], []), "clatter": ([("tins", 0, 1.0), ("ting", 0.09, 0.45), ("tins", 0.3, 0.55), ("ting", 0.44, 0.3)], []), "glass": ([("shards", 0, 1.0)], []),
    "bells": ([("bells", 0, 1.0)], []), "gasp": ([("gasp", 0, 1.0), ("gasp", 0.05, 0.45)], []), "flame": ([("flare", 0, 1.0)], []), "salt": ([("shaker", 0, 1.0)], []), "speaker": ([("intercom", 0, 1.0)], []),
    "feedback": ([("feedback", 0, 1.0)], []), "stretch": ([("rubber", 0, 1.0)], [(stretch, 0.0, 0.3)]),
}
BEDS = {"diesel": ("earthmover", 0.0), "rotor": ("rotor", 0.0), "fire": ("blaze", 0.0), "siren": ("siren", 0.0), "waves": ("shore", 0.0), "water": ("hose", 0.0), "jet": ("jet", 0.0), "purr": ("purr", 0.0), "scrape": ("drag", 0.0),
        "cheer": ("cheer", 0.0), "crowd_laugh": ("laughs", 0.0), "sobs": ("sobs", 0.0), "screams": ("screams", 0.0), "snore": ("snore", 0.0), "slurp": ("bubbles", 0.0), "paper": ("paper_loop", 0.0), "vacuum": ("vacuum", 0.0), "tick": ("tick", 0.0),
        "birds": ("birds", 0.0), "gulls": ("gulls", 0.0), "belt": ("belt", 0.0), "rattle": ("rattle", 0.0), "printer": ("printer", 0.0), "crickets": ("crickets", 0.0), "alarm": ("buzzer", 0.0), "sizzle": ("sizzle", 0.0),
        **{n: (n, 0.0) for n in ("roll_cart", "roll_hard", "mower", "engine_car", "engine_boat")}}


def meow(seed):
    """Gata: «miau» que sube y cae (hay toma grabada)."""
    t = _t(0.75); u = t / 0.75; f = 520 + 420 * np.sin(np.pi * np.clip(u * 1.15, 0, 1)) ** 0.8 - 160 * u
    return _norm(_voice(f, [(900 + 500, 400, 1.0), (2600, 600, 0.5)], 12, 0.1, seed) * np.sin(np.pi * u) ** 0.6)


HIT_SYNTH["squeak"] = squeak; HIT_SYNTH["meow"] = meow; TAKES["meow"] = ([("meow", 0, 1.0)], [])
HIT_SYNTH["knock"] = lambda s: _norm(np.concatenate([S.knock(s), np.zeros(int(0.05 * SR)), S.knock(s + 1)]))
def _short(x: np.ndarray, dur: float, out: float = 0.6) -> np.ndarray:
    n = int(dur * SR); m = int(out * SR); y = x[:n].copy(); y[-m:] *= np.linspace(1, 0, min(m, len(y))) if len(x) > n else 1.0; return y


# lo que nombra la frase (heard.py): solo grabado; sin archivos, silencio
NAMED = ("cow", "pig", "sheep", "rooster", "hen", "crow", "frog", "fly", "baby", "sneeze", "cough", "hic", "flush", "typing", "train", "chainsaw", "saw", "fireworks", "toothbrush", "church_bell", "ring_clock", "applause", "coins", "clink_cup", "heart", "whistle_up", "snort", "pen", "door_big", "pills")
for _n in NAMED:
    HIT_SYNTH[_n] = lambda s: np.zeros(int(0.1 * SR)); TAKES[_n] = ([(_n, 0, 1.0)], [])
HIT = {n: (lambda f: lambda seed: _loud(f(seed)))(_tape_of(*[TAKES[n][0], fn, TAKES[n][1]]) if n in TAKES else fn) for n, fn in HIT_SYNTH.items()}
HIT["applause"] = (lambda f: lambda seed: _short(f(seed), 3.0))(HIT["applause"])   # suelto, un aplauso corto; el largo es el del público (`sfx.applause`)
LOOP = {n: _bed_of(BEDS[n][0], fn, BEDS[n][1]) if n in BEDS else fn for n, fn in LOOP_SYNTH.items()}
# Lo que suena seguido bajo la voz tiene un techo de volumen MEDIO (25-12-2026): normalizar por el pico dejaba el arrastre de la cafetería, el
# motor del camión o la cinta de maletas 8 dB por encima de los ambientes de siempre y se comían la narración.
BED = {"water", "waves", "gulls", "birds", "crickets", "belt", "jet", "rotor", "printer", "fire", "purr", "snore", "rattle", "tick", "paper", "static"}
BED_DB, LOUD_DB = -29.0, -26.0


def bed_gain(name: str, x: np.ndarray, gain: float, together: int = 1) -> float:
    """`together` = cuántos suenan a la vez en el plano: entre todos no pasan del techo."""
    rms = float(np.sqrt(np.mean(x ** 2))) * gain if len(x) else 0.0; top = 10 ** ((BED_DB if name in BED else LOUD_DB) / 20) / max(1, together) ** 0.5
    return gain * min(1.0, top / rms) if rms > 0 else gain


Cue = tuple   # (nombre, segundo desde que entra el plano, volumen[, hasta]) — con LOOP, «hasta» = None dura lo que el plano


# ------------------------------------------------------------------ qué suena en cada pieza (tiempos = los del render)
def _cat(o: dict) -> list[Cue]:
    of, t0 = o.get("of", "glass"), float(o.get("t0", 0.5))
    if o.get("tip"):
        return [("creak", t0, 0.3), ("wood_crash", t0 + 0.5, 0.6)]
    if o.get("tape") and o.get("hold"):
        return [("tape", 0.05, 0.34)]
    if o.get("hold"):
        return []
    if o.get("topple"):
        return [("creak", t0, 0.45), ("creak", t0 + 0.45, 0.45), ("quake", t0 + 1.2, 0.75), ("glass", t0 + 1.25, 0.3)]
    if o.get("roll"):
        return [("creak", t0, 0.25), ("whoosh", t0 + 0.35, 0.3), ("car_crash", t0 + 1.15, 0.5)]
    if of == "moon":
        return [("scrape", t0, 0.25, t0 + 0.4), ("fall_whistle", t0 + 0.35, 0.3), ("quake", t0 + 1.2, 0.75)]
    top = 0.0 if o.get("table") is False else 0.82
    tf = t0 + 0.3 + math.sqrt(2 * float(o.get("drop", top)) / 9.8) * float(o.get("slow", 1))   # = catPush: empuja 0,3 s y cae
    return [("scrape", t0, 0.16, t0 + 0.32), ({"tv": "crash", "vase": "glass", "glass": "glass"}.get(of, "wood_crash"), tf, 0.6)]


def _keyed(v, lo: float = 0.5) -> float | None:
    """Segundo en que una opción por tramos (`[[t, v], …]` = Pieces24.key) pasa de `lo` hacia arriba; None si no cambia en el plano."""
    if not isinstance(v, list) or not v or not isinstance(v[0], list):
        return None
    for (t0, a), (t1, b) in zip(v, v[1:]):
        if float(a) < lo <= float(b):
            return max(0.0, float(t1))
    return None


def _times(v) -> list[float]:
    return [float(x) for x in (v if isinstance(v, list) else [v]) if isinstance(x, (int, float)) and not isinstance(x, bool)]


def replicas_1ene(kind: str, o: dict, dur: float) -> list[Cue] | None:
    """Piezas de Pieces38.ts (réplicas de virales, 1-1-2027): la manta, el bolso, el 911 y el cubo que acaba en tanque."""
    g = o.get
    if kind == "trash_tank":
        out: list[Cue] = [("clang", t, 0.5) for t in _times(g("dent") or [])]
        for name, snd, v in (("wheels", "pop", 0.34), ("tracks", "clatter", 0.42), ("tilt", "creak", 0.36), ("scope", "whistle_up", 0.3), ("paint", "splash", 0.34), ("gun", "clunk", 0.45)):
            t = _keyed(g(name))
            if t is not None:
                out.append((snd, t, v))
        if g("fire") is not None:
            out += [("crash", float(g("fire")), 0.62), ("quake", float(g("fire")) + 0.02, 0.5)]
        if isinstance(g("spin"), list):
            out.append(("creak", max(0.0, float(g("spin")[0][0])), 0.34))
        if g("drive") and not out:
            out.append(("diesel", 0.0, 0.3, None))
        elif g("drive"):
            out.append(("diesel", 0.0, 0.18, None))
        return out
    if kind == "hill_road":
        r = g("roll") or [0, 2.4]; a = max(0.0, float(r[0])); return [("roll_hard", a, 0.36, min(dur, a + float(r[1])))] + [("clang", a + 0.35 * i, 0.16) for i in range(1, 5) if a + 0.35 * i < min(dur, a + float(r[1])) - 0.1]
    if kind == "can_bottom":
        c = g("cut") or [0, 1.2]; a = max(0.0, float(c[0])); return [("saw", a, 0.42), ("saw", a + float(c[1]) / 2, 0.42)] + ([("pop", float(g("legs")), 0.4)] if g("legs") is not None else [])
    if kind == "pedal_cut":
        return [("rattle", 0.0, 0.34, None)]
    if kind == "bowling_rain":
        T = float(g("T", 0.42)); return [c for i, t in enumerate(_times(g("at") or [0])) for c in ((("clang", t + T, 0.46), ("whoosh", t + T + 0.05, 0.24)) if g("bounce") else (("clunk", t + T, 0.5),))]
    if kind == "paint_dump":
        t = float(g("at", 0)); return [("creak", max(0.0, t - 0.1), 0.24), ("splash", t + 0.22, 0.5)]
    if kind == "pillow_fort":
        return [("crash", max(0.0, float(g("boom"))), 0.4), ("flop", max(0.0, float(g("boom"))) + 0.18, 0.4)] if g("boom") is not None and float(g("boom")) >= 0 else []
    if kind == "share_blanket":
        return [("fly", float(t), 0.24) for t in [_keyed(g("x0")), _keyed(g("x1"))] if t is not None] + [("fly", t, 0.3) for t in _times(g("pull") or [])]
    if kind == "burrito_wrap":
        return [("crumple", 0.05, 0.3)]
    if kind == "blanket_cape":
        return [("whoosh", 0.02, 0.24)]
    if kind == "blanket_pie":
        return [("rip", float(g("cut")) if isinstance(g("cut"), (int, float)) else 0.1, 0.24)]
    if kind == "white_flag":
        return [("pop", max(0.0, float(g("at", 0))), 0.3)]
    if kind == "season_sign":
        return [("clunk", max(0.0, float(g("at", 0))), 0.3)]
    if kind == "frost_bit":
        return [("sparkle", 0.05, 0.16)]
    if kind == "pop_out":
        return [("pop", t, 0.42) for t in _times(g("at", 0))]
    if kind == "purse_inside":
        return [("sparkle", 0.05, 0.2), ("belt", 0.0, 0.2, None)]
    if kind == "mega_umbrella":
        t = _keyed(g("open")); return [("whoosh", t, 0.4), ("flop", t + 0.1, 0.34)] if t is not None else []
    if kind == "loose_plug":
        return [("zap", 0.06, 0.2)]
    if kind == "cab_meter":
        return [("beep2", round(0.12 + 0.26 * i, 2), 0.16) for i in range(int(max(0.0, dur - 0.1) / 0.26))]
    if kind == "chip_floor":
        return [("crunch", 0.04, 0.34)] if int(g("n", 9)) > 3 else []
    if kind == "chip_kevin":
        return [("crunch", float(g("bite")), 0.5)] if isinstance(g("bite"), (int, float)) and not isinstance(g("bite"), bool) and float(g("bite")) > 0 else []
    if kind == "dispatch_desk":
        return [("typing", 0.1, 0.24)] + [("beep2", t, 0.3) for t in _times(g("press") or [])]
    return None


def _ups(v, lo: float = 0.02) -> list[tuple[float, float]]:
    """Tramos en los que una clave SUBE: [(empieza, acaba)] en segundos desde el plano."""
    if not isinstance(v, list) or not v or not isinstance(v[0], list):
        return []
    return [(max(0.0, float(t0)), max(0.0, float(t1))) for (t0, a), (t1, b) in zip(v, v[1:]) if float(b) - float(a) > lo]


IRON_PARTS = {"wheels": ("clunk", 0.5), "basket": ("pop", 0.34), "mower": ("clang", 0.46), "steer": ("clunk", 0.44), "engine": ("crash", 0.5), "frame": ("clang", 0.5), "springs": ("boing", 0.5), "brakes": ("clink", 0.4), "body": ("clang", 0.52), "roof": ("slam", 0.5), "turbo": ("power_up", 0.42)}


def replicas_3ene(kind: str, o: dict, dur: float) -> list[Cue] | None:
    """Piezas de Pieces39.ts, Pieces40.ts y Pieces41.ts (réplicas del 3-1-2027): la casa que sube, el túnel, el grito, las torres, el funeral, el padre, la fiesta, el autobús y el coche de la tabla de planchar."""
    g = o.get; at = max(0.0, float(g("at"))) if isinstance(g("at"), (int, float)) and not isinstance(g("at"), bool) else None; on = isinstance(g("at"), (int, float)) and not isinstance(g("at"), bool) and float(g("at")) >= -0.2
    if kind == "iron_stand":   # la plancha echando vapor
        return [("sizzle", 0.0, 0.13, None)]
    if kind == "iron_car":
        out: list[Cue] = [(snd, t, v) for k, (snd, v) in IRON_PARTS.items() for t in [_keyed(g(k))] if t is not None]
        if _keyed(g("engine")) is not None:
            out.append(("quake", _keyed(g("engine")) + 0.02, 0.34))
        if _keyed(g("bend")) is not None:
            out += [("creak", max(0.0, _keyed(g("bend")) - 0.3), 0.5)]
        rises = _ups(g("up"), 0.3); out += [("whoosh", a, 0.42) for a, _ in rises]
        if g("stop") is not None:
            t = max(0.0, float(g("stop"))); out += [("squeak", t, 0.46), ("scrape", t, 0.34, min(dur, t + 0.45))]
        if g("spark") is not None:
            out.append(("sizzle", max(0.0, float(g("spark"))), 0.42, None))
        if g("turbo") and g("stop") is None:
            t = _keyed(g("turbo")); out.append(("jet", t or 0.0, 0.3, None))
        elif g("engine") and g("stop") is None:
            t = _keyed(g("engine")); out.append(("engine_car", t or 0.0, 0.26, None))
        elif g("mower"):
            t = _keyed(g("mower")); out.append(("mower", t or 0.0, 0.22, None))
        elif g("wheels") and not out:
            out.append(("roll_hard", 0.0, 0.2, None))
        return out
    if kind == "mom_van":
        x = g("x"); return [("engine_car", 0.0, 0.16, None)] + ([("horn", max(0.0, float(x[1][0]) - 0.2), 0.3)] if isinstance(x, list) and x and isinstance(x[0], list) and float(x[0][1]) < -2 else [])
    if kind == "roll_by":
        return {"bump": [("thud", at or 0.0, 0.5), ("clunk", (at or 0.0) + 0.14, 0.44)], "cans": [("clang", at or 0.0, 0.55), ("crash", (at or 0.0) + 0.06, 0.5), ("clatter", (at or 0.0) + 0.3, 0.45)]}.get(str(g("kind", "bump")), [("whoosh", at or 0.0, 0.24)])
    if kind == "stop_light":
        return [("ding", max(0.0, float(g("red"))), 0.3)] if isinstance(g("red"), (int, float)) and float(g("red")) > -1 else []
    if kind == "fly_slipper":
        t, T = at or 0.0, float(g("T", 0.5)); return [("whoosh", t, 0.42), ("boing" if g("then") else "flop", t + T, 0.5)] + ([("clang", t + T, 0.3)] if g("then") else [])
    if kind == "brake_close":
        return [("roll_hard", 0.0, 0.26, at or 0.1), ("clunk", at or 0.0, 0.5), ("squeak", (at or 0.0) + 0.03, 0.5), ("sizzle", at or 0.0, 0.3, min(dur, (at or 0.0) + 0.5))]
    if kind == "bath_door":
        return [("tick", 0.0, 0.3, None)]
    if kind == "feet_meter":
        return [("beep2", t, 0.16) for _, t in [(a, b) for a, b in [(0.0, 0.05)]]]
    if kind == "passport_page":
        return [("flop", 0.04, 0.3)]
    if kind == "dryer_pal":
        return [("rattle", 0.0, 0.16, None)] + [("squeak", t, 0.3) for t in _times(g("nod") or []) if t >= 0]
    if kind == "bus_door":
        return [("diesel", 0.0, 0.16, None)] + ([("slide_open", max(0.0, float(g("shut"))), 0.44)] if g("shut") is not None else [])
    if kind == "rear_window":
        return [("diesel", 0.0, 0.16, None)]
    if kind == "bus_tail":
        return [("diesel", 0.0, 0.2, None)] if float(g("v", 1) or 0) > 0 else []
    if kind == "slope_run":
        return [("rattle" if g("kind") == "dirt" else "roll_hard", 0.0, 0.13, None)] if float(g("v", 5) or 0) != 0 else []
    if kind == "foot_gear":
        of = str(g("of", "wheels"))
        if of == "rocket":
            f = g("fire"); return [] if f is None else [("flame", max(0.0, float(f)), 0.45), ("jet", max(0.0, float(f)), 0.3, None)]
        return [("roll_hard", 0.0, 0.2, None)] if of == "wheels" else [("mower", 0.0, 0.2, None)] if of == "motor" else [("boing", a, 0.46) for a, _ in _ups(g("len"), 0.3)] or [("boing", 0.05, 0.36)]
    if kind == "fly_cap":
        return [("whoosh", at or 0.0, 0.36)] if on else []
    if kind == "jack_house":
        return [c for a, b in _ups(g("up"), 0.2) for c in (("creak", a, 0.42), ("clunk", b, 0.34))] + ([("rattle", 0.0, 0.2, None)] if g("shake") else [])
    if kind == "rope_bucket":
        return [("creak", 0.1, 0.22)]
    if kind == "cash_bucket":
        return [("cash", 0.1, 0.34)]
    if kind == "earth_cut":
        return ([("crunch", at, 0.5), ("quake", at, 0.34)] if on else []) + ([("scrape", 0.0, 0.2, None)] if isinstance(g("dig"), list) else [])
    if kind == "big_auger":
        return [("diesel", 0.0, 0.24, None), ("scrape", 0.0, 0.28, None), ("quake", 0.05, 0.3)]
    if kind == "tunnel_fall":
        return [("fall_whistle", 0.05, 0.3), ("jet", 0.0, 0.13, None)]
    if kind == "pocket_burrito":
        return [("sizzle", 0.0, 0.34, None)] if g("cook") else []
    if kind == "rope_toss":
        return [("whoosh", at or 0.05, 0.36)]
    if kind == "ear_pull":
        return [("stretch", 0.05, 0.36)]
    if kind == "slip_paws":
        return [("squeak", 0.1, 0.4)]
    if kind == "earring_palm":
        return [("clink", at or 0.05, 0.42)]
    if kind == "bus_cord":
        return [("ding", at or 0.1, 0.44)]
    if kind == "slap_slipper":
        return [("whoosh", max(0.0, (at or 0.0) - 0.16), 0.34), ("slam", at or 0.0, 0.5)]
    if kind == "paw_watch":
        return [("tick", 0.0, 0.3, None)]
    if kind == "db_meter":
        return [("beep2", b, 0.24) for _, b in _ups(g("v"), 5)]
    if kind == "glass_blast":
        return [("glass", at, 0.62), ("crash", at + 0.02, 0.3)] if on else []
    if kind == "hush_cannon":
        return [("power_up", 0.05, 0.3)] if g("fire") is None else [("zap", max(0.0, float(g("fire"))), 0.5), ("quake", max(0.0, float(g("fire"))) + 0.03, 0.5)]
    if kind == "ear_bud":
        return ([("club_bass", 0.0, 0.2, None)] if g("notes") else []) + ([("pop", max(0.0, float(g("out"))), 0.46)] if isinstance(g("out"), (int, float)) and not isinstance(g("out"), bool) else [])
    if kind == "house_boom":
        return [("crash", at or 0.0, 0.66), ("quake", (at or 0.0) + 0.02, 0.6), ("collapse", (at or 0.0) + 0.25, 0.4)]
    if kind == "sink_block":
        return [("water", 0.0, 0.2, None)]
    if kind == "ruin_yard":
        return [("fire", 0.0, 0.08, None)]
    if kind == "roof_tower":
        return [c for a, b in _ups(g("h"), 0.3) for c in (("scrape", a, 0.24, b), ("thud", b, 0.4))] + ([("rattle", 0.0, 0.2, None)] if g("shake") else [])
    if kind == "coin_toss":
        return [("ding", at or 0.0, 0.3)] + ([] if g("slow") else [("coins", (at or 0.0) + float(g("T", 0.8)), 0.3)])
    if kind == "coin_leg":
        return [("coins", 0.08, 0.3)]
    if kind == "breakfast":
        return [("clink_cup", 0.1, 0.24)]
    if kind == "dig_claw":
        return [("crash", at or 0.0, 0.5), ("quake", at or 0.0, 0.5)]
    if kind == "dig_rig":
        return [("diesel", 0.0, 0.3, None)]
    if kind == "lock_hatch":
        return [("knock", t, 0.5) for t in _times(g("knock") or []) if t >= 0]
    if kind == "dad_steps":
        return [c for t in _times(g("at") or []) if t >= 0 for c in (("step_wood", t, 0.6), ("quake", t, 0.24))]
    if kind == "tv_off":
        return [("tv_off", at or 0.0, 0.46)]
    if kind == "ring_bell":
        return [("ding", t, 0.5) for t in _times(g("at") or [0]) if t >= 0]
    return None


def _downs(v, lo: float = 0.02) -> list[tuple[float, float]]:
    """Tramos en los que una clave BAJA: [(empieza, acaba)] en segundos desde el plano."""
    if not isinstance(v, list) or not v or not isinstance(v[0], list):
        return []
    return [(max(0.0, float(t0)), float(t1)) for (t0, a), (t1, b) in zip(v, v[1:]) if float(a) - float(b) > lo and float(t1) > 0.05]


def replicas_4ene(kind: str, o: dict, dur: float) -> list[Cue] | None:
    """Piezas de Pieces42.ts, Pieces43.ts y Pieces44.ts (réplicas del 4-1-2027): el coche escondido, las dos casas, la casa que se muda, la guerra del techo, la leche,
    los ciclistas, la valla que camina, la tarta en la cara y la ex del porche."""
    g = o.get; num = lambda v: isinstance(v, (int, float)) and not isinstance(v, bool); ok = lambda v: num(v) and float(v) >= -0.2; S0 = lambda v: max(0.0, float(v)); ups = lambda v, lo=0.02: [(a, b) for a, b in _ups(v, lo) if b > 0.05]
    at = S0(g("at")) if ok(g("at")) else None
    if kind == "gnome":
        k = g("kick"); return ([("creak", S0(k), 0.34), ("clunk", S0(k) + 0.14, 0.5)] if ok(k) else []) + [("clink", t, 0.42) for t in _times(g("wink") or []) if t >= 0] + [c for a, b in ups(g("jet"), 0.2) for c in (("splash", a, 0.42), ("water", a, 0.3, b))]
    if kind == "dream_car":
        return [c for a, b in _downs(g("y2")) for c in (("creak", a + 0.05, 0.34), ("thud", b, 0.5))] + ([("splash", 0.1, 0.24)] if g("float") else [])
    if kind == "car_den":
        out: list[Cue] = [("scrape", 0.0, 0.26, None), ("crunch", 0.1, 0.34)] if isinstance(g("dig"), list) else []
        out += [c for a, b in ups(g("roof"), 0.3) for c in (("scrape", a, 0.34, b), ("thud", b, 0.46))] + [("flop", b, 0.44) for _, b in ups(g("grass"), 0.3)]
        if g("water"):
            out.append(("water", 0.0, 0.32 if isinstance(g("water"), list) else 0.15, None))
        return out + ([("creak", S0(g("trap")), 0.42), ("slam", S0(g("trap")) + 0.24, 0.54)] if ok(g("trap")) else [])
    if kind == "neon_track":
        return ([("jet", 0.0, 0.13, None)] if float(g("v", 0) or 0) > 1 else []) + [("whoosh", a + 0.06, 0.42) for a, _ in ups(g("roll"), 0.3)]
    if kind == "dream_front":
        return [("engine_car", 0.0, 0.2 if float(g("v", 0) or 0) > 1 else 0.13, None)]
    if kind == "loop_cut":
        return [("engine_car", 0.0, 0.18, None), ("whoosh", 0.3, 0.34)]
    if kind == "lux_garage":
        return [c for a, b in ups(g("in"), 0.3) for c in (("power_up", a, 0.28), ("sparkle", b, 0.32))]
    if kind == "plot_cut":
        out = [("scrape", 0.0, 0.2, None), ("crunch", 0.12, 0.28)] if g("dig") is True and isinstance(g("dep"), list) else []
        out += [("clunk", a + (b - a) * u, 0.32) for a, b in ups(g("walls"), 0.3) for u in (0.15, 0.45, 0.72, 0.96)] + [("thud", b, 0.5) for _, b in ups(g("roof"), 0.3)]
        out += [c for a, b in ups(g("steel"), 0.3) for c in (("clang", a + 0.12, 0.42), ("clang", b, 0.36))] + [("slurp", a, 0.28, b) for a, b in ups(g("pour"), 0.3)] + [("slurp", a, 0.3, b) for a, b in ups(g("mud"), 0.3)]
        out += [("creak", a, 0.46) for a, _ in _downs(g("step"))] + [c for a, b in ups(g("sit"), 0.3) for c in (("creak", a, 0.44), ("collapse", max(a, b - 0.16), 0.6), ("splash", b, 0.4))]
        return out + ([("rattle", 0.0, 0.18, None)] if g("shiver") else [])
    if kind == "shovel_rock":
        return [("clang", at, 0.62), ("strike", at + 0.02, 0.32)] if at is not None else []
    if kind == "roll_house":
        out = [c for a, b in ups(g("beams"), 0.3) for c in (("scrape", a, 0.34, b), ("clang", b, 0.42))] + [c for a, b in ups(g("wheels"), 0.3) for c in (("clunk", a + 0.1, 0.4), ("clunk", b, 0.46))] + [c for a, b in ups(g("barrels"), 0.3) for c in (("clang", a + 0.1, 0.4), ("clang", b, 0.46))] + [("clang", b, 0.46) for _, b in ups(g("rockets"), 0.3)]
        fire = [S0(t) for t in (g("fire") or []) if num(t)] if isinstance(g("fire"), list) else []; burning = isinstance(g("fire"), list) and any(num(t) and float(t) < -1 for t in g("fire"))
        if fire and not burning:
            out += [("flame", min(fire), 0.5), ("jet", min(fire), 0.42, None)]
        elif burning:
            land = _downs(g("h")); out += [("jet", 0.0, 0.34, land[0][1] if land else None)]
        if g("mower") == 1:
            out.append(("mower", 0.0, 0.28, None))
        elif g("mower") == "dead":
            out += [("power_down", 0.05, 0.42), ("clunk", 0.4, 0.36)]
        out += [("train", b, 0.5) for _, b in ups(g("train"), 0.3)]
        if g("train") == 1:
            out += [("train", 0.05, 0.44), ("rattle", 0.0, 0.2, None)]
        out += [c for a, b in ups(g("h"), 0.15) for c in (("creak", a, 0.44), ("clunk", b, 0.3))] + [("splash" if g("train") else "thud", b, 0.64) for _, b in _downs(g("h"), 0.3)]
        x = g("x"); return out + ([("roll_hard", S0(x[0][0]), 0.28, max(0.1, float(x[-1][0])))] if isinstance(x, list) and x and isinstance(x[0], list) and float(x[-1][0]) > 0.1 else [])
    if kind == "big_lake":
        return [("waves", 0.0, 0.16, None)]
    if kind == "mega_flamingo":
        return [("squeak", 0.1, 0.34)]
    if kind == "fridge_fish":
        return [("water", 0.0, 0.18, None), ("splash", 0.12, 0.24)]
    if kind == "fling_thing":
        return ([("pop", at, 0.36)] if g("of") == "lash" else []) + [("whoosh", at or 0.0, 0.44)]
    if kind == "wood_tub":
        go = g("go"); fall = S0(go[4]) + float(go[3]) if isinstance(go, list) and len(go) > 4 and ok(go[4]) else None
        return [c for a, b in ups(g("jet"), 0.05) for c in (("splash", a, 0.5), ("water", a, 0.34, None))] + ([("whoosh", max(0.0, fall - float(go[3])), 0.34), ("splash", fall, 0.56)] if fall is not None else []) + ([("water", 0.0, 0.12, None)] if g("float") else [])
    if kind == "home_brain":
        return [("tick", 0.0, 0.16, None)] + [("beep2", t, 0.4) for t in _times(g("n") or []) if t >= 0]
    if kind == "flip_kitchen":
        return [("clang", 0.74, 0.5), ("clatter", 0.94, 0.3)]
    if kind == "float_pair":
        return [("pop", at or 0.05, 0.34), ("pop", (at or 0.05) + 0.16, 0.3)]
    if kind == "moon_field":
        return [("thud", S0(g("dust")), 0.6), ("quake", S0(g("dust")), 0.4)] if ok(g("dust")) else []
    if kind == "flat_stack":
        out = [c for t in _times(g("thud") or []) if t >= -0.2 for c in (("slam", S0(t), 0.62), ("clang", S0(t) + 0.02, 0.4), ("quake", S0(t) + 0.03, 0.4))] + [("clunk", b, 0.44) for _, b in ups(g("jack"), 0.3)]
        out += [c for a, b in ups(g("h"), 0.1) for c in (("creak", a, 0.44), ("scrape", a, 0.2, b), ("thud", b, 0.36))] + [("stretch", a, 0.34) for a, _ in ups(g("tree"), 0.2)]
        return out + [c for a, b in ups(g("b"), 0.3) for c in (("scrape", a, 0.36, b), ("clang", b, 0.5))]
    if kind == "jack_big":
        if g("drill"):
            t = max(0.0, float(g("on"))) if isinstance(g("on"), (int, float)) else 0.0; return [("vacuum", t, 0.3, None), ("rattle", t, 0.18, None)]
        T = [S0(t) for t in _times(g("turns") or []) if t >= -0.2]; return [("creak" if len(T) < 4 else "clink", t, 0.44) for t in T] or ([("creak", 0.1, 0.3)] if float(g("v", 0) or 0) > 0 else [])
    if kind == "low_ceil":
        return [("thud", at, 0.52), ("crunch", at + 0.04, 0.34)] if at is not None else []
    if kind == "bell_baby":
        return [c for _, b in _downs(g("dn")) for c in (("flop", b, 0.34), ("sparkle", b + 0.12, 0.2))]
    if kind == "saw_closet":
        return [("saw", 0.02, 0.4)] + ([("wood_crash", at, 0.6)] if at is not None else [])
    if kind == "walk_light":
        return ([("beep2", at, 0.4)] if at is not None else []) + [("tick", (at or 0.0) + 0.1, 0.22, None)]
    if kind == "cream_truck":
        return [("engine_car", 0.0, 0.16, None)] + ([("jingle", S0(g("reveal")), 0.5), ("bells", S0(g("reveal")) + 0.1, 0.34)] if ok(g("reveal")) else [])
    if kind == "snail_go":
        return [("slurp", 0.0, 0.14, None)]
    if kind == "squeak_shoes":
        return [("squeak", S0(t), 0.52) for t in _times(g("steps") or []) if t >= -0.1] + [("stretch", S0(t), 0.36) for t in _times(g("tie") or []) if t >= -0.1]
    if kind == "walker_go":
        return [("scrape", 0.0, 0.14, None), ("squeak", 0.4, 0.2)]
    if kind == "snack_counter":
        T = [S0(t) for t in _times(g("at") or []) if t >= -0.1]; return [c for i, t in enumerate(T) for c in (("crumple" if i < len(T) - 1 else "clink", t, 0.42), ("beep2", t + 0.12, 0.26))]
    if kind in ("vanilla_candle", "candle_sea"):
        return [("fire", 0.0, 0.1 if kind == "vanilla_candle" else 0.18, None)]
    if kind == "kick_scooter":
        return [("roll_cart", 0.0, 0.18, None)] + [("ding", S0(t), 0.56) for t in _times(g("ring") or []) if t >= -0.1]
    if kind == "bike_bell":
        return [("ding", S0(t), 0.6) for t in _times(g("ring") or []) if t >= -0.1]
    if kind == "race_bike":
        return [("tick", 0.0, 0.22, None)]
    if kind == "peloton":
        c = g("crash"); fall = ok(c) and float(c) >= 0
        return ([("tick", 0.0, 0.3, None if not fall else max(0.1, float(c))), ("whoosh", 0.1, 0.36)] if isinstance(g("x"), list) else []) + ([("crash", float(c), 0.62), ("clatter", float(c) + 0.2, 0.5), ("clang", float(c) + 0.46, 0.44), ("clatter", float(c) + 0.8, 0.4)] if fall else [])
    if kind == "little_stick":
        return [("clink", at + 0.34, 0.36)] if at is not None else []
    if kind == "grawlix":
        return [("pop", at or 0.0, 0.36), ("wrong", (at or 0.0) + 0.06, 0.34)]
    if kind == "yard_line":
        return [c for a, b in ups(g("fx"), 0.04) + [(x, y) for x, y in _downs(g("fx"), 0.04)] for c in (("scrape", a, 0.34, b), ("clunk", b, 0.44))]
    if kind == "inch_shift":
        return [("scrape", at, 0.44, at + 0.3), ("thud", at + 0.26, 0.46)] if at is not None else []
    if kind == "post_pull":
        return [c for a, b in ups(g("up"), 0.1) for c in (("creak", a, 0.46), ("pop", b, 0.54))]
    if kind == "growl_hole":
        return [c for t in _times(g("growl") or []) if t >= -0.2 for c in (("snort", S0(t), 0.54), ("quake", S0(t), 0.44))] + ([("burp", S0(g("burp")), 0.62)] if ok(g("burp")) else [])
    if kind == "yard_paper":
        return [("scribble", S0(g("sign")), 0.5)] if ok(g("sign")) else []
    if kind == "yard_window":
        return [("crickets", 0.0, 0.14, None)]
    if kind == "jet_lift":
        return [c for a, b in ups(g("jet"), 0.3) for c in (("splash", a, 0.56), ("water", a, 0.4, None), ("whoosh", a + 0.05, 0.42))] + ([("rattle", 0.0, 0.34, None), ("quake", 0.05, 0.32)] if g("shake") else [])
    if kind == "pie_app":
        T = g("type"); p = g("press"); return ([("typing", S0(T[0]), 0.42)] if isinstance(T, list) and T and num(T[0]) else []) + ([("pop", S0(p), 0.4), ("ding", S0(p) + 0.14, 0.42)] if ok(p) else [])
    if kind == "star_row":
        return ([("ding", at, 0.5), ("sparkle", at + 0.12, 0.3)] if float(g("b", 0) or 0) > float(g("a", 0) or 0) else [("wrong", at, 0.3)]) if at is not None else []
    if kind == "grave_garden":
        return [c for a, b in ups(g("grow"), 0.3) for c in (("stretch", a, 0.3), ("pop", b, 0.34))]
    if kind == "pie_splat":
        return [("whoosh", max(0.0, at - 0.24), 0.34), ("splash", at, 0.6), ("flop", at + 0.05, 0.5)] if at is not None else []
    if kind == "lasagna_dish":
        return [("sizzle", 0.0, 0.1, None)]
    if kind == "big_pie":
        d = g("drop"); return [("flop", S0(d), 0.62), ("splash", S0(d) + 0.02, 0.6), ("quake", S0(d), 0.46)] if ok(d) else [("creak", 0.1, 0.42)] if g("hang") else []
    if kind == "frogs":
        return [("frog", 0.16, 0.5), ("frog", 0.82, 0.38)]
    if kind == "moto_crate":
        return [c for a, b in ups(g("shut"), 0.3) for c in (("hammer", max(a, b - 0.24), 0.5), ("hammer", b, 0.54))]
    if kind == "iceland_view":
        return [("sheep", 0.34, 0.32)]
    if kind == "face_bus":
        return [("diesel", 0.0, 0.2, None)]
    if kind == "door_gap":
        return [("squeak", S0(g("frog")), 0.34), ("pop", S0(g("frog")) + 0.5, 0.44), ("frog", S0(g("frog")) + 0.78, 0.5)] if g("frog") is not None and num(g("frog")) else []
    if kind == "cash_split":
        return [("flop", S0(t), 0.44) for t in _times(g("n") or []) if t >= -0.2]
    if kind == "ex_list":
        return [("paper", at or 0.0, 0.36, (at or 0.0) + 0.8), ("flop", (at or 0.0) + 0.8, 0.36)]
    return None


def seis_videos(kind: str, o: dict, dur: float) -> list[Cue] | None:
    """Piezas de Pieces45.ts (1-1-2027, los seis vídeos de anoche): la barra, el chorrito, los tacos, el datáfono, la rotonda y el taxi."""
    g = o.get; num = lambda v: isinstance(v, (int, float)) and not isinstance(v, bool)
    if kind in ("messy_room", "club_bar", "club_door"):
        return []   # el sitio ya suena por lo que dice su descripción (ambience.py)
    if kind == "pee_arc":
        return [("water", 0.0, 0.17, None)]
    if kind == "taco_stand":
        return [("sizzle", 0.0, 0.15, None)]
    if kind == "card_reader":   # mismos valores que cardReader
        t1, n1 = float(g("tap", 0.25)), float(g("no", 0.6)); out: list[Cue] = [("whoosh", max(0.0, t1), 0.22), ("wrong", n1, 0.5)]
        if num(g("flip")):
            out.append(("flop", float(g("flip")) + 0.06, 0.4))
        return out + ([("wrong", float(g("no2")), 0.56)] if num(g("no2")) else [])
    if kind == "round_about":
        return [] if g("car") is False else [("engine_car", 0.0, 0.13, None)]
    if kind == "cab_back":
        out = []
        for t in _times(g("bump") or []):
            out += [("thud", max(0.0, t), 0.6), ("creak", max(0.0, t) + 0.07, 0.36)]
        if num(g("legs")):
            t = float(g("legs")); out += [("whoosh", max(0.0, t - 0.28), 0.4)] if t > 0.1 else []
            out += [("knock", q, 0.16) for q in (max(0.0, t) + 0.55 + 0.62 * i for i in range(5))]   # patalea contra la chapa
        return out
    return None


def cambio_de_planes(kind: str, o: dict, dur: float) -> list[Cue] | None:
    """Piezas de Pieces47.ts (2-1-2027, la caja XXL y el padre de ella): la cinta que corre, la caja que cae de un golpe, los nudillos en la puerta y los huesos de la mano."""
    g = o.get; num = lambda v: isinstance(v, (int, float)) and not isinstance(v, bool)
    if kind in ("xxl_box", "store_top", "dad_wall", "doorway_in", "date_roses", "hand_crush", "sore_hand"):
        return []   # el crujido lo pone su palabra (onoma_pop CRUNCH!)
    if kind == "checkout_belt":
        out: list[Cue] = [("belt", max(0.0, float(g("run") or 0)) if num(g("run", 0)) else 0.0, 0.1, None)]
        if num(g("slam")):
            t = max(0.0, float(g("slam"))); out += [("slam", t, 0.62), ("crumple", t + 0.03, 0.3), ("boing", t + 0.1, 0.16)]
        return out
    if kind == "date_porch":
        L = g("open") if isinstance(g("open"), list) else []
        return [("knock", max(0.0, float(t)), 0.72) for t in (g("knock") or []) if num(t)] + [c for a in L[1:] if num(a[0]) for c in (("clunk", max(0.0, float(a[0])), 0.3), ("creak", max(0.0, float(a[0])) + 0.04, 0.3))]
    return None


def bosque(kind: str, o: dict, dur: float) -> list[Cue] | None:
    """Piezas de Pieces46.ts (2-1-2027, el que se busca a sí mismo): la piedra, la hoja, el mechero, el perro que huele, el helicóptero, la mira del satélite, la motosierra, los árboles que caen y las palabras de cómic."""
    g = o.get; num = lambda v: isinstance(v, (int, float)) and not isinstance(v, bool); T = lambda n, d=0.0: max(0.0, float(g(n))) if num(g(n)) else d
    if kind in ("night_woods", "drawn_pine", "big_trunk", "soft_glow", "lamp_flare", "ranger_ring", "stump_field", "sock_casket", "our_earl"):
        return []   # el sitio ya suena por lo que dice su descripción (ambience.py)
    if kind == "hug_rock":   # los cimientos abrazados a la roca: aprieta y salen corazones
        t = max(0.0, float(o.get("at", 0.25))) if not isinstance(o.get("at"), str) else 0.25
        return [("stretch", t, 0.3), ("sparkle", t + 0.2, 0.34)]
    if kind == "onoma_pop":   # la palabra dibujada suena a lo que dice; PSSS lo pone el chorrito y SHHH, la voz
        t, at = str(g("t", "")).upper(), T("at")
        if t.startswith("SNIFF"):
            return [("snort", at, 0.34), ("snort", at + 0.42, 0.3)]
        if t.startswith("CLICK"):
            return [("clunk", at, 0.62), ("clink", at + 0.02, 0.16)]
        if t.startswith(("CRASH", "BAM", "BOOM", "POW")):
            return [("crash", at, 0.46)]
        if t.startswith("CRUNCH"):   # la mano, en el apretón
            return [("crunch", at, 0.72), ("crunch", at + 0.09, 0.4), ("stretch", at + 0.14, 0.22)]
        if t.startswith("BEEP"):
            return [("beep2", at, 0.34), ("beep2", at + 0.24, 0.34)]
        return []
    if kind == "light_beam":
        return [("rotor", 0.0, 0.26, None)] if float((g("a") or [0, 0])[1]) > 5 else []
    if kind in ("torch_at", "torch_front"):
        return ([("clunk", T("on"), 0.3)] if T("on") > 0.05 else []) + ([("static", max(0.0, T("off") - 0.5), 0.12, T("off"))] if g("flick") and num(g("off")) else [])
    if kind == "rock_lift":
        return [("scrape", 0.0, 0.26, 0.6), ("squeak", 0.85, 0.24)]
    if kind == "signup_sheet":
        return [("scribble", T("at"), 0.45)]
    if kind == "missing_poster":
        return [("crumple", T("in"), 0.26), ("flop", T("in") + 0.1, 0.5)] if num(g("in")) else []
    if kind == "ray_burst":
        return [("bells", 0.0, 0.24), ("sparkle", 0.06, 0.34)]
    if kind == "big_horn":
        return [("feedback", 0.0, 0.16)]
    if kind == "lighter_up":
        return [("strike", 0.02, 0.4), ("flame", 0.1, 0.2)]
    if kind == "loose_hat":
        return [("pop", 0.0, 0.34)]
    if kind == "sad_puff":
        return [("power_down", T("at"), 0.22)]
    if kind == "bear_open":
        return [("snore", 0.0, 0.4, None)]
    if kind == "pant_tug":
        return [("stretch", 0.0, 0.34), ("bark", 0.3, 0.3)]
    if kind in ("mission_room", "sat_view"):
        out: list[Cue] = [("beep2", T("lock"), 0.26)] if num(g("lock")) else []
        return out + [("beep2", max(0.0, float(q[0])), 0.3) for q in (g("path") or [])[1:] if num(q[0])]
    if kind == "saw_trunk":
        return [("chainsaw", 0.0, 0.5)]
    if kind == "trees_fall":   # mismos tiempos que treesFall
        at = T("at", 0.2); return [("creak", at, 0.45), ("wood_crash", at + 0.42, 0.7), ("thud", at + 0.6, 0.7), ("crunch", at + 0.66, 0.3)]
    if kind == "chase_ring":
        return [("step_grass", 0.07 * i, 0.26 - 0.08 * (i % 2)) for i in range(int(dur / 0.07))]
    if kind == "debt_wreath":
        return [("ding", 0.04, 0.26)]
    if kind == "hats_up":
        return [("whoosh", T("at"), 0.45), ("cheer", T("at"), 0.5, None)]
    return None


def cues(kind: str, o: dict, dur: float) -> list[Cue]:
    """[(sonido, segundo, volumen[, hasta])] de una pieza del kit en un plano de `dur` segundos."""
    mine = replicas_1ene(kind, o, dur)
    if mine is None:
        mine = replicas_3ene(kind, o, dur)
    if mine is None:
        mine = replicas_4ene(kind, o, dur)
    if mine is None:
        mine = seis_videos(kind, o, dur)
    if mine is None:
        mine = bosque(kind, o, dur)
    if mine is None:
        mine = cambio_de_planes(kind, o, dur)
    if mine is not None:
        return [c for c in mine if c[1] < dur - 0.04]
    g = o.get
    if kind == "screw_row":
        return [] if g("still") else [("clink", float(g("t0", 0.1)) + 0.2 + 0.075 * i, 0.3 if int(g("n", 9)) > 1 else 0.5) for i in range(int(g("n", 9)))]
    if kind == "house_fall":
        at = float(g("at", 0.75)); return [("creak", 0.12, 0.4), ("rattle", 0.15, 0.22, at), ("collapse", at, 0.8)]
    if kind == "house_build":
        return [c for t in BUILD_HITS for c in (("hammer", t, 0.5), ("pop", t + 0.04, 0.22))] + [("sparkle", BUILD_HITS[-1] + 0.25, 0.25)]
    if kind == "wrap_table":
        at = float(g("at", 0.6)); return [("paper", 0.0, 0.3, at), ("pop", at, 0.35), ("sparkle", at + 0.2, 0.2)]
    if kind == "open_gift":
        return [("rip", 0.02, 0.42), ("crumple", 0.3, 0.2)]
    if kind == "stink_candle":
        return [("strike", max(0.0, float(o["lit"]) - 0.22), 0.4), ("flame", float(o["lit"]), 0.25)] if "lit" in o else []
    if kind == "kid_bike":
        return ([("pop", float(o["at"]), 0.35), ("clatter", float(o["at"]) + 0.32, 0.42)] if "at" in o else [("clatter", 0.02, 0.36)]) if g("apart") else []
    if kind == "bike_thing":
        return [("rotor", 0.0, 0.3, None)] if g("of") == "heli" else [("creak", 0.05, 0.28), ("clink", 0.3, 0.2)]
    if kind == "open_fridge":
        return [("pop", 0.02, 0.22), ("clink", 0.1, 0.12)] + ([("creak", max(0.0, float(o["fall"]) - 0.25), 0.3), ("slam", float(o["fall"]) + 0.38, 0.6)] if "fall" in o else [])
    if kind == "rubble_house":
        return [("creak", max(0.0, float(o["door"]) - 0.2), 0.3), ("slam", float(o["door"]) + 0.5, 0.6)] if float(o.get("door", -1)) >= 0 else []   # `door` negativo: ya estaba en el suelo
    if kind == "sunrise":
        return [("birds", 0.25, 0.2, None)]
    if kind == "cafe":
        if g("slide"):
            return [("scrape", 0.0, 0.42, None)]
        if g("open"):
            return [("creak", float(g("at", 0.25)), 0.22), ("shop_bell", float(g("at", 0.25)) + 0.12, 0.34)]
        return [("rattle", 0.0, 0.3, None)] if g("push") else []
    if kind == "bulldozer":
        return [("diesel", 0.0, 0.34, None)]
    if kind == "fire_stove":
        return [("fire", 0.0, 0.32, None)]
    if kind == "lava_plate":
        return [("flame", 0.0, 0.35), ("sizzle", 0.0, 0.2, None)] + ([("crunch", float(g("bite")), 0.5)] if g("bite") else [])
    if kind == "straw_tank":
        return [("slurp", 0.0, 0.36, 1.25)]
    if kind == "fire_truck" and o.get("hose") is False:   # pasa con la sirena, sin manguera
        return [("siren", 0.0, 0.26, None), ("diesel", 0.0, 0.14, None)]
    if kind == "fire_truck":
        return [("water", 0.0, 0.3, None), ("siren", 0.0, 0.1, None)]
    if kind == "dry_lake":
        return [("flop", t, 0.2) for i in range(4) for n in range(1, 9) for t in [(n - i * 0.37) / 1.5] if 0.02 <= t < dur - 0.03]
    if kind == "fire_breath":
        return [("burp", 0.0, 0.62), ("flame", 0.12, 0.5), ("fire", 0.2, 0.25, None)]
    if kind == "held_door":
        return [("creak", float(o["shut"]), 0.22), ("slam", float(o["shut"]) + 0.26, 0.55)] if "shut" in o else []
    if kind == "letter_card":
        return [("crumple", 0.02, 0.2)]
    if kind == "tv" and g("bad"):   # sin señal hasta que le da al botón
        return [("static", 0.0, 0.2, float(o["fix"]))] + [("tv_off", float(o["fix"]), 0.42), ("tv_on", float(o["fix"]) + 0.3, 0.42)] if "fix" in o else [("static", 0.0, 0.2, None)]
    if kind == "tv" and g("blink"):
        return [("tv_off", 0.25, 0.42), ("tv_on", 0.8, 0.42)]
    if kind == "mega_plug":
        if g("pull"):
            return [("creak", 0.02, 0.35), ("clunk", 0.4, 0.6), ("zap", 0.45, 0.35)]
        return [("scrape", 0.05, 0.25, 0.4), ("clunk", 0.6, 0.65), ("zap", 0.62, 0.35)] if g("push") else []
    if kind == "earth_lights":
        return [("power_up", 0.15, 0.5)] if g("on") else [("power_down", 0.15, 0.55)]
    if kind == "cat_push":
        return _cat(o)
    if kind == "ship_deck":
        return [("waves", 0.0, 0.2, None)]
    if kind == "cell_bars":
        return [("clang", 0.02, 0.34)]
    if kind == "checkin_scale":
        return [("ding", 0.35, 0.3)] if g("ok") else [("beep2", 0.3, 0.3), ("wrong", 0.62, 0.2)]
    if kind == "suitcase":
        return [("zipper", 0.0, 0.34)] if g("open") else []
    if kind == "metal_gate":
        return [("alarm", 0.0, 0.16, None)] if g("stuck") else [("alarm", 0.25, 0.14, 1.2), ("boing", 0.2, 0.3)]
    if kind == "bag_belt":
        return [("belt", 0.0, 0.14, None)]
    if kind == "cargo_hold":
        return [("jet", 0.0, 0.24, None)]
    if kind == "order_can":
        return ([] if g("up") else [("lid", 0.05, 0.34)]) + [("speaker", 0.12, 0.3)] if g("who") else []
    if kind == "home_window":
        return [("slide_open", 0.0, 0.26)]
    if kind == "crab":
        return [("clink", 0.2 + 0.31 * j, 0.1) for j in range(int(max(1, dur / 0.31)))][:6]
    if kind == "water":
        return [("waves", 0.0, 0.16, None)]
    if kind == "printer_stand":
        return [("printer", 0.0, 0.16, None)]
    if kind == "speaker_stack":
        return [("club_bass", 0.0, 0.26, None)]
    if kind == "news_desk":
        return [("jingle", 0.0, 0.34)]
    # la barbacoa del barrio (26-12-2026, Pieces12.ts): los tiempos son los de cada pieza
    if kind == "neighbor_file":
        return [("paper", 0.0, 0.22, 0.28), ("scribble", 0.3, 0.42)]
    if kind == "stuff_fridge":
        if g("burst"):
            return [("boing", 0.0, 0.34), ("clatter", 0.06, 0.4), ("clang", 0.42, 0.16), ("clatter", 0.62, 0.3)]
        return [c for t in (0.36, 0.84, 1.32) if t < dur - 0.1 for c in (("creak", t, 0.3), ("clink", t + 0.08, 0.16))]
    if kind == "salad_close":
        return [("flop", 0.24 + 0.055 * i, 0.2 if i % 2 else 0.26) for i in range(0, 12, 2)]
    if kind == "record_stop":
        return [("scratch", float(g("at", 0.16)) - 0.04, 0.6), ("clunk", float(g("at", 0.16)) + 0.44, 0.24)]
    if kind == "dog_leaves":
        return [("tick", float(g("at", 0.25)), 0.2, None)]
    if kind == "eulogy_page":
        return [("gavel", float(g("at", 0.12)) + 0.14 + float(g("step", 0.42)) * i, 0.42) for i in range(3)]
    if kind == "bring_list":
        return [("gavel", float(g("at", 0.55)) + 0.14, 0.5)]
    if kind == "family_tree":
        return [("pop", 0.12 + 0.04 * i, 0.1) for i in range(0, 6, 2)] + [("tape", float(g("at", 0.32)) - 0.1, 0.24), ("gavel", float(g("at", 0.32)) + 0.13, 0.4)]
    if kind == "tumbleweed":   # el viento del Oeste y las ramitas en cada bote
        return [("whoosh", 0.05, 0.22), ("whoosh", 1.0, 0.18)] + [("crumple", 3.1416 / 4.6 * i, 0.12) for i in range(1, 3)]
    if kind == "tray_below":
        return [("whoosh", 0.05, 0.24)]
    if kind == "flash_cam":
        return [("shutter", float(g("at", 0.5)), 0.5)]
    # la moneda que acaba en Ohio (26-12-2026, Pieces13.ts): los tiempos son los de cada pieza
    if kind == "coin_drop":   # salta de los dedos dando vueltas y cae en la gorra
        T = float(g("T", 0.62)) - float(g("lead", 0.12)); return [("clink", 0.0, 0.42), ("clink", T, 0.3), ("pop", T + 0.02, 0.18)]
    if kind == "quarter_big":
        return [("whoosh", 0.02, 0.2), ("clink", 0.42, 0.42), ("sparkle", 0.5, 0.3)]
    if kind == "glints":
        return [("clink", 0.3, 0.34), ("sparkle", 0.34, 0.34)]
    if kind == "red_circle":
        return []   # el montaje: un golpe por salto (`plano.cuts`)
    if kind == "plano" and g("cuts"):
        return [("pop", max(0.0, float(c.get("t", 0.0))) + 0.01, 0.4) for c in o["cuts"]]
    if kind == "hoe_works":
        return [("diesel", 0.0, 0.26, None), ("creak", 0.35, 0.14)]
    if kind == "sink_car" and g("d1") is not None and float(g("d1", 0)) - float(g("d0", 0)) > 0.3:
        at = float(g("at", 0.0)); return [("creak", at + 0.05, 0.36), ("collapse", at + 0.42, 0.5), ("horn", at + 0.75, 0.2)]
    if kind == "dig_city":
        return [("diesel", 0.0, 0.18, None), ("collapse", 0.25, 0.5), ("wood_crash", 0.75, 0.36)]
    if kind == "ohio_pit":
        return [("quake", 0.0, 0.6), ("collapse", 0.3, 0.5), ("whoosh", 0.05, 0.3)]
    if kind == "oil_gush":
        p = g("plug"); return [("water", 0.0, 0.3, None if p is None else float(p))] + ([("quake", 0.0, 0.34)] if p is None else [("fall_whistle", max(0.0, float(p) - 0.32), 0.2), ("clunk", float(p), 0.6), ("rattle", float(p) + 0.1, 0.14, None)])
    if kind == "grandpa_box":
        return [("creak", 0.04, 0.3), ("slam", float(o["shut"]) + 0.16, 0.5), ("clink", float(o["shut"]) + 0.62, 0.2)] if "shut" in o else [("creak", 0.0, 0.42), ("clatter", 0.3, 0.32)]
    if kind == "socket_pile":
        return [("sparkle", 0.12, 0.34), ("clink", 0.3, 0.18), ("clink", 0.52, 0.14)]
    if kind == "earth_shaft":
        v = float(g("v", 2.6)); return [("scrape", 0.0, 0.16, None)] if v > 0 else [("whoosh", 0.0, 0.42), ("scrape", 0.0, 0.24, None), ("whoosh", 0.55, 0.36)]
    if kind == "legs_out":
        at = float(g("at", 0.18)); return [("quake", 0.0, 0.2), ("pop", at, 0.6), ("boing", at + 0.05, 0.3)]
    if kind == "kangaroo":
        return [("boing", 0.32, 0.12)] if not g("voice") else []
    if kind == "big_bone":
        return [("bark", 0.12, 0.42), ("clunk", 0.55, 0.14)]
    if kind == "shovel_stand":
        return [("cash", 0.45, 0.4)]
    # la novia del compañero de piso (26-12-2026, Pieces14.ts)
    if kind == "flat_house" and g("bang"):   # pared, suelo y techo, cada uno con su golpe; al final cae el cuadro
        w, f, c = (float(x) for x in o["bang"]); return [("thud", w, 0.8), ("rattle", w + 0.05, 0.22, w + 0.45), ("quake", f, 0.6), ("thud", f, 0.6), ("clatter", f + 0.12, 0.2), ("wood_crash", c, 0.62), ("slam", c + 0.42, 0.46), ("clatter", c + 0.7, 0.24)]
    # la zanja contra la ex (28-12-2026, Pieces24.ts): cada cosa que crece suena mientras crece
    if kind == "moat_home":
        k = lambda n: [(float(p[0]), float(q[0]), float(q[1]) - float(p[1])) for p, q in zip(g(n) or [], (g(n) or [])[1:]) if q[1] != p[1]] if isinstance(g(n), list) else []
        out = []
        for a, b, _ in k("dig"): out += [("scrape", a, 0.4, b)] + [("thud", a + (b - a) * i / 5, 0.24) for i in range(5)]
        for a, b, _ in k("fill"): out += [("water", a, 0.42, b)]
        for a, b, d in k("lv"): out += [("water", a, 0.36, b)] if d > 0 else [("slurp", max(0.0, a), 0.5, b)]
        for a, b, _ in k("conc"): out += [("scrape", a, 0.34, b), ("thud", b, 0.3)]
        for a, b, _ in k("bridge"): out += [("hammer", a + (b - a) * i / 6, 0.42) for i in range(7)]
        for a, b, _ in k("gate"): out += [("hammer", a, 0.45), ("hammer", a + 0.16, 0.45), ("thud", b, 0.4)]
        for a, b, d in k("ang"): out += [("creak", a, 0.4)] + ([("slam", b, 0.6)] if d > 0 else [])
        for a, b, _ in k("wall"): out += [("scrape", a, 0.3, b)] + [("thud", a + (b - a) * i / 8, 0.32) for i in range(9)]
        for a, b, _ in k("spikes"): out += [("pop", a + (b - a) * i / 6, 0.3) for i in range(6)]
        for a, b, _ in k("towers"): out += [c for i in range(4) for c in (("quake", a + (b - a) * i / 4, 0.3), ("thud", a + (b - a) * (i + 0.8) / 4, 0.5))]
        return [(n, max(0.0, t), *r) for n, t, *r in out] + [("sparkle", float(t), 0.35) for t in (g("hot") or {}).values()]
    # la mansión de cartón (28-12-2026, Pieces25.ts)
    if kind == "card_home":
        k = lambda n: [(float(p[0]), float(q[0]), float(q[1]) - float(p[1])) for p, q in zip(g(n), g(n)[1:]) if q[1] != p[1]] if isinstance(g(n), list) else []
        out = []
        for a, b, d in k("stand"): out += [("thud", b, 0.62), ("clatter", b + 0.06, 0.16)] if d < 0 else []
        for a, b, _ in k("pal"): out += [("wood_crash", b, 0.3), ("thud", b, 0.4)]
        for a, b, _ in k("lin"): out += [("scrape", a + (b - a) * i / 3, 0.26, a + (b - a) * (i + 0.8) / 3) for i in range(3)]
        for a, b, _ in k("door"): out += [("slam", b, 0.34)]
        for a, b, d in k("mush"): out += [("slurp", a, 0.44, b)] if d > 0 else []
        for a, b, _ in k("tarp"): out += [("scrape", a, 0.4, b), ("thud", b, 0.3)]
        for a, b, _ in k("awn"): out += [("pop", a + 0.1, 0.4), ("hammer", b, 0.3)]
        for a, b, d in k("add"): out += [("thud", b, 0.6), ("clatter", b + 0.05, 0.16)] if d > 0 else []
        for a, b, _ in k("try2"): out += [("thud", a + (b - a) * f, 0.55) for f in (0.7, 1.0)]
        for a, b, _ in k("fold"): out += [("creak", a, 0.5), ("wood_crash", b - 0.1, 0.4), ("thud", b, 0.5)]
        for a, b, d in k("floors"): out += [("thud", a + (b - a) * (i + 1) / max(1, round(d)), 0.55) for i in range(max(0, round(d)))]
        for a, b, d in k("chim"): out += [("thud", b, 0.45)] if d > 0 else []
        for a, b, _ in k("rope"): out += [("creak", b - 0.1, 0.45)]
        for a, b, _ in k("flat"): out += [("slam", a + (b - a) * (i + 1) / 6, 0.4) for i in range(6)]
        for a, b, _ in k("dz"): out += [("scrape", a, 0.5, b)]
        for a, b, _ in k("line"): out += [("creak", a, 0.2), ("pop", b, 0.3)]
        for a, b, _ in k("plant"): out += [("pop", a + 0.1, 0.45)]
        for a, b, _ in k("lights"): out += [("sparkle", b, 0.4)]
        return [(n, max(0.0, t), *r) for n, t, *r in out]
    if kind == "flute_cut":
        k = lambda n: [(float(p[0]), float(q[0])) for p, q in zip(g(n), g(n)[1:]) if q[1] != p[1]] if isinstance(g(n), list) else []
        return [("scrape", max(0.0, a), 0.4, b) for a, b in k("turn") if b > 0.05] + [("sparkle", a, 0.45) for a, _ in k("gold")] + [x for a, b in k("load") for x in (("thud", b, 0.7), ("rattle", b + 0.04, 0.24, b + 0.4))]
    if kind == "run_world":   # las zancadas de los que corren por la calle: dos por segundo y medio de cada uno, y se callan al parar
        if g("v") is not None and float(g("v")) == 0:
            return []
        end = g("stop"); end = float(end) if end is not None else 9.0; v = float(g("v") or 6); w = v * S.STEP_K["run"] * S.stroll_k(v, "run")   # cada pisada, cuando el pie toca (KitSets.play: corren sobre ese suelo)
        return [("step_grass" if g("road") is False else "step_gravel", round(t, 3), 0.2 + 0.06 * (i % 2)) for i in range(60) if (t := ((i + 0.5) * math.pi - S.STEP_PH) / w) < end]
    if kind == "run_crowd":
        return [("screams", 0.0, 0.2, None)]
    if kind == "horde":
        return [("screams", 0.0, 0.14, None), ("quake", 0.0, 0.3)]
    if kind == "gallop":   # los cascos, solo el que se oye de cerca
        z = g("zk"); return [("step_grass", 0.04 + 0.19 * i, 0.3) for i in range(12)] if isinstance(z, list) else []
    if kind == "sloth":
        z = g("zk"); return [("whoosh", max(0.0, float(z[1][0]) - 0.15), 0.4)] if isinstance(z, list) and len(z) > 1 else []
    if kind == "cake_run":
        return [("roll_cart", 0.0, 0.22, None), ("clink", 0.7, 0.2), ("clink", 1.6, 0.2)]
    if kind == "tank_run":
        return [("diesel", 0.0, 0.2, None)]
    if kind == "speed_sign":
        return [("beep2", 0.25, 0.3), ("beep2", 0.6, 0.3)]
    if kind == "gym_front":
        return [("belt", 0.0, 0.2, None)]
    if kind == "news_room":
        return [("creak", max(0.0, float(g("spin"))), 0.4), ("whoosh", 0.05, 0.35), ("creak", 0.6, 0.3), ("creak", 1.2, 0.2)] if g("spin") is not None else [("jingle", 0.0, 0.25)]
    if kind == "step_watch":
        out = [("beep2", max(0.0, float(q[0])), 0.35) for q in (g("steps") or [])[1:]]; at = g("goal"); return out + ([("ding", float(at), 0.55), ("sparkle", float(at) + 0.12, 0.4), ("ding", float(at) + 0.3, 0.4)] if at is not None else [])
    if kind == "globe_run":
        r = g("spin"); return [("whoosh", max(0.0, float(p[0])), 0.4) for p in r[1:]] if isinstance(r, list) else []
    if kind == "milk_rings":
        at = float(g("shake") or 0.0); return [("thud", at + 0.62 * i, min(0.75, 0.4 + 0.1 * i)) for i in range(6)]
    if kind == "napkin":   # el boli en la servilleta: un garabato por trazo; y lo del estornudo, «chof»
        d = g("draw"); out = [("scribble", max(0.0, float(p[0])), 0.4) for p, q in zip(d, d[1:]) if q[1] > p[1]] if isinstance(d, list) else []
        return out + ([("splash", float(g("ew")), 0.3)] if g("ew") is not None and float(g("ew")) > 0 else [])
    if kind == "big_check":
        return [x for i, q in enumerate(g("sums") or [[0, ""]]) if float(q[0]) >= 0 for x in (("thud", float(q[0]), 0.5), ("cash", float(q[0]) + 0.08, 0.4 + 0.05 * i))]
    if kind == "napkin_tower":
        r = g("rise"); return [x for p, q in zip(r, r[1:]) if q[1] > p[1] for x in (("quake", max(0.0, float(p[0])), 0.4), ("thud", float(q[0]), 0.6))] if isinstance(r, list) else []
    if kind == "napkin_truck":
        r = g("path"); return [("diesel", max(0.0, float(r[0][0])), 0.3, float(r[-1][0])), ("creak", float(r[-1][0]), 0.3)] if isinstance(r, list) and len(r) > 1 else [("diesel", 0.0, 0.12, None)]
    if kind == "idea_stage":
        at = g("show"); return [("feedback", max(0.0, float(at) - 0.05), 0.12), ("tv_on", float(at), 0.4), ("sparkle", float(at) + 0.12, 0.4)] if at is not None and float(at) >= 0 else []
    if kind == "crowd_sea":
        q = g("quiet"); return [("cheer", 0.0, 0.3, None if q is None else float(q))] if q is None or float(q) > 0.12 else []
    if kind == "beer_fridge":
        r = g("open"); return [x for p, q in zip(r, r[1:]) if q[1] > p[1] for x in (("creak", max(0.0, float(p[0])), 0.35), ("clink", float(q[0]), 0.34), ("clink", float(q[0]) + 0.12, 0.24))] if isinstance(r, list) else []
    # los seis guiones del 30-12-2026 (Pieces28.ts y Pieces29.ts)
    f = lambda n, d: float(g(n)) if g(n) is not None else d
    if kind == "trebuchet":
        F = g("fire"); F = [] if F is None else F if isinstance(F, list) else [F]; b = g("build"); out = [x for t in F for x in (("creak", max(0.0, float(t) - 0.12), 0.34), ("slam", float(t) + 0.02, 0.62), ("whoosh", float(t) + 0.08, 0.6), ("rattle", float(t) + 0.2, 0.2, float(t) + 0.7))]
        return out + ([("hammer", float(b[0][0]) + (float(b[-1][0]) - float(b[0][0])) * i / 4, 0.42) for i in range(5)] if isinstance(b, list) else [])
    if kind == "fly_thing":
        t, T = f("at", 0.0), f("T", 0.9)
        if t < 0 or g("from") == g("to"):
            return []
        end = {"couch": ("wood_crash", 0.5), "fryer": ("clunk", 0.55), "fryer_empty": ("clunk", 0.55), "brush": ("pop", 0.6), "body": ("wood_crash", 0.45), "neck": ("clatter", 0.45), "strings": ("strike", 0.5), "rope": ("thud", 0.4)}.get(str(g("what")), ("flop", 0.65))
        return [("fall_whistle" if g("what") == "couch" else "whoosh", max(0.0, t), 0.42)] + ([] if g("off") and g("what") != "brush" else [(end[0], t + T, end[1])])
    if kind == "pilot_dog":
        return [("bark", 0.35, 0.34), ("bark", 0.62, 0.3)] if g("fly") or (g("chute") and f("s", 1.0) > 1.2) else [("jingle", 0.2, 0.14)]
    if kind == "cloud_run":
        return [("whoosh", 0.0, 0.3), ("whoosh", 0.7, 0.2), ("whoosh", 1.5, 0.2)] if f("v", 6.0) > 3 else []
    if kind == "pop_stand":
        return [("pop", 0.1 + 0.21 * i, 0.2) for i in range(8)]
    if kind == "kitchen_cart":
        return [("roll_cart", 0.0, 0.34, None), ("clatter", 0.4, 0.22), ("clink", 0.9, 0.24), ("water", 0.0, 0.1, None)]
    if kind == "push_cart":
        return [("roll_cart", 0.0, 0.2, 1.0)]
    if kind == "bare_lot":
        return [("water", 0.0, 0.2, None)]
    if kind == "bell_plate":
        return [("ding", f("press", 0.4) + 0.05, 0.7), ("ding", f("press", 0.4) + 0.42, 0.55)]
    if kind == "walk_dog":
        return [("jingle", 0.1, 0.18), ("jingle", 0.6, 0.14)] if g("v") else [("bark", 0.5, 0.26)]
    if kind == "casserole":
        return [("flop", f("poke", 0.0) + 0.18, 0.5)] if g("poke") is not None else []
    if kind == "puck_table":
        t = f("shot", 99.0); return [("strike", t, 0.6), ("scrape", t, 0.4, t + 0.22), ("glass", t + 0.21, 0.66)] if t < 20 else []
    if kind == "two_shakers":
        return [("creak", 0.1, 0.3), ("salt", 0.5, 0.2)]
    if kind == "kitchen_door":
        out = []
        if g("shut") is not None: out += [("slam", f("shut", 0) + 0.18, 0.5)]
        if g("chop") is not None: out += [("strike", max(0.0, f("chop", 0)) + 0.13 * i, 0.34) for i in range(8)]
        if g("notes") is not None and f("notes", 0) >= 0: out += [("club_bass", f("notes", 0), 0.26, None)]
        if g("laugh") is not None: out += [("crowd_laugh", max(0.0, f("laugh", 0)), 0.5, None)]
        return out
    if kind == "lap_blanket":
        return [("flop", f("at", 0.0) + 0.2, 0.5)] if g("at") is not None else []
    if kind == "bingo_wall":
        return [("cheer", max(0.0, f("win", 0.0)), 0.36, None), ("ding", max(0.0, f("win", 0.0)), 0.4)] if g("win") is not None else [("ding", 0.15, 0.24)]
    if kind == "bingo_cage":
        return [("rattle", 0.0, 0.3, None)]
    if kind == "mob_scooter":
        return [("ev", 0.0, 0.26, None), ("horn", 0.9, 0.22)] if g("v") else [("ev", 0.0, 0.1, None)]
    if kind == "pudding_big":
        return [("sparkle", 0.1, 0.45), ("boing", 0.45, 0.2)]
    if kind == "lunch_fridge":
        out = [("crumple", f("eaten", 0.0), 0.62), ("burp", f("eaten", 0.0) + 0.2, 0.34)] if g("eaten") is not None else []; return out + ([("scribble", f("fix", 0.0), 0.5)] if g("fix") is not None else [])
    if kind == "chain_sandwich":
        return [("rattle", 0.1, 0.3, 0.6), ("clunk", 0.6, 0.4)] if g("bite") is None else [("slurp", max(0.0, f("bite", 0.0) - 0.15), 0.4, f("bite", 0.0) + 0.2), ("pop", f("bite", 0.0), 0.4)]
    if kind == "laser_net":
        return [("zap", f("on", 0.0) + 0.09 * i, 0.3) for i in range(6)] if g("on") is not None else []
    if kind == "lunch_bank":
        r = g("rise"); return [("quake", max(0.0, float(r[0][0])), 0.5), ("thud", float(r[-1][0]), 0.7), ("cash", float(r[-1][0]) + 0.12, 0.45)] if isinstance(r, list) else []
    if kind == "vault_room":
        return [("creak", 0.1, 0.24), ("thud", f("note", 0.0), 0.4)] if g("note") is not None else []
    if kind == "cctv_wall":
        return [("static", 0.0, 0.12, None), ("beep2", 0.3, 0.2)]
    if kind == "button_pop":
        return [("pop", f("at", 0.0), 0.8), ("clink", f("at", 0.0) + 0.45, 0.4)]
    if kind == "lake_dock":
        return [("water", 0.0, 0.14, None), ("birds", 0.0, 0.1, None)]
    if kind == "fold_seat":
        return [("creak", 0.15, 0.4), ("creak", 0.8, 0.34), ("creak", 1.5, 0.3)] if g("cry") else []
    if kind == "bowl_lanes":
        return [("roll_hard", f("roll", 0.0), 0.42, f("hit", 1.0)), ("strike", f("hit", 1.0), 0.6), ("clatter", f("hit", 1.0) + 0.02, 0.7), ("cheer", f("hit", 1.0) + 0.1, 0.3, None)] if g("hit") is not None else [("roll_hard", 0.2, 0.14, 1.2), ("clatter", 1.3, 0.16)]
    if kind == "rods_up":
        return [("horn", 0.12, 0.42), ("horn", 0.42, 0.42)]
    # las seis réplicas del 29-12-2026 (Pieces30.ts, Pieces31.ts y Pieces32.ts)
    grows = lambda n, d=None: [float(q[0]) for p, q in zip(g(n) or [], (g(n) or [])[1:]) if q[1] > p[1]] if isinstance(g(n), list) else ([] if d is None else d)
    if kind == "hot_plate":
        if g("steam") == 0:
            return [("pop", max(0.0, float(g("go")[4])), 0.7), ("clang", max(0.0, float(g("go")[4])) + 0.35, 0.4)] if isinstance(g("go"), list) and len(g("go")) > 4 and not isinstance(g("go")[4], str) else []
        out = [("sizzle", 0.0, 0.34 if g("glow") is None or g("glow") == 0 else 0.5, None)]; out += [("flame", max(0.0, t), 0.6) for t in grows("glow")[:1]]
        return out + ([("fire", 0.0, 0.3, None)] if g("flame") is not None else [])
    if kind == "boil_glass":
        t = f("boil", 0.0); return [("clink", 0.05, 0.3), ("sizzle", max(0.0, t), 0.5, None), ("water", max(0.0, t), 0.4, None)]
    if kind == "air_table":
        return [("rotor", 0.0, 0.34, None)]
    if kind == "city_under":
        return []
    if kind == "sky_window":
        return []
    if kind == "boss_desk":
        return [("ring_clock", f("ring", 0.0) + 0.05, 0.6), ("rattle", f("ring", 0.0), 0.2, f("ring", 0.0) + 0.9)] if g("ring") is not None else []
    if kind == "desk_phone":
        return [("ring_clock", f("ring", 0.0) + 0.05, 0.6)] if g("ring") is not None else []
    if kind == "desk_drawer":
        return [("slide_open", 0.02, 0.6), ("bells", 0.36, 0.34), ("sparkle", 0.42, 0.45)]
    if kind == "boat_trailer":
        return [("diesel", 0.0, 0.3, 0.6), ("clunk", 0.45, 0.45), ("horn", 0.55, 0.3)] if isinstance(g("roll"), list) else [("gulls", 0.0, 0.14, None)]
    if kind == "stock_board":
        t = f("at", 0.0); return [("whistle_up", max(0.0, t), 0.5), ("cash", max(0.0, t) + 0.55, 0.5)]
    if kind == "boss_portrait":
        return [("sparkle", 0.15, 0.4)]
    if kind == "pillow_pile":
        n, T = int(f("n", 40)), f("T", 1.2); return [("flop", f("at", 0.0) + 0.24 + T * i / 9, 0.3 + 0.05 * (i % 3)) for i in range(10)] if g("at") is not None and n else []
    if kind == "truck_home":
        out = [("crash" if n == "slab" else "wood_crash" if n in ("walls", "up", "wl", "wr", "top") else "slam", max(0.0, t) + 0.12, 0.5) for n in ("slab", "walls", "roof", "up", "shoes", "balc", "wl", "wr", "top") for t in grows(n)]
        return sorted(out, key=lambda c: c[1])[:8] + [("jingle", max(0.0, t), 0.3) for t in grows("lights")[:1]] + [("flop", max(0.0, t) + 0.1 * i, 0.4) for t in grows("pil") for i in range(4)]
    if kind == "one_drawer":
        return [("slide_open", max(0.0, t), 0.5) for t in grows("open", [0.05])[:1]]
    if kind == "fancy_pool":
        return [("water", 0.0, 0.5, None), ("splash", 0.1, 0.36)]
    if kind == "truck_bed":
        return [("crickets", 0.0, 0.3, None)]
    if kind == "new_locks":
        return [("clunk", f("at", 0.0) + 0.04 + 0.17 * i, 0.55) for i in range(4)]
    if kind == "blister":
        if g("zip"):
            return [("wrong", 0.12, 0.3)]
        return [("crumple", 0.05, 0.34)] + [("rip", max(0.0, t), 0.75) for t in grows("open")[:1]] + ([("clink", max(0.0, f("tooth", 0.0)), 0.6), ("boing", max(0.0, f("tooth", 0.0)) + 0.05, 0.4)] if g("tooth") is not None and f("tooth", 0.0) >= 0 else []) + ([("rattle", f("shake", 0.0), 0.34, f("shake", 0.0) + 0.9)] if g("shake") is not None else [])
    if kind == "car_up":
        return [("creak", 0.2, 0.3)] if g("bob") else []
    if kind == "star_sky":
        return [("sparkle", f("shoot", 0.0), 0.34)] if g("shoot") is not None else []
    if kind == "wheel_roll":
        return ([("diesel", 0.0, 0.34, 1.0), ("crunch", 0.3, 0.45)] if isinstance(g("roll"), list) else []) + ([("pop", f("flat", 0.0), 0.8), ("power_down", f("flat", 0.0) + 0.05, 0.34), ("flop", f("flat", 0.0) + 0.3, 0.4)] if g("flat") is not None else [])
    if kind == "cal87":
        return []
    if kind == "big_weights":
        return [("clang", 0.2, 0.24)]
    if kind == "casket_top":
        return []
    if kind == "casket_side":
        return [("creak", 0.05, 0.3)]
    if kind == "funeral_app":
        return [("beep2", f("press", 0.0), 0.4), ("cash", f("press", 0.0) + 0.12, 0.65)] if g("press") is not None else [("sparkle", 0.6, 0.2)]
    if kind == "gold_litter":
        return [("step_gravel", 0.16 + 0.33 * i, 0.26) for i in range(6)]
    if kind == "big_pyramid":
        out = [("boing", max(0.0, f("kick", 0.0)), 0.3), ("crash", max(0.0, f("kick", 0.0)) + 0.02, 0.75), ("quake", max(0.0, f("kick", 0.0)) + 0.3, 0.4)] if g("kick") is not None else []
        shut = [(float(p[0]), float(q[0])) for p, q in zip(g("open"), g("open")[1:]) if q[1] < p[1]] if isinstance(g("open"), list) else []
        return out + ([("clunk", f("hang", 0.0) + 0.05, 0.6)] if g("hang") is not None else []) + [x for a, b in shut for x in (("scrape", max(0.0, a), 0.6, b), ("thud", b, 0.75))]
    if kind == "tomb_wall":
        return [] if g("dark") else [("fire", 0.0, 0.16, None)]
    if kind == "stone_door":
        r = g("shut"); return [("scrape", max(0.0, float(r[0][0])), 0.6, float(r[-1][0])), ("door_big", float(r[-1][0]), 0.8), ("quake", float(r[-1][0]) + 0.02, 0.3)] if isinstance(r, list) else []
    if kind == "chapel_doors":
        r = grows("open"); return [x for t in r[:1] for x in (("door_big", max(0.0, t - 0.4), 0.7), ("creak", max(0.0, t - 0.4), 0.3), ("bells", max(0.0, t - 0.15), 0.34))]
    if kind == "wrist_watch":
        return [("tick", 0.3, 0.5, None)]
    if kind == "dark_eyes":
        return [("pop", x, 0.3) for x in (0.35, 0.95, 1.1)]
    if kind == "black_out":
        return []
    # las seis pruebas del 30-12-2026 (Pieces33.ts)
    if kind == "thermo_big":
        return [("beep2", f("at", 0.0), 0.7)] if g("at") is not None else []
    if kind == "wall_prints":
        return [("pop", f("at", 0.0) + 0.12 * i, 0.4) for i in range(5)]
    if kind == "sweater_pile":
        return [("flop", max(0.0, t) + 0.12 * i, 0.4) for t in grows("n")[:1] for i in range(8)]
    if kind == "long_beard":
        return [("stretch", max(0.0, t), 0.5) for t in grows("len")[:1]]
    if kind == "poll_phone":
        return [("pop", f("at", 0.0) + 0.12 * i, 0.5) for i in range(4)] + [("wrong", f("at", 0.0) + 0.7, 0.4)]
    if kind == "vote_hall":
        return [("ding", max(0.0, t), 0.3) for t in grows("n")] or ([("gavel", 0.25, 0.6)] if g("desk") is None else [])
    if kind == "pass_screen":
        out = [("typing", max(0.0, f("type", 0.0)), 0.5)] if f("type", 0.0) >= 0 else []; return out + ([("ding" if g("ok") else "wrong", f("at", 0.0), 0.65)] if g("at") is not None else [])
    if kind == "pass_flip":
        return [("typing", 0.0, 0.5), ("ding", f("at", 0.6), 0.65), ("wrong", f("at2", 1.2), 0.75)]
    if kind == "cat_loaf":
        return [("purr", 0.0, 0.3, None)] + [("meow", max(0.0, t) + 0.1, 0.5) for t in grows("up")[:1]]
    if kind == "room_fire":
        return [("flame", 0.05, 0.4), ("fire", 0.0, 0.35, None)] if float(g("w") or 2) > 1 else []
    if kind == "bag_one":
        return [("crumple", 0.1, 0.25)] if g("face") else []
    if kind == "bag_cabinet":
        return [("creak", max(0.0, t), 0.45) for t in grows("open")[:1]] + [("crumple", max(0.0, t), 0.4) for t in grows("bulge")]
    if kind == "bag_chain":
        return [("crumple", max(0.0, t), 0.5) for t in grows("n")] or [("crumple", 0.05, 0.4)]
    if kind == "bag_world":
        return [("paper", 0.0, 0.16, None)]
    if kind == "good_bag":
        return [("sparkle", 0.1, 0.45)]
    if kind == "suspect_wall":
        return []
    if kind == "safe_big":
        return [("clunk", max(0.0, float(q[0])), 0.6) for p, q in zip(g("shut") or [], (g("shut") or [])[1:]) if q[1] < p[1]] if isinstance(g("shut"), list) else []
    if kind == "glow_door":
        return [("sparkle", 0.1, 0.5), ("bells", 0.15, 0.3)]
    # las seis pruebas del 31-12-2026 (Pieces35.ts)
    if kind == "door_in":
        ks = [max(0.0, float(t)) for t in (g("knock") or []) if isinstance(t, (int, float)) and -0.2 < t < 60]; op = grows("open")
        return [("knock", t, 0.6) for t in ks] + [("creak", max(0.0, t), 0.3) for t in op[:1]] + [("whoosh", max(0.0, t), 0.3) for t in grows("note")[:1]]
    # Nochevieja (31-12-2026, Pieces36.ts)
    if kind == "tv_show":
        out = []
        for i, row in enumerate(g("say") or []):
            t, name = row[0], (row[1] or [""])[0]
            if isinstance(t, (int, float)) and -0.2 < t < 60:
                out += [("tv_off", max(0.0, float(t)), 0.7)] if name == "OFF" else [("tv_on", max(0.0, float(t)), 0.5), ("thud", max(0.0, float(t)) + 0.04, 0.45)]
        return out
    if kind == "goat":
        if g("gold"):
            return [("sparkle", 0.1, 0.4)]
        return [("sheep", max(0.0, f("shake", 0.25)) if g("shake") is not None else 0.25, 0.5), ("bells", 0.1, 0.16)]
    if kind == "ship_box":
        return ([("flop", max(0.0, t), 0.55) for t in grows("open")[:1]] or ([("flop", 0.12, 0.35)] if isinstance(g("open"), list) else [])) + ([("thud", 0.1, 0.35), ("thud", 0.55, 0.3)] if g("hop") else [])
    if kind == "list_paper":
        return [("scribble", max(0.0, float(r[0])), 0.4) for r in (g("items") or []) if isinstance(r[0], (int, float)) and -0.2 < r[0] < 60] or [("crumple", 0.05, 0.3)]
    if kind == "under_bed":
        return [x for t in (g("boom") or []) if isinstance(t, (int, float)) and -0.2 < t < 60 for x in (("quake", max(0.0, float(t)), 0.7), ("creak", max(0.0, float(t)) + 0.1, 0.3))]
    if kind == "year_line":
        return [("zap", 0.05, 0.22)]
    if kind == "rocket_up":
        return [("quake", 0.0, 0.8), ("flame", 0.0, 0.7), ("crash", 0.05, 0.4)]
    if kind == "couch_pal":
        return [("boing", 0.15, 0.3)] if g("kid") else [("creak", 0.1, 0.25)]
    if kind == "bucket_pour":
        return [("splash", max(0.0, f("at", 0.0)) + 0.15, 0.7)]
    if kind == "fare_app":
        return [x for r in (g("fares") or [])[1:] if isinstance(r[0], (int, float)) for x in (("ding", max(0.0, float(r[0])), 0.5), ("wrong", max(0.0, float(r[0])) + 0.1, 0.4))] or [("pop", 0.1, 0.4)]
    if kind == "shower_box":
        return [("scrape", 0.0, 0.3), ("splash", 0.1, 0.25)]
    if kind == "pizza_perp":
        return [("clink", 0.05, 0.45), ("clink", 0.45, 0.35)]
    if kind == "food_fight":
        return [x for i in range(5) for x in (("whoosh", 0.1 + 0.33 * i, 0.3), ("flop", 0.24 + 0.33 * i, 0.4))]
    if kind == "fire_window":
        return [("quake", 0.15, 0.22), ("pop", 0.2, 0.4), ("pop", 0.75, 0.4), ("pop", 1.25, 0.35)]
    if kind == "good_sticker":
        return [("sparkle", 0.05, 0.3)]
    if kind == "dog_bunker":
        return [("crunch", 0.2, 0.25)]
    if kind == "big_stamp":
        return [("thud", max(0.0, f("at", 0.0)) + 0.1, 0.8)]
    if kind == "no_monday":
        return [("scratch", max(0.0, f("at", 0.0)) + 0.12 * i, 0.4) for i in range(4)]
    if kind == "box_wall":
        return [("rattle", 0.0, 0.25, None)]
    if kind == "photo_frame":
        return [("clunk", 0.0, 0.5)]
    if kind == "bear_pal":
        return [("thud", 0.1, 0.5)]
    if kind == "rope_line":
        return [("flop", 0.1, 0.3)]
    if kind == "barricade":
        return [("thud", max(0.0, float(t)), 0.8) for t in (g("at") or []) if isinstance(t, (int, float)) and -0.2 < t < 60]
    if kind == "pan_fall":
        t0 = max(0.0, f("at", 0.0)); return [("clatter", t0 + 0.6 + 0.16 * i, 0.55) for i in range(min(9, int(f("n", 9))))]
    if kind == "squeaky_toy":
        return [("squeak", max(0.0, f("at", 0.0)), 0.8)]
    if kind == "lone_hanger":
        return [("rattle", 0.05, 0.25, None)]
    if kind == "forklift":
        return [("beep2", 0.1, 0.34), ("beep2", 0.75, 0.3)]
    if kind == "god_paper":
        return [("scribble", 0.1, 0.4)]
    # vídeos de ex, borracho y fumado (30-12-2026, Pieces34.ts)
    if kind == "avo_bin":
        t0 = max(0.0, f("shake", 0.0)); return [] if g("shake") is None else [("flop", t0 + 0.13 * i, 0.42) for i in range(min(14, 3 + int(f("T", 1.0) / 0.13)))]
    if kind == "pea_freezer":
        return [("static", 0.0, 0.05, None)]
    if kind == "grocery_cart":
        return [("roll_cart", 0.0, 0.3, None)]
    if kind == "cereal_box":
        return [("pop", 0.05, 0.45), ("sparkle", 0.2, 0.4)]
    if kind == "dog_tag":
        return [("ding", 0.05, 0.3), ("clink", 0.12, 0.3)]
    if kind == "wedding_cake":
        return [("bells", 0.05, 0.3)]
    if kind == "rocker":
        return [("creak", 0.4, 0.14), ("creak", 1.5, 0.12)]
    if kind == "shop_app":
        return [x for t in (g("press") or []) if isinstance(t, (int, float)) and t >= 0 for x in (("pop", float(t), 0.5), ("cash", float(t) + 0.08, 0.42))]
    if kind == "duck_sea":
        return [("squeak", max(0.0, t) + 0.13 * i, 0.36) for t in grows("rise")[:1] for i in range(9)] or [("squeak", 0.3, 0.3), ("squeak", 1.0, 0.24)]
    if kind == "couch_horse":
        return [("typing", 0.1, 0.35)] + ([("hic", 0.7, 0.55), ("snort", 1.6, 0.4)] if g("drunk") else [])
    if kind == "photo_post":
        return [("pop", max(0.0, f("like", 0.0)), 0.6), ("ding", max(0.0, f("like", 0.0)) + 0.06, 0.45)] if f("like", -9.0) > -1 else []
    if kind == "truck_feed":
        return [("rattle", max(0.0, f("run", 0.0)), 0.4, f("run", 0.0) + f("T", 1.6)), ("ding", f("run", 0.0) + f("T", 1.6), 0.4)] if f("run", 0.0) > -1 else []
    if kind == "white_board":
        return [("scribble", max(0.0, float(t)), 0.4) for t in (g("t") or []) if isinstance(t, (int, float)) and 0 <= t < 60]
    if kind == "thumb_xray":
        return ([("zap", f("on", 0.0), 0.3)] if -1 < f("on", -9.0) < 60 else []) + ([("thud", f("label", 99.0), 0.6)] if f("label", 99.0) < 60 else [])
    if kind == "heart_button":
        return [("clunk", max(0.0, f("press", 0.0)), 0.8), ("quake", max(0.0, f("press", 0.0)) + 0.05, 0.4)] if g("press") is not None else []
    if kind == "typing_screen":
        m = g("msg"); return [("ding", max(0.0, float(m.get("t", 0))), 0.6)] if m else [("typing", 0.2, 0.3)]
    if kind == "big_binder":
        return [("thud", max(0.0, f("drop", 0.0)), 0.8), ("clatter", max(0.0, f("drop", 0.0)) + 0.05, 0.4)] if g("drop") is not None else []
    if kind == "dumb_chart":
        return [("scribble", 0.05, 0.4)]
    if kind == "sock_bag":
        return [("crumple", 0.05, 0.4), ("fly", 0.3, 0.2)]
    if kind == "mop_bucket":
        return [("splash", 0.3, 0.3), ("splash", 1.1, 0.26)]
    if kind == "dm_phone":
        out = []
        for m in (g("msgs") or []):
            t = m.get("t", 0)
            if isinstance(t, (int, float)) and t >= 0:
                out += [("pop", float(t), 0.4)] if m.get("me") else [("ding", float(t), 0.4)]
        return out + ([("power_down", f("gone", 0.0), 0.5)] if g("gone") is not None else []) + ([("beep2", 0.1, 0.34)] if g("big") else [])
    if kind == "dog_phone":
        return [("typing", 0.15, 0.5)]
    if kind == "bone_bit":
        return [("crunch", 0.05 + 0.24 * i, 0.4) for i in range(max(1, int((f("stop", 0.9) - 0.05) / 0.24)))] if g("chew") else []
    if kind == "bed_top":
        return []
    if kind == "phone_guest":
        return [("beep2", 0.3, 0.3)]
    if kind == "jewel_box":
        return [("lid", 0.05, 0.4), ("sparkle", 0.2, 0.6)]
    if kind == "gator_crate":
        at = float(g("at", 0.6)); return [("rattle", 0.0, 0.26, at), ("wood_crash", at, 0.6), ("splash", at + 0.35, 0.5), ("splash", at + 0.62, 0.5)]
    if kind == "row_boat":
        return [] if g("still") else [("water", 0.0, 0.16, None), ("creak", 0.3, 0.14), ("creak", 1.0, 0.14)]
    if kind == "cam_word":
        at = float(g("at", 0.0)); return [("pop", at, 0.45), ("thud", at + 0.03, 0.4)]
    if kind == "wave_words":
        if not g("jag"):
            return [("whoosh", max(0.0, float(g("at", 0.0))), 0.2)]
        at = float(g("at", 0.0)); return [(("clang", "clink", "clatter")[i % 3], at + i * float(g("step", 0.17)), (0.42, 0.34, 0.3)[i % 3]) for i in range(min(5, len(str(g("text", "")))))]
    if kind == "spook_tv":
        off = float(g("off", 1.5)); return [("jingle", 0.0, 0.3), ("beep2", max(0.0, off - 0.9), 0.14), ("beep2", max(0.0, off - 0.6), 0.16), ("tv_off", off, 0.55), ("whoosh", off + 0.28, 0.24)]
    if kind == "frost":
        return [("creak", 0.05, 0.18), ("clink", 0.28, 0.24), ("clink", 0.5, 0.18), ("glass", 0.9, 0.12)] if g("rime") else []
    if kind == "polter":
        return [("rattle", 0.0, 0.1, None), ("clink", 0.5, 0.2), ("whoosh", 1.2, 0.12), ("clink", 1.9, 0.18), ("clink", 3.1, 0.16)]
    if kind == "lease_page":
        return [("paper", 0.0, 0.26, 0.3), ("scribble", float(g("at", 0.35)), 0.46)]
    if kind == "burst_door" and "shut" in o:   # la cierran
        at = float(o["shut"]); return [("creak", max(0.0, at - 0.1), 0.24), ("slam", at + 0.33, 0.55)]
    if kind == "burst_door":
        at = float(g("at", 0.7)); return [("wood_crash", at, 0.75), ("slam", at + 0.03, 0.5), ("creak", at + 0.42, 0.26)]
    if kind == "float_bed":
        return [("creak", 0.1, 0.2), ("clink", 0.34, 0.14), ("clink", 1.1, 0.12)]
    if kind == "dish_magic":
        return [("water", 0.0, 0.14, None)] + [("clink", 0.2 + 0.35 * i, 0.2) for i in range(6)]
    return []


CROWD_SOUND = {"cheer": ("cheer", 0.2), "chant": ("cheer", 0.2), "lift": ("cheer", 0.2), "dance": ("cheer", 0.1), "laugh": ("crowd_laugh", 0.2), "panic": ("screams", 0.16),
               "flee": ("screams", 0.18), "cry": ("sobs", 0.2)}


@functools.lru_cache(maxsize=1)
def _places() -> dict:
    return {p["name"]: p.get("props") or [] for p in json.loads(PLACES_FILE.read_text(encoding="utf-8"))["places"]}


# Lo que solo suena al LLEGAR (se cierra la reja, se abre la ventana, salta la tapa): si el plano anterior ya lo enseñaba, está puesto y calla.
ENTER = {"cell_bars", "home_window", "order_can", "letter_card", "open_fridge", "news_desk"}


def kinds_in(bg: str) -> set[str]:
    return {str(pr[0]) for pr in _places().get(bg[5:] if bg.startswith("toon_") else bg, [])}


DIG_S, DIG_IN, DIG_UP = 1.25, 0.16, 0.55     # = Tools.ts (spade): vuelta, clava, lanza
MARK = re.compile(r"^m(\d)([+-][\d.]+)?$")     # = Beat.when


def timed(o, marks: list[float] | None):
    """Las opciones de una pieza con las palabras («m0», «m1+0.2») cambiadas por su segundo (= Beat.when)."""
    if isinstance(o, dict):
        return {k: timed(v, marks) for k, v in o.items()}
    if isinstance(o, list):
        return [timed(v, marks) for v in o]
    m = MARK.match(o) if isinstance(o, str) else None
    if not m:
        return o
    i = int(m.group(1)); return (marks[i] if marks and i < len(marks) else 0.4 + 1.1 * i) + float(m.group(2) or 0)


def _actors(props: list, dur: float, out: list[Cue]) -> list[Cue]:
    """Lo que hace la gente que va puesta en el sitio (`actor`): los que cavan, los que gritan de alegría y a quien se le ponen ojos de dólar. Como mucho dos palas: ocho a la vez son ruido."""
    A = [(pr, pr[4] if len(pr) > 4 and isinstance(pr[4], dict) else {}) for pr in props if str(pr[0]) == "actor"]; got: list[Cue] = []
    for n, (_, o) in enumerate([q for q in A if q[1].get("pose") == "use" and q[1].get("prop") == "spade"][:2]):
        T = DIG_S / float(o.get("rate", 1.0)); t = -float(o.get("ph", 0.0)) * T   # el mismo reloj que su pala y su tierra (KitSets.actor)
        while t < dur:
            got += [(nm, round(t + u * T, 3), gn) for nm, u, gn in (("crunch", DIG_IN, 0.34 - 0.1 * n), ("whoosh", DIG_UP, 0.13)) if 0.0 <= t + u * T < dur - 0.05]; t += T
    if sum(1 for _, o in A if o.get("pose") == "cheer") >= 3 and not any(c[0] == "cheer" for c in out):
        got.append(("cheer", 0.0, 0.26, None))
    for _, o in A[:3]:   # la cremallera que se atasca (gesto `zip`, = Gestures.zipAt): tres tirones y se escurre, cada 1,5 s
        for j, st in enumerate(o.get("seq") or []):
            if st.get("pose") == "zip":
                t0 = float(st.get("t") or 0.0); got += [("zipper", round(t0 + 0.02 + 0.375 * i, 3), 0.34 if i % 4 < 3 else 0.2) for i in range(int(max(0.0, dur - t0) / 0.375) + 1) if t0 + 0.02 + 0.375 * i < dur - 0.1]
    money = [float(st.get("t", 0.0)) for _, o in A for st in (o.get("seq") or []) if st.get("take") == "money_eyes"] + [0.05 for _, o in A if o.get("take") == "money_eyes"]
    return got + ([("cash", min(money), 0.42)] if money else [])


def _gone(props: list) -> dict | None:
    """El mundo que pasa por detrás de quien corre en el sitio (`run_world`), si se mueve."""
    return next((o for o in ((pr[4] if len(pr) > 4 and isinstance(pr[4], dict) else {}) for pr in props if str(pr[0]) == "run_world") if float(o.get("v", 6))), None)


def _walks(props: list, inside: bool, dur: float, state: str | None = None) -> list[Cue]:
    """LOS PASOS DE QUIEN ANDA CON LA ACTUACIÓN ESCRITA (27-12-2026: en los planos puestos a mano entraban y salían en silencio). Cada pisada, cuando el pie toca (sfx.stroll_times). Como mucho dos personas a la vez.
    Quien corre delante de `run_world` pisa el suelo que pasa (31-12-2026)."""
    got: list[Cue] = []; people = 0; world = _gone(props)
    halt = float(world["stop"]) if world and world.get("stop") is not None else 1e9; v0 = float(world.get("v", 6)) if world else 0.0
    pace = lambda u: v0 * (u if u < halt else halt + 0.3 * (1 - math.exp(-(u - halt) / 0.3)))   # = runWorld
    for pr in props:
        seq = [q for q in (pr[4].get("seq") or [] if len(pr) > 4 and isinstance(pr[4], dict) else []) if isinstance(q, dict)]; spot = (float(pr[1]), float(pr[2])); mine: list[Cue] = []; before = 0.0
        for i, q in enumerate(seq):
            to, at, end = q.get("to") or spot, float(q.get("t") or 0.0), float(seq[i + 1].get("t") or 0.0) if i + 1 < len(seq) else None; far = math.hypot(to[0] - spot[0], to[1] - spot[1])
            pose = str(q.get("pose")); goes = [str(seq[j].get("pose")) in ("walk", "run") if 0 <= j < len(seq) else None for j in (i - 1, i + 1)]
            if pose in ("walk", "run"):
                who = pr[4].get("state") or (state if pr[4].get("who") == "hero" else None); mood = gait_mood({"mood": q.get("mood") or pr[4].get("mood") or "neutral", "state": q.get("state")}, who) if q.get("state") or who else str(q.get("mood") or "neutral"); loud = S.STEP_LOUD.get(S.STEP_AS.get(mood, mood), 1.0) * (0.5 if float(to[1]) < -2.5 else 1.0)
                gap = end - at if end is not None else None; span = max(0.05, min(float(q.get("T") or gap or 1.0), gap or 99.0)); long = gap if gap is not None else dur - at; stops = min(dur - 0.04, (end if end is not None else dur) + 0.05)   # el paso acaba cuando empieza el siguiente (= KitSets.spanOf)
                way = (far, span, pose, mood, goes[0] is False, not goes[1]); K = S.STEP_K[pose]
                if far > 0.05 and not world:
                    T = S.stroll_times(*way, before); before += S.stroll_far(*way)
                else:   # sin moverse del sitio (marca el paso, o el mundo pasa por debajo) y, si además se mueve, las dos cosas
                    slow = 2.9 if pose == "run" else 1.1; own = lambda t: S.stroll_at(far, span, t, pose, way[4], way[5]) if far > 0.05 else 0.0; ground = (lambda t: pace(at + t) - pace(at)) if world else (lambda t: t * slow)
                    g = S.stroll_k(max(0.3, (ground(0.01) / 0.01 if world else slow) + (far / span if far > 0.05 else 0.0)), pose, mood); T = []; was = S.STEP_PH + before * K
                    for n in range(1, int(max(0.0, long) * 200) + 1):
                        now = S.STEP_PH + (before + (own(n / 200) + ground(n / 200)) * g) * K; a, b = was / math.pi - 0.5, now / math.pi - 0.5
                        if math.floor(b) > math.floor(a): T.append((n - (b - math.floor(b)) / max(1e-9, b - a)) / 200)
                        was = now
                    before += (own(long) + ground(long)) * g
                mine += [(("step_grass" if world.get("road") is False else "step_gravel") if world else STEPS[inside][i % 2], round(at + t, 3), (0.2 if world else 0.10 if pose == "walk" else 0.13) * loud * (0.6 if world and people else 1.0)) for t in T if 0.0 <= at + t < stops]
            else:
                before = 0.0
            spot = (float(to[0]), float(to[1]))
        if mine and people < 2:
            got += mine; people += 1
    return got


def beat_cues(b: dict, bg: str, dur: float, before: str = "", state: str | None = None) -> list[Cue]:
    """Todo lo que suena en un beat: sus piezas, su gente, los gestos nuevos y lo que pida el guion (`snd`). `before` = sitio del plano anterior."""
    out: list[Cue] = []; was = kinds_in(before) if before else set()
    if not b.get("mute_set"):
        seen: set[str] = set()
        props = timed(_places().get(bg[5:] if bg.startswith("toon_") else bg, []), b.get("marks_at"))
        for pr in props:
            kind, o = str(pr[0]), (pr[4] if len(pr) > 4 and isinstance(pr[4], dict) else {})
            if kind in seen and kind in ("crab", "bag_belt", "suitcase", "home_window", "speaker_stack", "water", "scroller", "cat_push"):
                continue
            seen.add(kind)
            if kind == "run_world" and any(isinstance(q, dict) and str(q.get("pose")) == "run" for r in props if str(r[0]) == "actor" and len(r) > 4 and isinstance(r[4], dict) for q in (r[4].get("seq") or [])):
                continue   # las pisadas, las de los que corren (_walks)
            if kind not in ENTER or kind not in was:
                out += cues(kind, o, dur)
        out += _actors(props, dur, out)
        if any(len(pr) > 4 and isinstance(pr[4], dict) and pr[4].get("seq") for pr in props):
            from .validate import _toon_base, indoor_sets
            out += _walks(props, _toon_base(bg) in indoor_sets(), dur, state)
    act = str(b.get("crowd") or "").partition(":")[0]
    if act == "stare":
        out.append(("gasp", 0.04, 0.26))
    elif act == "clap":
        out.append(("cheer", 0.0, 0.14, None))
    elif act in CROWD_SOUND:
        out.append((CROWD_SOUND[act][0], 0.0, CROWD_SOUND[act][1], None))
    g = b.get("graphic")
    for m in [x for x in (g if isinstance(g, list) else [g]) if isinstance(x, dict) and x.get("type") == "mascot"][:2]:
        pose = m.get("pose")
        if pose == "hammer" and not any(c[0] == "hammer" for c in out):
            out += [("hammer", (n + HAMMER_HIT) / HAMMER_HZ, 0.42) for n in range(8)]
        elif pose == "work" and not any(c[0] == "paper" for c in out):
            out += [("clatter", 0.1, 0.14)]
        elif pose == "sprinkle":
            out += [("salt", 0.24 + 2 * math.pi / SALT_W * n, 0.26) for n in range(9)]
        elif pose == "finger_pull":
            pass   # la puerta ya suena
        if m.get("prop") == "plate_tower":   # cada plato que cae en la pila (= Props28.PLATES)
            out += [("clink", PLATES["at"] + PLATES["step"] * i, 0.24 + 0.02 * i) for i in range(PLATES["n"] - PLATES["first"])]
        bl = m.get("belly")
        if isinstance(bl, list) and bl[1] > bl[0]:   # la tripa que se llena: goma que se estira y un «boing» al acabar
            out += [("stretch", 0.12, 0.2), ("boing", 0.12 + (float(bl[2]) if len(bl) > 2 else 1.2), 0.16)]
        if m.get("take") == "fire_ears":
            out += [("flame", 0.0, 0.5), ("fire", 0.1, 0.24, None)]
    cn = b.get("count")
    if cn:   # la cuenta: un golpecito por número (mismos tiempos que `countAt` en InfoScene.tsx)
        n = abs(cn[1] - cn[0]) + 1; step = max(0.07, (dur - 0.3) / n); out += [("pop", round(0.08 + i * step, 3), 0.2 if i < n - 1 else 0.36) for i in range(n)]
    for q in b.get("snd") or []:
        name, at = str(q[0]), float(q[1]) if len(q) > 1 else 0.0; gain = float(q[2]) if len(q) > 2 else (0.25 if name in LOOP else 0.4)
        out.append((name, at, gain, float(q[3]) if len(q) > 3 and q[3] is not None else None) if name in LOOP else (name, at, gain))
    return out


def last_bg(scene: dict) -> str:
    v = scene.get("visual") or {}; beats = v.get("beats") or []
    return str((beats[-1].get("bg") if beats else None) or v.get("bg") or "")


def place(buf: np.ndarray, scene: dict, si: int, fps: int, before: str = "") -> list[tuple[float, str]]:
    """Pone los sonidos del sitio en una escena 3D (`before` = sitio con el que acabó la anterior). Devuelve [(segundo, sonido)] para las pruebas."""
    v = scene.get("visual") or {}; beats = v.get("beats") or []; start, total = scene["start"] / fps, scene["frames"] / fps; done: list[tuple[float, str]] = []
    spans = []
    for k, b in enumerate(beats):
        a = float(b.get("at", 0.0)); z = float(beats[k + 1].get("at", 0.0)) if k + 1 < len(beats) else total; bg = str(b.get("bg") or v.get("bg") or "")
        spans.append((a, z, beat_cues(b, bg, z - a, before, scene.get("buzz")) if bg.startswith("toon_") and z - a >= 0.2 else [])); before = bg
    for k, (a, z, cs) in enumerate(spans):
        prev = {c[0] for c in spans[k - 1][2] if len(c) > 3 and c[3] is None} if k else set(); nxt = {c[0] for c in spans[k + 1][2] if len(c) > 3 and c[3] is None} if k + 1 < len(spans) else set()
        for n, c in enumerate(cs):
            name, t0, gain = c[0], float(c[1]), float(c[2]); at = a + t0; seed = 8300 + si * 61 + k * 11 + n
            if at >= z - 0.04:
                continue
            if name in LOOP:
                end = z if len(c) < 4 or c[3] is None else min(z, a + float(c[3])); dur = end - at
                if dur < 0.12:
                    continue
                full = len(c) > 3 and c[3] is None; tail = 0.0 if full and name in nxt else 0.1
                x = LOOP[name](seed, dur + tail)
                if dur >= 0.8:                       # los golpes de voz cortos (un grito, un «oh») sí pueden asomar
                    gain = bed_gain(name, x, gain, sum(q[0] in LOOP for q in cs))
                x = _edges(x, 0.004 if full and name in prev else 0.07, 0.004 if full and name in nxt else 0.16)
            else:
                x = HIT[name](seed)
                room = z - at + 0.3   # un golpe no se mete en el plano siguiente más que la cola
                if len(x) > room * SR:
                    x = _edges(x[: int(room * SR)], 0.001, 0.25)
            S._place(buf, x, start + at, gain, 0.0 if name in LOOP else 0.12 * math.sin(seed)); done.append((round(start + at, 2), name))
    return done
