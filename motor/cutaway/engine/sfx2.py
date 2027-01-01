"""Biblioteca de sonidos ampliada (procedural, numpy) y sonidos explícitos por escena.

- `visual.sounds: [{"type": "stall_warning", "start": 1.2, "end": 4, "gain": 1}]` para lo que no se ve
  (alarmas de cabina, radio, latido, reloj, bocinas, sirenas, motores que se paran…).
- Sonidos automáticos por animación: vehículos que se parten o se abren, barcos que escoran, compartimentos
  que se inundan, consolas de radar, relojes en pantalla, latido, personas andando o corriendo, aviones que pasan.
Nada de voces ni grabaciones reales: sólo sonido sintetizado (sin audio de torre/CVR inventado).
"""
from __future__ import annotations

import math

import numpy as np

from cutaway.engine import sfx as S
from cutaway.engine import zzfx as Z

SR = S.SR


def _t(n):
    return np.arange(n) / SR


def _n(sec):
    return max(1, int(sec * SR))


# ----------------------------------------------------------------- cabina y alarmas
def stall_warning(dur, seed):
    """Vibrador de palanca (stick shaker): traqueteo grave a ~25 Hz."""
    n = _n(dur); t = _t(n)
    rattle = (np.sin(2 * np.pi * 25 * t) > 0.2).astype(float) * S._band(n, 60, 900, seed)
    return rattle * 0.9


def master_caution(dur, seed):
    """Campanilla de aviso repetida (dos tonos)."""
    n = _n(dur); t = _t(n); out = np.zeros(n)
    for k in range(int(dur / 1.2) + 1):
        i = int(k * 1.2 * SR); m = min(_n(0.5), n - i)
        if m <= 0: break
        tt = _t(m)
        out[i:i + m] += (np.sin(2 * np.pi * 1320 * tt) + 0.6 * np.sin(2 * np.pi * 990 * tt)) * np.exp(-tt * 7)
    return out * 0.45


def cockpit_alarm(dur, seed):
    """Pitido continuo intermitente (aviso de cabina genérico)."""
    n = _n(dur); t = _t(n)
    return np.sin(2 * np.pi * 1000 * t) * (np.sin(2 * np.pi * 3 * t) > 0) * 0.35


def klaxon(dur, seed):
    """Alarma de inmersión / evacuación ("aooga")."""
    n = _n(dur); t = _t(n); per = 1.4; ph = (t % per) / per
    f = 220 + 260 * np.clip(ph / 0.55, 0, 1)
    tone = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * (ph < 0.7)
    return S._lp(tone, 2500) * 0.35


def siren(dur, seed):
    n = _n(dur); t = _t(n)
    f = 700 + 400 * np.sin(2 * np.pi * 0.35 * t)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.35


def car_alarm(dur, seed):
    """Alarma de coche de dibujos (23-12-2026): «wee-oo» de dos tonos y barrido que sube, en bucle."""
    n = _n(dur); t = _t(n); ph = (t % 1.2) / 1.2
    f = np.where(ph < 0.5, 900 + 900 * (ph / 0.5), np.where((t * 6).astype(int) % 2 == 0, 1150.0, 1450.0))
    w = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * 0.6 + np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.4
    return S._lp(w, 4200) * 0.22


def chirp(dur, seed):
    """Pitido de detector de humo sin pila (24-12-2026): un «chip» agudo y seco de 3,1 kHz con su eco corto."""
    n = _n(dur); t = _t(n); env = np.where(t < 0.09, 1.0, np.exp(-(t - 0.09) * 60))
    w = (np.sin(2 * np.pi * 3100 * t) + 0.35 * np.sin(2 * np.pi * 6200 * t)) * env
    k = int(0.11 * SR); e = np.zeros_like(w)
    if k < n:
        e[k:] = w[:-k] * 0.16
    return (w + e) * 0.32


def alarm_bell(dur, seed):
    n = _n(dur); t = _t(n)
    ring = np.sin(2 * np.pi * 2400 * t) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 18 * t)))
    return S._lp(ring, 5000) * 0.25


def beeps(dur, seed):
    """Radar / consola: blips cortos espaciados."""
    n = _n(dur); out = np.zeros(n)
    for k in range(int(dur / 1.6) + 1):
        i = int((k * 1.6 + 0.2) * SR); m = min(_n(0.09), n - i)
        if m <= 0: break
        out[i:i + m] += np.sin(2 * np.pi * 1760 * _t(m)) * np.exp(-_t(m) * 30)
    return out * 0.5


# ----------------------------------------------------------------- máquinas
def engine_out(dur, seed):
    """Motor a reacción que se apaga: silbido que baja y se apaga."""
    n = _n(max(dur, 3.0)); t = _t(n); p = np.clip(t / (n / SR), 0, 1)
    f = 900 * (1 - p) ** 1.5 + 60
    whine = np.sin(2 * np.pi * np.cumsum(f) / SR) * (1 - p) ** 0.8
    return whine * 0.4 + S._band(n, 100, 2500, seed) * (1 - p) ** 1.2 * 0.5


def engine_start(dur, seed):
    return engine_out(dur, seed)[::-1].copy()


def sputter(dur, seed):
    """Motor de pistón que falla (petardeos irregulares)."""
    n = _n(dur); out = np.zeros(n); r = S._rng(seed); t = 0.0
    while t < dur - 0.1:
        i = int(t * SR); m = min(_n(0.06), n - i)
        out[i:i + m] += S._band(m, 60, 1500, int(r.integers(1e6))) * np.exp(-_t(m) * 40)
        t += r.choice([0.07, 0.07, 0.07, 0.3, 0.5])
    return out * 0.8


def flyby(seed, dur=3.0):
    n = _n(dur); t = _t(n); e = np.exp(-((t - dur / 2) ** 2) / 0.35)
    f = 500 * (1 + 0.25 * np.tanh(-(t - dur / 2) * 3))
    return (S._band(n, 150, 5000, seed, tilt=-0.4) * 0.8 + np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.2) * e


def ship_horn(dur, seed):
    n = _n(dur); t = _t(n); e = np.clip(t / 0.15, 0, 1) * np.clip((dur - t) / 0.4, 0, 1)
    return sum(np.sin(2 * np.pi * 73 * k * t) / k for k in (1, 2, 3, 4, 5)) * e * 0.3


def train_horn(dur, seed):
    n = _n(dur); t = _t(n); e = np.clip(t / 0.08, 0, 1) * np.clip((dur - t) / 0.2, 0, 1)
    return S._lp(sum(np.sign(np.sin(2 * np.pi * f * t)) for f in (311, 370, 466)) / 3, 3000) * e * 0.35


def bell(dur, seed):
    n = _n(dur); out = np.zeros(n)
    for k in range(int(dur / 1.0) + 1):
        i = int(k * SR); m = min(_n(1.0), n - i)
        if m <= 0: break
        tt = _t(m); out[i:i + m] += sum(np.sin(2 * np.pi * f * tt) * a for f, a in ((880, 1), (1356, .5), (2200, .25))) * np.exp(-tt * 4)
    return out * 0.3


# ----------------------------------------------------------------- cuerpo y tensión
def heartbeat(dur, seed, bpm=70):
    n = _n(dur); out = np.zeros(n); per = 60 / bpm
    for k in range(int(dur / per) + 1):
        for off, a in ((0.0, 1.0), (0.22, 0.7)):
            i = int((k * per + off) * SR); m = min(_n(0.18), n - i)
            if m <= 0: continue
            tt = _t(m); out[i:i + m] += np.sin(2 * np.pi * 52 * tt) * np.exp(-tt * 22) * a
    return out


def clock_tick(dur, seed):
    n = _n(dur); out = np.zeros(n)
    for k in range(int(dur) + 1):
        i = int(k * SR); m = min(_n(0.03), n - i)
        if m <= 0: break
        out[i:i + m] += S._band(m, 2000, 9000, seed + k) * np.exp(-_t(m) * 200) * (1 if k % 2 else 0.7)
    return out * 0.7


def breathing(dur, seed):
    """Respiración con regulador (buzo/astronauta): inspiración siseante y espiración con burbujas."""
    n = _n(dur); out = np.zeros(n); per = 4.0
    for k in range(int(dur / per) + 1):
        i = int(k * per * SR); m = min(_n(1.4), n - i)
        if m <= 0: break
        out[i:i + m] += S.hiss(m, seed + k) * np.sin(np.linspace(0, np.pi, m)) * 0.5
        j = i + _n(2.0); m2 = min(_n(1.3), n - j)
        if m2 > 0:
            out[j:j + m2] += S.bubbles(m2, seed + k, rate=22)[:m2] * 0.6
    return out


def radio_static(dur, seed):
    n = _n(dur)
    base = S._band(n, 400, 3500, seed) * 0.35
    r = S._rng(seed); cr = np.zeros(n); idx = r.integers(0, n, size=int(dur * 30)); cr[idx] = r.uniform(-1, 1, len(idx))
    return base * S._lfo(n, 0.9, seed, 0.6) + S._lp(cr, 4000) * 2


# ----------------------------------------------------------------- materiales
def metal_creak(dur, seed):
    """Gemido de casco o estructura bajo tensión."""
    n = _n(dur); t = _t(n); r = S._rng(seed); out = np.zeros(n)
    for k in range(int(dur / 1.8) + 1):
        i = int((k * 1.8 + r.uniform(0, 0.8)) * SR); m = min(_n(r.uniform(0.8, 1.6)), n - i)
        if m <= 0: break
        tt = _t(m); f = r.uniform(60, 140) * (1 + 0.3 * np.sin(2 * np.pi * r.uniform(0.5, 2) * tt))
        out[i:i + m] += np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * np.sin(np.linspace(0, np.pi, m)) * 0.5
    return S._lp(out, 900) * 0.8


def metal_tear(seed, dur=1.6):
    n = _n(dur); t = _t(n)
    f = 1800 - 1200 * t / dur + 200 * np.sin(2 * np.pi * 13 * t)
    scr = np.sin(2 * np.pi * np.cumsum(f) / SR) * (0.5 + 0.5 * S._band(n, 5, 40, seed))
    return (scr * 0.4 + S._band(n, 200, 6000, seed + 1) * 0.5) * np.exp(-t * 1.6)


def glass_break(seed):
    n = _n(1.5); t = _t(n); out = S._band(n, 2500, 14000, seed) * np.exp(-t * 6) * 0.6
    r = S._rng(seed)
    for k in range(25):
        i = int(r.uniform(0.05, 1.1) * SR); m = min(_n(0.04), n - i)
        out[i:i + m] += np.sin(2 * np.pi * r.uniform(3000, 7000) * _t(m)) * np.exp(-_t(m) * 90) * r.uniform(0.2, 0.6)
    return out


def rushing_water(dur, seed):
    n = _n(dur)
    return S._band(n, 80, 5000, seed, tilt=-0.3) * S._lfo(n, 0.6, seed, 0.35)


def ice_groan(dur, seed):
    n = _n(dur); t = _t(n)
    f = 45 + 30 * np.sin(2 * np.pi * 0.3 * t)
    return S._lp(np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)), 600) * S._lfo(n, 0.4, seed, 0.8) * 0.4


def chime(seed):
    """Campanilla suave de revelación (rótulos, datos, mapa)."""
    n = _n(1.6); t = _t(n); r = S._rng(seed); f = r.choice([1046.5, 1174.7, 1318.5, 1568.0])
    return sum(np.sin(2 * np.pi * f * k * t) * a for k, a in ((1, 1), (2, .3), (3, .12))) * np.exp(-t * 3.2) * 0.5


def impact(seed):
    return S.hit(seed) * 1.2


def footsteps(dur, seed, rate=1.9, surface="ground"):
    n = _n(dur); out = np.zeros(n); r = S._rng(seed)
    lo, hi, dec = {"snow": (800, 7000, 25), "metal": (300, 5000, 18), "water": (300, 6000, 14)}.get(surface, (120, 3000, 45))
    k = 0
    while (k / rate) < dur - 0.1:
        i = int((k / rate + r.uniform(-0.02, 0.02)) * SR); m = min(_n(0.12), n - i)
        if 0 <= i and m > 0:
            out[i:i + m] += S._band(m, lo, hi, seed + k) * np.exp(-_t(m) * dec) * r.uniform(0.6, 1)
        k += 1
    return out * 0.6


# ----------------------------------------------------------------- registro de sonidos explícitos
SOUNDS = {
    # (función, ¿necesita duración?)
    "stall_warning": stall_warning, "master_caution": master_caution, "cockpit_alarm": cockpit_alarm, "klaxon": klaxon,
    "siren": siren, "chirp": chirp, "alarm_bell": alarm_bell, "beeps": beeps, "engine_out": engine_out, "engine_start": engine_start,
    "sputter": sputter, "ship_horn": ship_horn, "train_horn": train_horn, "bell": bell, "heartbeat": heartbeat,
    "clock_tick": clock_tick, "breathing": breathing, "radio_static": radio_static, "metal_creak": metal_creak,
    "rushing_water": rushing_water, "ice_groan": ice_groan,
    "rain": lambda d, s: S.rain(_n(d), s), "wind": lambda d, s: S.wind(_n(d), s, strong=True), "sea": lambda d, s: S.sea(_n(d), s),
    "fire": lambda d, s: S.fire(_n(d), s), "hiss": lambda d, s: S.hiss(_n(d), s), "geiger": lambda d, s: S.geiger(_n(d), s) * 0.5,
    "bubbles": lambda d, s: S.bubbles(_n(d), s), "underwater": lambda d, s: S.underwater(_n(d), s), "cave": lambda d, s: S.cave(_n(d), s),
    "rumble": lambda d, s: S.rumble_shake(d, s), "footsteps": lambda d, s: footsteps(d, s), "running": lambda d, s: footsteps(d, s, rate=3.0),
    "drill": lambda d, s: S.engine(_n(d), s, "drill_rig"), "helicopter": lambda d, s: S.engine(_n(d), s, "helicopter"),
    "jet_engine": lambda d, s: S.engine(_n(d), s, "airliner"), "ship_engine": lambda d, s: S.engine(_n(d), s, "ship"),
    "train": lambda d, s: S.engine(_n(d), s, "train"),
}
ONESHOTS = {
    "explosion": S.boom, "thunder": lambda s: S.thunder(s), "splash": S.splash, "crack": S.crack, "impact": impact,
    "metal_tear": metal_tear, "chime": chime, "glass_break": glass_break, "whoosh": lambda s: S.whoosh(s, 0.8), "flyby": flyby,
    "sonar": S.ping, "rubble": S.rubble, "roar": lambda s: S.roar(s, 3.0), "hit": S.hit, "pin": S.pin_drop,
}
ONESHOTS.update({k: (lambda s, k=k: Z.zzfx(Z.PRESETS[k], s)) for k in Z.PRESETS})   # ZzFX (MIT)
ONESHOTS["zzfx"] = lambda s: Z.zzfx(Z.PRESETS["warning_blip"], s)                    # sin params: un pitido
ALL = sorted(set(SOUNDS) | set(ONESHOTS))


def render_sound(name: str, dur: float, seed: int) -> np.ndarray:
    if name in SOUNDS:
        return SOUNDS[name](max(0.3, dur), seed)
    return ONESHOTS[name](seed)


_prev_kit: dict[int, str] = {}


TAKE_PREP, TAKE_STAY, TAKE_LEAST = 0.1, 1.0, 1.45   # = Keys.takeTimes


def take_back(long: float) -> float | None:
    """Segundo del plano en que los ojos o la mandíbula vuelven a su sitio; None si el plano es corto y el corte llega con ellos fuera."""
    return min(TAKE_PREP + TAKE_STAY, long - 0.4) if long >= TAKE_LEAST else None


def boing(seed: int = 0) -> np.ndarray:
    """Muelle de dibujos (vuelve a su forma tras aplastarse): seno con vibrato que baja, 0,45 s."""
    n = int(SR * 0.45); tt = np.arange(n) / SR
    f = 220 + 140 * np.exp(-tt * 6) * np.cos(tt * 70) + 60 * np.exp(-tt * 3)
    x = np.sin(2 * math.pi * np.cumsum(f) / SR) * np.exp(-tt * 5) * np.minimum(1, tt / 0.005)
    return (x * 0.5).astype(np.float32)


def record_scratch(seed: int = 0) -> np.ndarray:
    """Disco rayado del meme «ese soy yo» (19-12-2026): ruido filtrado con un barrido de tono adelante-atrás, 0,32 s."""
    rng = np.random.default_rng(seed); n = int(SR * 0.32); tt = np.arange(n) / SR
    f = 380 + 1500 * np.abs(np.sin(tt / 0.32 * math.pi * 1.5))
    ph = 2 * math.pi * np.cumsum(f) / SR
    x = np.sin(ph) * 0.5 + rng.standard_normal(n) * 0.35
    x = np.convolve(x, np.ones(6) / 6, mode="same")
    env = np.minimum(1, tt / 0.01) * np.exp(-tt * 5)
    return (x * env * 0.6).astype(np.float32)


def chiptune(mode: str, seed: int = 0) -> np.ndarray:
    """Sonido de marcador retro inventado (19-12-2026): arpegio de onda cuadrada que sube (level_up, extra_life, player1, combo),
    baja (game_over) o un «tin» de puntos (hud). Notas propias, ninguna melodía de juegos reales."""
    seqs = {"level_up": [60, 64, 67, 72, 76, 79, 84], "extra_life": [72, 76, 79, 84, 88], "player1": [55, 60, 64, 67, 72],
            "combo": [67, 71, 74, 79], "boss": [48, 49, 48, 49, 43], "game_over": [67, 63, 60, 55, 51, 48], "hud": [84, 91]}
    notes = seqs.get(mode, seqs["hud"]); step = 0.11 if mode != "game_over" else 0.19
    out = np.zeros(int(SR * (step * len(notes) + 0.25)), dtype=np.float32)
    for i, n in enumerate(notes):
        f = 440.0 * 2 ** ((n - 69) / 12); L = int(SR * (step * (2.2 if i == len(notes) - 1 else 1.0)))
        tt = np.arange(L) / SR; w = np.sign(np.sin(2 * math.pi * f * tt)) * 0.5 + 0.25 * np.sign(np.sin(2 * math.pi * f * 2 * tt + seed))
        env = np.minimum(1.0, tt / 0.004) * np.exp(-tt * (6 if i == len(notes) - 1 else 14))
        a0 = int(SR * step * i); seg = (w * env * 0.35).astype(np.float32); out[a0:a0 + len(seg)] += seg[: len(out) - a0]
    return out


def _fade(x: np.ndarray, sec=0.25) -> np.ndarray:
    m = min(len(x) // 2, _n(sec))
    if m > 1:
        x = x.copy(); x[:m] *= np.linspace(0, 1, m); x[-m:] *= np.linspace(1, 0, m)
    return x


def fart(seed: int, dur: float = 0.95) -> np.ndarray:
    """Pedorreta de dibujos (21-12-2026, vídeo de la discoteca): diente de sierra grave (~95 → 70 Hz) con aleteo rápido y ruido."""
    n = _n(dur); t = np.arange(n) / S.SR; r = S._rng(seed)
    f = 95 - 25 * t / dur + 6 * np.sin(2 * np.pi * 3.1 * t + r.uniform(0, 6))
    ph = 2 * np.pi * np.cumsum(f) / S.SR; saw = 2 * ((ph / (2 * np.pi)) % 1) - 1
    flutter = 0.55 + 0.45 * np.abs(np.sin(2 * np.pi * (28 + 9 * np.sin(2 * np.pi * 1.7 * t)) * t))
    x = S._lp(saw * flutter + 0.25 * S._band(n, 60, 600, seed), 900)
    x *= S._env(n, 0.02, dur * 0.8, 2.0)
    return x / (np.abs(x).max() + 1e-9)


def squelch(seed: int) -> np.ndarray:
    """Chof húmedo corto: ruido de banda media con caída rápida y un glup grave."""
    n = _n(0.35); t = np.arange(n) / S.SR
    x = S._band(n, 250, 2600, seed) * S._env(n, 0.005, 0.2, 5) + 0.6 * np.sin(2 * np.pi * (140 - 200 * t) * t) * S._env(n, 0.01, 0.15, 4)
    return x / (np.abs(x).max() + 1e-9)


def phone_buzz(dur: float, seed: int) -> np.ndarray:
    """El móvil que vibra en la mano: motor de ~175 Hz con sus armónicos (los que da el altavoz de un móvil) y el traqueteo contra la funda."""
    n = int(dur * S.SR)
    t = np.arange(n) / S.SR
    f = 175 * (1 + 0.012 * np.sin(2 * np.pi * 7 * t))
    ph = 2 * np.pi * np.cumsum(f) / S.SR
    x = np.sin(ph) + 0.7 * np.sin(2 * ph + 0.4) + 0.55 * np.sin(3 * ph + 1.1) + 0.35 * np.sin(5 * ph) + 0.2 * np.sin(7 * ph + 0.7)
    x += 0.35 * S._lp(np.random.default_rng(seed).normal(0, 1, n), 3200) * (np.sin(ph) > 0.3)
    env = np.minimum(1, t / 0.02) * np.minimum(1, (dur - t) / 0.05)
    return np.asarray(x * env / 2.6, dtype=np.float64)


def alarm_beep(seed: int) -> np.ndarray:
    """Un pitido de despertador digital, 80 ms."""
    n = int(0.08 * S.SR)
    t = np.arange(n) / S.SR
    x = np.sin(2 * np.pi * 1960 * t) + 0.45 * np.sin(2 * np.pi * 3920 * t) + 0.3 * np.sin(2 * np.pi * 980 * t)
    return np.asarray(x * np.minimum(1, t / 0.004) * np.minimum(1, (0.08 - t) / 0.012) / 1.7, dtype=np.float64)


def fly_buzz(dur: float, seed: int) -> np.ndarray:
    """Zumbido de moscas que van y vienen (tres a ~190–230 Hz con vibrato y volumen que se acerca y se aleja)."""
    n = _n(dur); t = np.arange(n) / S.SR; out = np.zeros(n); r = S._rng(seed)
    for j in range(3):
        f = 190 + 20 * j + 14 * np.sin(2 * np.pi * (5 + j) * t + r.uniform(0, 6))
        ph = 2 * np.pi * np.cumsum(f) / S.SR
        out += (2 * ((ph / (2 * np.pi)) % 1) - 1) * (0.35 + 0.65 * S._lfo(n, 0.6 + 0.2 * j, seed + j, 0.9))
    x = S._lp(out, 2400)
    return x / (np.abs(x).max() + 1e-9)


def leaf_blower(dur: float, seed: int) -> np.ndarray:
    """Soplador de hojas a tope (22-12-2026, armadura casera que vuela): motor de dos tiempos ~118 Hz con armónicos ásperos y ruido
    de aire. Se reconoce como «motor pequeño que zumba», no como reactor."""
    n = _n(dur); t = np.arange(n) / S.SR; r = S._rng(seed)
    f = 118 + 6 * np.sin(2 * np.pi * 0.7 * t + r.uniform(0, 6)) + 3 * np.sin(2 * np.pi * 9 * t)
    ph = 2 * np.pi * np.cumsum(f) / S.SR
    eng = sum(np.sign(np.sin(k * ph)) * (0.55 / k) for k in (1, 2, 3))
    x = S._lp(eng, 1800) * 0.7 + S._band(n, 700, 5000, seed) * 0.35
    return _fade(x / (np.abs(x).max() + 1e-9), 0.12)


AIR = {"airliner", "small_plane", "jet", "jumbo", "trijet", "tanker_plane", "bomber", "electra"}
SHIPS = {"ship", "liner", "steamer", "cargo_ship", "ferry", "cruise", "tanker", "sailing_ship", "submarine", "boat"}
WALK = {"walk": 1.9, "carry": 1.7, "pull": 1.3, "push": 1.4, "run": 3.0}


def scene_extras(buf: np.ndarray, v: dict, si: int, start: float, dur: float) -> None:
    """Sonidos explícitos de la escena y los que se deducen de sus animaciones."""
    place = lambda x, at, g, pan=0.0: S._place(buf, x, start + at, g, pan)
    # 1) explícitos
    for k, snd in enumerate(v.get("sounds") or []):
        a = float(snd.get("start", 0)); e = float(snd.get("end", dur))
        if snd["type"] == "zzfx" and snd.get("params"):   # sonido diseñado en el editor de ZzFX
            x = Z.zzfx(snd["params"], si * 97 + k)
        else:
            x = render_sound(snd["type"], max(0.3, e - a), si * 97 + k)
        place(x if snd["type"] in Z.PRESETS or snd["type"] == "zzfx" else _fade(x), a, float(snd.get("gain", 1.0)) * 0.6, float(snd.get("pan", 0)))
    if v.get("kind") == "inv":   # ambiente por decorado del estilo investigación
        st = v.get("set")
        bed = {"atc": ("radio_static", 0.12), "cockpit": ("jet_engine", 0.18), "ocean": ("sea", 0.3), "hangar": ("wind", 0.12), "desk": ("clock_tick", 0.12)}.get(st)
        if bed:
            place(_fade(render_sound(bed[0], dur, si * 53)), 0.0, bed[1])
        if st == "atc":
            place(_fade(render_sound("sonar", min(dur, 6.0), si * 59)), 0.2, 0.12)
        if v.get("alert"):
            place(_fade(render_sound("master_caution" if st == "cockpit" else "warning_blip", min(dur, 4.0), si * 61)), 0.3, 0.35)
        if v.get("sky") == "storm":
            place(_fade(render_sound("rain", dur, si * 67)), 0.0, 0.3); place(render_sound("thunder", 2.5, si * 71), 0.1, 0.45)
        for k, b in enumerate(v.get("beats") or []):
            sc = b.get("screen") or {}
            if sc.get("type") == "transcript":
                place(_fade(render_sound("clock_tick", 1.6, si * 73 + k)), float(b.get("at", 0)) + 0.35, 0.25)
    if v.get("kind") == "info":   # sonido por gráfico (26-11-2026): cada animación suena como lo que es
        for k, b in enumerate(v.get("beats") or []):
            at = float(b.get("at", 0.0))
            gs = b.get("graphic") if isinstance(b.get("graphic"), list) else ([b["graphic"]] if b.get("graphic") else [])
            if b.get("freeze"):   # «ese soy yo»: disco rayado justo cuando se congela la imagen
                place(record_scratch(si * 31 + k), at + 0.38, 0.4)
            sd0 = si * 41 + k * 3
            if b.get("photo"):   # el disparo y el flash (= InfoScene.PHOTO_AT = 0,6 s)
                from . import piece_sounds
                place(piece_sounds.HIT["shutter"](sd0 + 3), at + 0.58, 0.6); place(S.ping(sd0 + 4) * 0.4, at + 0.61, 0.22)
            if b.get("smash"):   # se rompe en pedazos (Cartoon.SMASH_AT = 0,25 s)
                place(S.crack(sd0), at + 0.25, 0.55); place(_fade(S.rubble(sd0, 0.9)), at + 0.3, 0.35)
            if b.get("fx") == "boom":   # = Cartoon.BOOM_AT
                place(S.boom(sd0) , at + 0.15, 0.7); place(_fade(S.rubble(sd0, 1.2)), at + 0.3, 0.3)
            if b.get("fx") == "chirp":   # detector de humo sin pila (24-12-2026)
                place(chirp(0.35, sd0), at + 0.12, 0.5)
            if b.get("fx") == "siren" or b.get("bg") == "toon_carolalarm":   # alarma de coche mientras dura el beat (23-12-2026)
                beats = v.get("beats") or []
                end = float(beats[k + 1].get("at", dur)) if k + 1 < len(beats) else dur
                place(_fade(car_alarm(max(0.6, end - at), sd0 + 5), 0.15), at, 0.2)
            if b.get("fx") == "stink":   # moscas mientras dura el beat (21-12-2026)
                beats = v.get("beats") or []
                end = float(beats[k + 1].get("at", dur)) if k + 1 < len(beats) else dur
                place(_fade(fly_buzz(max(0.6, end - at), sd0 + 7), 0.2), at, 0.16)
            for g in gs:
                fl = g.get("fly") if isinstance(g, dict) else None
                if fl:   # = Flight.ts: el soplador zumba mientras vuela; sputter falla y cae a 1,7 s; crash se estampa a 0,75 s
                    beats = v.get("beats") or []
                    end = float(beats[k + 1].get("at", dur)) if k + 1 < len(beats) else dur
                    run = max(0.5, end - at)
                    if (g.get("outfit") or {}).get("kind") != "armor" and fl not in ("crash",):   # el superhéroe vuela con capa, sin sopladores (24-12-2026)
                        place(_fade(S.whoosh(sd0 + 24, 0.8)), at + 0.1, 0.5)
                    elif fl == "sputter":
                        place(leaf_blower(min(run, 1.7), sd0 + 21), at, 0.3); place(sputter(min(run, 1.7), sd0 + 22), at + 0.3, 0.35)
                        if run > 1.75:
                            place(S.hit(sd0 + 23), at + 1.9, 0.6)
                    elif fl == "crash":
                        place(_fade(S.whoosh(sd0 + 24, 0.7)), at, 0.45); place(S.hit(sd0 + 25), at + 0.75, 0.7)
                    elif fl == "land":
                        place(leaf_blower(min(run, 1.1), sd0 + 21), at, 0.3)
                    else:
                        place(leaf_blower(run, sd0 + 21), at, 0.26 if fl == "hover" else 0.32)
                if isinstance(g, dict) and g.get("pants") == "soiling":   # = soilPants: la mancha crece desde 0,15 s
                    place(fart(sd0 + 3), at + 0.1, 0.5); place(squelch(sd0 + 4), at + 0.55, 0.4)
            if b.get("fx") == "zap":
                place(_fade(S.hiss(int(S.SR * 1.4), sd0, dark=False)), at, 0.3)
                for j in range(4):
                    place(S.crack(sd0 + j) * 0.5, at + 0.1 + j * 0.3, 0.3)
            if b.get("news"):   # periódico que gira y se para de golpe
                place(_fade(S.whoosh(sd0 + 50, 0.55)), at, 0.4); place(S.hit(sd0 + 50) * 0.6, at + 0.55, 0.45)
            if b.get("achievement"):
                place(chiptune("extra_life", sd0 + 51), at + 0.1, 0.3)
            for j in range(min(5, len(b.get("receipt") or []))):   # impresora del ticket
                place(S.click(sd0 + 52 + j), at + 0.3 * j, 0.3)
            if b.get("call"):   # timbre que suena dos veces y se corta al colgar
                for j in range(2):
                    for q in range(3):
                        place(S.ping(sd0 + 90 + q) * 0.55, at + 0.15 + j * 0.7 + q * 0.09, 0.3)
                place(S.click(sd0 + 93), at + 1.6, 0.3)
            ph = b.get("phone") if isinstance(b.get("phone"), dict) else None
            if ph:   # el móvil de cerca (PhoneHand.ts): lo que se ve, suena
                kind = ph.get("screen", "chat")
                place(_fade(S.whoosh(sd0 + 110, 0.22)), at, 0.22)
                for j, w in enumerate(ph.get("at") or []):
                    if str((ph.get("msgs") or [""] * 9)[j]).startswith(">"):   # teclea y lo manda
                        for q in range(4):
                            place(S.click(sd0 + 111 + j * 5 + q) * 0.3, at + max(0.02, w - 0.42 + 0.1 * q), 0.25)
                        place(_fade(S.whoosh(sd0 + 112 + j, 0.18)), at + w, 0.28)
                    else:
                        place(S.ping(sd0 + 113 + j), at + w, 0.35)
                if kind == "call":
                    beats = v.get("beats") or []
                    end = float(beats[k + 1].get("at", dur)) if k + 1 < len(beats) else dur
                    for j in range(3):
                        if 1.15 * j < end - at - 0.3:
                            for q in range(3):
                                place(S.ping(sd0 + 90 + q) * 0.55, at + 1.15 * j + 0.05 + q * 0.09, 0.3)
                elif kind == "dead":
                    place(chiptune("game_over", sd0 + 114), at + 0.42, 0.22)
                elif kind == "flash":
                    place(S.click(sd0 + 115), at + 0.24, 0.5)
                elif kind == "text":
                    place(S.ping(sd0 + 116) * 0.8, at + 0.16, 0.35)
            says = b.get("phone_says")
            if says:   # el móvil que lleva en la mano (phone.in_hand, 26-12-2026)
                beats = v.get("beats") or []
                end = float(beats[k + 1].get("at", dur)) if k + 1 < len(beats) else dur
                if says == "call":   # suena y tiembla a la vez que en la imagen (`buzz` en PhoneArt.ts: 1,15 s, dos sacudidas y pausa)
                    for j in range(3):
                        if 1.15 * j < end - at - 0.3:
                            for q in range(3):
                                place(S.ping(sd0 + 90 + q) * 0.55, at + 1.15 * j + 0.05 + q * 0.09, 0.3)
                            for q in (0.0, 0.44):
                                place(phone_buzz(0.34, sd0 + 118), at + 1.15 * j + q, 0.2)
                elif says == "alarm":
                    for j in range(3):
                        if 1.15 * j < end - at - 0.3:
                            for q in range(4):
                                place(alarm_beep(sd0 + 119), at + 1.15 * j + 0.13 * q + (0.12 if q > 1 else 0), 0.24)
                elif says == "dead":
                    place(chiptune("game_over", sd0 + 114), at + 0.3, 0.2)
                elif says == "light":
                    place(S.click(sd0 + 115), at + 0.12, 0.5)
                elif says == "text":
                    place(S.ping(sd0 + 113), at + 0.12, 0.32)
            if b.get("typing"):
                for j in range(int(min(2.4, 6) / 0.4)):
                    place(S.click(sd0 + 94 + j) * 0.25, at + 0.2 + 0.4 * j, 0.25)
            if b.get("gps"):
                place(S.ping(sd0 + 100) * 0.5, at + 0.1, 0.3); place(S.ping(sd0 + 101) * 0.5, at + 0.25, 0.3)
            for j in range(max(0, min(5, len(b.get("calendar") or [])) - 1)):   # hoja arrancada
                place(_fade(S.whoosh(sd0 + 102 + j, 0.3)), at + 0.3 + 0.35 * j, 0.25)
            if b.get("choice"):   # los dos botones y el reloj: 3, 2, 1 (Choice en BandCards.tsx)
                beats = v.get("beats") or []
                end = float(beats[k + 1].get("at", dur)) if k + 1 < len(beats) else dur
                place(_fade(S.whoosh(sd0 + 120, 0.24)), at, 0.34); place(S.hit(sd0 + 120) * 0.6, at + 0.22, 0.35)
                for j in range(4):
                    if 0.35 + 0.8 * j < end - at - 0.05:
                        place(S.ping(sd0 + 123) if j == 3 else S.click(sd0 + 121 + j % 2), at + 0.35 + 0.8 * j, 0.32 if j == 3 else 0.55)
            if b.get("poll"):
                place(S.click(sd0 + 80) * 0.7, at + 0.05, 0.3); place(S.ping(sd0 + 80) * 0.5, at + 1.4, 0.3)
            if b.get("chart"):
                place(_fade(S.whoosh(sd0 + 81, 1.0)), at + 0.1, 0.3)
                place(chiptune("level_up" if b["chart"] == "up" else "game_over", sd0 + 81), at + 1.1, 0.3)
            if b.get("vs"):   # dos franjas que entran y el VS de golpe
                place(_fade(S.whoosh(sd0 + 82, 0.25)), at, 0.4); place(S.hit(sd0 + 82), at + 0.34, 0.7)
            if b.get("timecard"):   # agujas que giran: tic-tac rápido
                for j in range(8):
                    place(S.click(sd0 + 84 + j) * 0.45, at + 0.1 * j, 0.25)
                place(S.ping(sd0 + 84) * 0.5, at + 0.9, 0.3)
            if b.get("stamp"):   # sello que cae: silbido corto y golpe seco
                place(_fade(S.whoosh(sd0 + 60, 0.15)), at + 0.02, 0.3); place(S.hit(sd0 + 60), at + 0.31, 0.6)
            if b.get("rating"):
                for j in range(int((b["rating"] or {}).get("stars") or 0)):
                    place(S.ping(sd0 + 61 + j) * 0.4, at + 0.35 + 0.18 * j, 0.3)
                if not (b["rating"] or {}).get("stars"):
                    place(chiptune("game_over", sd0 + 61), at + 0.4, 0.3)
            for j in range(min(6, len(b.get("chat") or []))):   # «pop» de cada mensaje
                place(S.click(sd0 + 66 + j) * 0.7, at + 0.15 + 0.35 * j, 0.3)
            if b.get("loading"):
                for j in range(6):
                    place(S.click(sd0 + 72 + j) * 0.5, at + 0.1 + 0.18 * j, 0.25)
                place(chiptune("game_over", sd0 + 72), at + 1.7, 0.3)
            if b.get("travel"):
                place(_fade(S.whoosh(sd0 + 58, 1.2)), at + 0.2, 0.3)
            if b.get("crack_screen"):   # cristal que se raja
                place(S.crack(sd0 + 21), at + 0.1, 0.6); place(S.ping(sd0 + 21) * 0.5, at + 0.12, 0.25)
            if b.get("tbc"):
                place(record_scratch(sd0 + 22), at + 0.3, 0.4)
            if b.get("dream"):
                place(S.sparkle(sd0 + 23), at + 0.05, 0.3)
            if b.get("fx") == "clones":
                for j in range(6):
                    place(_fade(S.whoosh(sd0 + 30 + j, 0.25)), at + 0.12 * j, 0.18)
            if b.get("spotlight"):
                place(S.click(sd0), at, 0.45); place(_fade(S.rubble(sd0 + 3, 0.6)) * 0.3, at, 0.15)
            if b.get("fx") == "fireworks":   # = Cartoon.FIREWORK_TIMES
                for j, ft in enumerate((0.1, 0.55, 0.9, 1.35, 1.8)):
                    place(S.boom(sd0 + j) * 0.5, at + ft + 0.05, 0.28); place(S.sparkle(sd0 + 11 + j), at + ft + 0.15, 0.2)
            if b.get("slowmo"):
                place(_fade(S.whoosh(sd0, 1.2)), at + 0.12, 0.35)
            for j, it in enumerate((b.get("texts") or [])[:3]):   # notificaciones del móvil
                place(S.ping(sd0 + j), at + 0.15 + j * 0.45, 0.35)
            fi, pg = b.get("film"), b.get("ping")   # lo que sale de su móvil encima de la imagen (= PhoneFilm.tsx, 1-1-2027)
            if isinstance(fi, dict) or isinstance(pg, dict):
                from .piece_sounds import HIT, timed
                sec = lambda w, d: d if w is None else float(timed(w, b.get("marks_at")))
                for j, q in enumerate((fi or {}).get("say") or []):   # el rótulo que salta; en rojo, también pita
                    place(HIT["pop"](sd0 + 120 + j), at + max(0.0, sec(q.get("at"), 0.3)), 0.4)
                if pg:
                    t0 = sec(pg.get("at"), 0.15)
                    if t0 >= 0:   # vibra y suena
                        for q in range(2):
                            place(_fade(HIT["fly"](sd0 + 124 + q))[: int(0.16 * S.SR)], at + t0 + 0.2 * q, 0.34)
                        place(S.ping(sd0 + 126), at + t0 + 0.02, 0.4)
                    if pg.get("more"):
                        place(HIT["pop"](sd0 + 127), at + sec(pg.get("more_at"), t0 + 0.5), 0.4)
                    if pg.get("thumb"):
                        place(HIT["pop"](sd0 + 128), at + sec(pg.get("thumb_at"), t0 + 1.0), 0.44)
                        if pg.get("open_at") is not None:
                            place(_fade(S.whoosh(sd0 + 129, 0.34)), at + sec(pg["open_at"], 1.6), 0.45)
                    y = pg.get("pay")
                    if isinstance(y, dict):
                        for w, n, d, gn in ((y.get("amount_at"), "clink", 0.6, 0.5), (y.get("note_at"), "thud", 1.4, 0.6)):
                            if sec(w, d) >= 0:
                                place(HIT[n](sd0 + 130 + len(n)), at + sec(w, d), gn)
            for g in gs:
                if not isinstance(g, dict) or g.get("type") != "mascot":
                    continue
                kit = (g.get("outfit") or {}).get("kind", "") if isinstance(g.get("outfit"), dict) else ""
                if k and kit != _prev_kit.get(si, ""):   # ¡puf! al cambiar de traje
                    place(_fade(S.whoosh(sd0 + 7, 0.35)), at, 0.35); place(S.sparkle(sd0 + 7), at + 0.12, 0.3)
                _prev_kit[si] = kit
                if g.get("pose") == "throw":   # = Cartoon.THROW_AT
                    place(_fade(S.whoosh(sd0 + 5, 0.5)), at + 0.33, 0.4)
                    if len([q for q in gs if isinstance(q, dict) and q.get("type") == "mascot"]) > 1:   # da en el otro: golpe seco (= Cartoon.throwHit con los dos a su distancia normal)
                        place(S.hit(sd0 + 6), at + 0.59, 0.5)
                tk = g.get("take")
                if tk == "frozen":
                    place(S.crack(sd0 + 40), at, 0.5); place(_fade(S.hiss(int(S.SR * 0.6), sd0 + 40)), at, 0.2)
                elif tk in ("angel",):
                    place(S.sparkle(sd0 + 41), at, 0.35)
                elif tk == "devil":
                    place(S.boom(sd0 + 42) * 0.3, at, 0.3)
                if tk == "soul":
                    place(_fade(S.whoosh(sd0 + 9, 1.0)), at + 0.2, 0.3)
                elif tk == "bighead":
                    place(boing(sd0 + 2), at, 0.4)
                if tk in ("eyes_pop", "jaw_drop", "heart_eyes", "money_eyes"):   # se encoge, ¡fuera!, y si el plano da tiempo vuelve a su sitio (= Keys.takeTimes)
                    bs = v.get("beats") or []; long = (float(bs[k + 1].get("at", dur)) if k + 1 < len(bs) else dur) - at; back = take_back(long)
                    if back is not None and tk in ("eyes_pop", "jaw_drop"):
                        place(boing(sd0 + 4), at + back + 0.04, 0.16)
                if tk == "eyes_pop":
                    place(S.hit(sd0) * 0.4, at + 0.1, 0.4); place(S.ping(sd0), at + 0.13, 0.25)
                elif tk == "jaw_drop":
                    place(_fade(S.whoosh(sd0, 0.4)), at + 0.06, 0.4); place(S.hit(sd0) * 0.6, at + 0.27, 0.45)
                elif tk == "steam":
                    place(_fade(S.hiss(int(S.SR * 1.2), sd0)), at + 0.05, 0.25)
                elif tk == "flat":
                    place(S.hit(sd0), at + 0.03, 0.6); place(boing(sd0), at + 0.8, 0.45)
                elif tk in ("heart_eyes", "money_eyes"):
                    place(S.sparkle(sd0), at + 0.12, 0.3)
            if b.get("bg") == "storm" or (k == 0 and v.get("bg") == "storm"):
                place(_fade(render_sound("rain", min(dur - at, 6.0), si * 7 + k)), at, 0.35); place(render_sound("thunder", 2.5, si * 9 + k), at + 0.4, 0.5)
            for j, g in enumerate(gs):
                t = g.get("type"); sd = si * 101 + k * 7 + j
                snd = lambda typ, a0, d, gain: place(_fade(render_sound(typ, max(0.3, d), sd)), at + a0, gain)
                if t == "arcade":
                    place(chiptune(str(g.get("mode", "hud")), sd), at + 0.05, 0.32)
                elif t == "clock":
                    snd("clock_tick", 0.2, float(g.get("seconds", 2.4)), 0.45)
                elif t == "thermo":
                    snd("hiss", 0.2, float(g.get("seconds", 1.8)), 0.3)
                elif t == "burst":
                    T = float(g.get("seconds", 2.2)); snd("rumble", 0.0, T * 0.8, 0.5); snd("crack", T * 0.5, 0.8, 0.6); snd("rubble", T * 0.75, 1.5, 0.6)
                elif t == "descent":
                    snd("rumble", 0.0, float(g.get("seconds", 3.0)), 0.3); snd("metal_creak", 0.1, float(g.get("seconds", 3.0)), 0.25)
                elif t == "flow":
                    snd("rushing_water", 0.0, 3.0, 0.3)
                elif t == "cockpit":
                    if g.get("alarms"):
                        snd("master_caution", 0.15, 2.0, 0.45)
                    if g.get("stall"):
                        snd("stall_warning", 0.3, 2.0, 0.4)
                elif t == "map":
                    for i, bl in enumerate(g.get("blasts") or []):
                        snd("explosion", 0.2 + float(bl.get("delay", i * 0.25)) + (0.6 if bl.get("drop") else 0.0), 1.8, 0.55)
                    if g.get("arrows"):
                        snd("whoosh", 0.15, 0.8, 0.35)
                    if g.get("storms"):
                        snd("wind", 0.0, 3.0, 0.35)
        return
    if v.get("kind") != "world":
        return
    # 2) vehículos
    for k, vh in enumerate(v.get("vehicles") or []):
        if vh.get("break"):
            b = vh["break"]; place(metal_tear(si * 31 + k), b.get("start", 0), 0.7)
            place(_fade(metal_creak(min(4.0, dur), si + k)), max(0, b.get("start", 0) - 1.0), 0.35)
        if vh.get("hole"):
            h = vh["hole"]; place(metal_tear(si * 37 + k, 1.0), h.get("start", 0), 0.6); place(S.roar(si + k, 2.5), h.get("start", 0), 0.5)
        tilt = vh.get("tilt")
        if vh.get("type") in SHIPS and (isinstance(tilt, list) or isinstance(vh.get("y"), list)):
            place(_fade(metal_creak(dur, si * 5 + k)), 0, 0.3)
        xs = vh.get("x")
        if vh.get("type") in AIR and (vh.get("path") or (isinstance(xs, list) and abs(xs[1] - xs[0]) > 0.6)):
            place(flyby(si + k, min(3.5, dur)), max(0, dur / 2 - 1.75), 0.45, 0.4 if (xs and isinstance(xs, list) and xs[1] > xs[0]) else -0.4)
    # 3) agua que entra en un compartimento
    w = v.get("water") or {}
    if w.get("box") or (isinstance(w.get("y"), list) and not w.get("inTunnelsOnly")):
        place(_fade(rushing_water(dur, si)), 0, 0.28)
    # 4) objetos y pantalla
    if any(p.get("type") == "console" for p in v.get("props") or []):
        place(beeps(dur, si), 0, 0.35)
    for h in v.get("hud") or []:
        if h.get("format") == "clock":
            a, e = (h.get("when") or [0, dur * 0.85]); place(clock_tick(max(0.5, e - a), si), a, 0.5)
    if any(f.get("type") == "pulse" for f in v.get("fx") or []):
        place(_fade(heartbeat(dur, si)), 0, 0.7)
    if any(f.get("type") == "flicker" for f in v.get("fx") or []):
        place(_fade(S._band(_n(dur), 50, 400, si) * 0.3 + np.sin(2 * np.pi * 50 * _t(_n(dur))) * 0.1), 0, 0.25)
    # 5) pasos de quien anda o corre por el suelo
    mat = (v.get("ground") or {}).get("material", "earth")
    surface = "snow" if mat in ("snow", "ice") else "metal" if mat == "metal" else "ground"
    walkers = [a for a in v.get("actors") or [] if a.get("pose") in WALK and a.get("path")]
    for k, a in enumerate(walkers[:3]):
        n = max(1, min(4, int(a.get("crowd", 1))))
        app = float(a.get("appear", 0))
        place(footsteps(max(0.3, dur - app), si * 11 + k, WALK[a["pose"]] * (1 + 0.15 * (n - 1)), surface), app, 0.35 * min(1.8, math.sqrt(n)))


def camera_moves(buf: np.ndarray, v: dict, si: int, start: float, dur: float) -> None:
    """Whoosh suave en uno de cada dos cambios de plano del director de cámara; sin campanilla en los rótulos (sonaba sin motivo)."""
    cam = v.get("camera") or {}
    if v.get("kind") == "world" and (cam.get("auto") is False or cam.get("keys")):
        return
    shot = float(cam.get("shot", 2.0)) if v.get("kind") == "world" else 2.0
    n = max(1, round(dur / shot)); seg = dur / n
    for k in range(1, n):
        if (k + si) % 2 == 0:
            S._place(buf, S.whoosh(si * 17 + k, 0.5), start + k * seg - 0.18, 0.11, 0.35 if k % 4 == 0 else -0.35)


def _top(x: np.ndarray) -> np.ndarray:
    return x / (np.abs(x).max() + 1e-9) * 0.9


def _wobble(seed: int) -> np.ndarray:
    """Mareo de dibujos: una nota que sube y baja temblando (los anillos de colores)."""
    n = _n(0.42); t = np.arange(n) / S.SR; u = t / t[-1]
    f = (330 + 420 * np.sin(np.pi * u)) * (1 + 0.16 * np.sin(2 * np.pi * 11 * t + seed)); ph = 2 * np.pi * np.cumsum(f) / S.SR
    return _top((np.sin(ph) + 0.35 * np.sin(2 * ph) + 0.15 * np.sin(3 * ph)) * np.sin(np.pi * np.clip(u * 1.02, 0, 1)) ** 0.7)


def _iris(seed: int) -> np.ndarray:
    """El círculo: silbido que baja al cerrarse y «plop» al abrirse sobre la escena nueva (Transitions.tsx: se cierra en el fotograma 8 y se abre en el 9)."""
    n = _n(0.62); t = np.arange(n) / S.SR; x = np.zeros(n); m = _n(0.24); u = np.arange(m) / m
    x[:m] += np.sin(2 * np.pi * np.cumsum(1250 * (330 / 1250) ** u * (1 + 0.012 * np.sin(2 * np.pi * 26 * u))) / S.SR) * np.sin(np.pi * u) ** 0.6 * 0.6
    a = _n(0.3); q = t[: n - a]; x[a:] += np.sin(2 * np.pi * np.cumsum(260 + 620 * (1 - np.exp(-q * 38))) / S.SR) * np.exp(-q * 21) * (1 - np.exp(-q * 900))
    return _top(x)


def _clock_run(seed: int) -> np.ndarray:
    """El despertador con prisa: tictac que se acelera y se frena con la manecilla."""
    n = _n(0.55); x = np.zeros(n); m = _n(0.05); q = np.arange(m) / S.SR
    for k, at in enumerate((0.0, 0.085, 0.15, 0.2, 0.245, 0.29, 0.345, 0.42)):
        i = _n(at); g = min(m, n - i); c = S._band(m, 2200, 9000, seed + k) * np.exp(-q * 190) + 0.55 * np.sin(2 * np.pi * (2350 if k % 2 else 1850) * q) * np.exp(-q * 130)
        x[i:i + g] += c[:g] * (1 if k % 2 else 0.8)
    return _top(x)


def _puff(seed: int) -> np.ndarray:
    """Nube de humo: soplido redondo con su golpe de aire."""
    n = _n(0.5); t = np.arange(n) / S.SR
    return _top(S._lp(S._band(n, 120, 2600, seed), 1700) * (1 - np.exp(-t * 130)) * np.exp(-t * 8.5) + 0.5 * np.sin(2 * np.pi * (110 * t - 70 * t ** 2)) * np.exp(-t * 17))


def _gloop(seed: int) -> np.ndarray:
    """Chorreo: el «glup» de lo que cae espeso y un par de goterones después."""
    n = _n(0.62); x = np.zeros(n)
    for at, f0, f1, g in ((0.0, 190, 460, 1.0), (0.11, 150, 330, 0.8), (0.34, 300, 720, 0.45), (0.44, 260, 610, 0.35)):
        i = _n(at); m = min(_n(0.17), n - i); u = np.arange(m) / m
        x[i:i + m] += g * np.sin(2 * np.pi * np.cumsum(f0 * (f1 / f0) ** (u ** 1.6)) / S.SR) * np.sin(np.pi * u) ** 1.3
    return _top(x + 0.4 * _pad(squelch(seed), n))


def _pad(x: np.ndarray, n: int) -> np.ndarray:
    return np.pad(x, (0, max(0, n - len(x))))[:n]


def _paper(seed: int) -> np.ndarray:
    """El papel de la serie pasando por delante."""
    from . import sfx_lib
    n = _n(0.42); x = sfx_lib.hit("paper_bag", seed, 0.9); u = np.arange(n) / n
    return _top((S._band(n, 1800, 8000, seed) if x is None else _pad(x, n)) * np.sin(np.pi * u) ** 0.8)


def _bump(seed: int) -> np.ndarray:
    """El golpe con el que entra un plano: un porrazo grabado, distinto cada vez, con un poco de grave debajo (hasta el 26-12-2026, el bombo de una caja de ritmos, siempre igual)."""
    from .piece_sounds import thud
    low = S.hit(seed); x = np.zeros(max(len(low), int(0.6 * S.SR))); x[: len(low)] += 0.3 * low / max(1e-9, float(np.max(np.abs(low)))); y = thud(seed); x[: len(y)] += 0.85 * y / max(1e-9, float(np.max(np.abs(y)))); return x


HUMOR_SOUNDS = {   # el sonido empieza con la imagen; los golpes, en el fotograma en que el dibujo tapa la pantalla (Transitions.tsx)
    "whippan": lambda b, si, st, d: S._place(b, S.whoosh(si + 501, 0.38), st - 0.03, 0.38, 0.55 * d),
    "punch": lambda b, si, st, d: (S._place(b, S.whoosh(si + 503, 0.32), st - 0.12, 0.3), S._place(b, _bump(si + 505), st + 0.09, 0.4)),
    "spin": lambda b, si, st, d: (S._place(b, S.whoosh(si + 507, 0.6), st - 0.06, 0.16, -0.4 * d), S._place(b, _clock_run(si + 508), st, 0.3)),
    "swipe": lambda b, si, st, d: (S._place(b, S.whoosh(si + 509, 0.45), st - 0.05, 0.28, 0.6 * d), S._place(b, _paper(si + 510), st, 0.13, 0.4 * d)),
    "glitch": lambda b, si, st, d: S._place(b, _wobble(si + 511), st, 0.17),
    "iris": lambda b, si, st, d: S._place(b, _iris(si + 513), st, 0.24),
    "smash": lambda b, si, st, d: S._place(b, _bump(si + 515), st, 0.55),
    "blink": lambda b, si, st, d: S._place(b, S.whoosh(si + 517, 0.5) * 0.6, st + 0.05, 0.2),
    "whipv": lambda b, si, st, d: S._place(b, S.whoosh(si + 519, 0.38), st - 0.03, 0.38),
    "star": lambda b, si, st, d: (S._place(b, S.whoosh(si + 521, 0.4), st + 0.12, 0.25), S._place(b, S.sparkle(si + 523), st + 0.05, 0.25)),
    "poof": lambda b, si, st, d: (S._place(b, _puff(si + 525), st, 0.36), S._place(b, S.sparkle(si + 527), st + 0.2, 0.12)),
    "splat": lambda b, si, st, d: S._place(b, _gloop(si + 529), st, 0.32),
}


def loop_sound(buf: np.ndarray, si: int, end: float) -> None:
    """Final en bucle: el barrido con el que la última escena vuelve a la primera (Episode.tsx, LoopIn)."""
    from cutaway.engine.transitions import LOOP
    S._place(buf, S.whoosh(si + 531, 0.36), end - LOOP / 30 - 0.02, 0.3, 0.5)


def transition_sound(buf: np.ndarray, v: dict, si: int, start: float) -> None:
    tr = v.get("transition", "fade")
    if tr == "cut":
        return
    if tr == "flash":
        S._place(buf, S.hit(si + 3), start, 0.5)
    elif tr in HUMOR_SOUNDS:   # transiciones del humor (19-12-2026): el sonido empieza con la imagen (centrada en el corte)
        from cutaway.engine.transitions import pre
        HUMOR_SOUNDS[tr](buf, si, start - pre(tr) / 30, v.get("tr_dir", 1))
    elif tr in ("whip", "slide"):
        S._place(buf, S.whoosh(si + 77, 0.45), start - 0.2, 0.35, 0.5 if si % 2 else -0.5)
    elif tr == "zoom":
        S._place(buf, S.whoosh(si + 79, 0.8), start - 0.45, 0.25)
    else:
        S._place(buf, S.whoosh(si + 77), start - 0.3, 0.16, 0.25 if si % 2 else -0.25)
