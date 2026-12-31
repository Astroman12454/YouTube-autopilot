"""Diseño de sonido procedural del motor cutaway (solo numpy, sin muestras ni licencias).

Lee las escenas ya temporizadas (las mismas que van a Remotion) y genera una pista de efectos:
  · ambientes por escena (lluvia, viento, tormenta, mar, bajo el agua, cueva, fuego, motores…)
  · golpes sincronizados con lo que se ve (relámpagos, explosiones, temblores, pins del mapa, tarjetas)
  · un "whoosh" suave en cada corte.
Todo se deduce del propio episodio: no hay que escribir nada nuevo en los JSON.
"""
from __future__ import annotations

import math
import wave
from pathlib import Path

import numpy as np

SR = 48000


# ----------------------------------------------------------------- utilidades
def _rng(seed: int) -> np.random.Generator:
    return np.random.default_rng(seed)


def _band(n: int, lo: float, hi: float, seed: int, tilt: float = 0.0) -> np.ndarray:
    """Ruido de banda [lo, hi] Hz generado en frecuencia (bordes suaves). tilt<0 oscurece."""
    r = _rng(seed)
    nf = n // 2 + 1
    f = np.fft.rfftfreq(n, 1 / SR)
    spec = (r.standard_normal(nf) + 1j * r.standard_normal(nf))
    g = 1 / (1 + (lo / np.maximum(f, 1)) ** 4) / (1 + (f / hi) ** 4)
    if tilt:
        g = g * (np.maximum(f, 20) / 1000) ** tilt
    x = np.fft.irfft(spec * g, n)
    return x / (np.abs(x).max() + 1e-9)


def _lp(x: np.ndarray, hi: float) -> np.ndarray:
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    return np.fft.irfft(X / (1 + (f / hi) ** 4), len(x))


def _lfo(n: int, hz: float, seed: int, depth: float = 0.5) -> np.ndarray:
    """Modulación lenta y suave (suma de senos con fase aleatoria), entre 1-depth y 1."""
    r = _rng(seed)
    t = np.arange(n) / SR
    m = sum(np.sin(2 * np.pi * hz * k * t + r.uniform(0, 6.28)) / k for k in (1, 1.7, 2.9))
    m = (m - m.min()) / (np.ptp(m) + 1e-9)
    return 1 - depth + depth * m


def _env(n: int, a: float, d: float, curve: float = 4.0) -> np.ndarray:
    na = max(1, int(a * SR))
    t = np.arange(n) / SR
    e = np.exp(-curve * np.maximum(0, t - a) / max(d, 1e-3))
    e[:na] = np.linspace(0, 1, na)[: min(na, n)]
    return e


def _place(buf: np.ndarray, x: np.ndarray, at: float, gain: float, pan: float = 0.0) -> None:
    i = int(at * SR)
    if i >= buf.shape[0] or i + len(x) <= 0:
        return
    s = max(0, -i)
    x = x[s:]
    i = max(0, i)
    m = min(len(x), buf.shape[0] - i)
    l, r = math.cos((pan + 1) * math.pi / 4), math.sin((pan + 1) * math.pi / 4)
    buf[i:i + m, 0] += x[:m] * gain * l * 1.41
    buf[i:i + m, 1] += x[:m] * gain * r * 1.41


# ----------------------------------------------------------------- sonidos
def rain(n, seed):
    hiss = _band(n, 900, 9000, seed, tilt=-0.3) * 0.55
    r = _rng(seed + 1)
    drops = np.zeros(n)
    idx = r.integers(0, n, size=int(n / SR * 260))
    drops[idx] = r.uniform(-1, 1, size=len(idx))
    drops = _lp(drops, 7000) * 3
    return (hiss + drops * 0.35) * _lfo(n, 0.11, seed, 0.25)


def wind(n, seed, strong=False):
    x = _band(n, 120, 1400 if strong else 900, seed, tilt=-0.6)
    return x * _lfo(n, 0.07, seed + 3, 0.75 if strong else 0.6)


def thunder(seed, close=True):
    n = int(SR * (3.2 if close else 4.5))
    crack = _band(n, 300, 6000, seed) * _env(n, 0.005, 0.12, 6) if close else 0
    roll = _band(n, 25, 260, seed + 1, tilt=-0.8) * _env(n, 0.08 if close else 0.5, 1.8, 3) * _lfo(n, 2.2, seed + 2, 0.7)
    return crack * 0.8 + roll * 1.2


def crickets(n, seed):
    """Grillos de noche: trenes de 3 chirridos (4–5 kHz) de varios grillos, a su ritmo."""
    r = _rng(seed)
    out = np.zeros(n)
    for c in range(3):
        f, per, t = r.uniform(4200, 5200), r.uniform(0.42, 0.6), r.uniform(0, 0.5)
        pulse = int(0.018 * SR)
        tt = np.arange(pulse) / SR
        chirp = np.sin(2 * np.pi * f * tt) * np.hanning(pulse)
        while t * SR < n - 4 * pulse:
            for j in range(3):
                i = int((t + j * 0.035) * SR)
                m = min(pulse, n - i)
                if m > 0:
                    out[i:i + m] += chirp[:m] * (0.6 + 0.4 * r.random())
            t += per * r.uniform(0.9, 1.1)
    return out * 0.5


def sea(n, seed):
    wash = _band(n, 80, 2200, seed, tilt=-0.5)
    swell = 0.35 + 0.65 * (0.5 + 0.5 * np.sin(2 * np.pi * np.arange(n) / SR / 6.5 + _rng(seed).uniform(0, 6)))
    return wash * swell ** 2


def underwater(n, seed):
    rumble = _band(n, 30, 380, seed, tilt=-1.0) * _lfo(n, 0.09, seed + 1, 0.4)
    return rumble


def bubbles(n, seed, rate=5.0):
    out = np.zeros(n)
    r = _rng(seed)
    t = 0.0
    while t < n / SR:
        t += r.exponential(1 / rate)
        f0 = r.uniform(500, 1400)
        m = int(SR * r.uniform(0.04, 0.09))
        tt = np.arange(m) / SR
        blip = np.sin(2 * np.pi * (f0 * tt + f0 * 2.5 * tt ** 2 / 0.09)) * np.exp(-tt * 45)
        i = int(t * SR)
        if i + m < n:
            out[i:i + m] += blip * r.uniform(0.3, 1)
    return out


def cave(n, seed):
    # solo el rumor grave de la galería: el goteo aleatorio sonaba sin que se viera agua en pantalla
    return _band(n, 40, 300, seed, tilt=-1.0) * 0.5


def fire(n, seed):
    roar = _band(n, 60, 900, seed, tilt=-0.6) * _lfo(n, 0.5, seed, 0.4) * 0.7
    r = _rng(seed + 5)
    cr = np.zeros(n)
    idx = r.integers(0, n, size=int(n / SR * 40))
    cr[idx] = r.uniform(-1, 1, size=len(idx)) ** 3
    return roar + _lp(cr, 5000) * 4


ENGINE_ALIAS = {"jumbo": "airliner", "trijet": "airliner", "electra": "airliner", "tanker_plane": "airliner", "bomber": "airliner",
                "cargo_ship": "ship", "steamer": "ship", "ferry": "ship", "cruise": "liner", "tanker": "ship", "oil_rig": "ship",
                "freight_train": "train", "high_speed_train": "train", "bus": "truck"}


def engine(n, seed, kind):
    kind = ENGINE_ALIAS.get(kind, kind)
    t = np.arange(n) / SR
    if kind == "drill_rig":
        return _band(n, 80, 1500, seed, tilt=-0.4) * (0.6 + 0.4 * np.abs(np.sin(2 * np.pi * 6 * t))) + np.sin(2 * np.pi * 48 * t) * 0.3
    if kind == "capsule":   # cabrestante
        return sum(np.sin(2 * np.pi * 60 * k * t) / k for k in (1, 2, 3)) * 0.25 + _band(n, 300, 2000, seed) * 0.15
    if kind in ("airliner", "jet", "small_plane"):
        base = {"airliner": 70, "jet": 95, "small_plane": 110}[kind]
        hum = sum(np.sin(2 * np.pi * base * k * t) / k for k in (1, 2, 3)) * 0.25
        return hum * 0.5 + _band(n, 200, 4000, seed, tilt=-0.4) * 0.8
    if kind == "helicopter":
        thump = (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 17 * t))) * _band(n, 40, 500, seed)
        return thump * 0.9 + _band(n, 300, 3000, seed + 1) * 0.2
    if kind in ("ship", "liner", "boat", "lifeboat", "submarine"):
        base = 38 if kind in ("ship", "liner") else 55
        return sum(np.sin(2 * np.pi * base * k * t) / k for k in (1, 2, 3, 4)) * 0.25 + _band(n, 30, 250, seed) * 0.5
    if kind == "train":
        rumble = _band(n, 35, 400, seed, tilt=-0.8)
        clack = np.zeros(n)
        period = 0.9
        for k in range(int(n / SR / period) + 1):
            for off in (0.0, 0.14):
                i = int((k * period + off) * SR)
                m = int(0.08 * SR)
                if i + m < n:
                    clack[i:i + m] += _band(m, 500, 3000, seed + k) * np.exp(-np.arange(m) / SR * 60)
        return rumble * 0.8 + clack * 0.6
    if kind in ("car", "truck"):
        base = 32 if kind == "truck" else 45
        return sum(np.sin(2 * np.pi * base * k * t) / k for k in (1, 2, 3)) * 0.3 + _band(n, 60, 900, seed) * 0.4
    if kind == "rocket":
        return _band(n, 25, 3000, seed, tilt=-0.7) * _lfo(n, 3, seed, 0.3)
    return np.zeros(n)


def hiss(n, seed, dark=False):
    return _band(n, 600 if dark else 1500, 5000 if dark else 11000, seed, tilt=-0.2) * _lfo(n, 0.8, seed, 0.25)


def geiger(n, seed, rate=9.0):
    out = np.zeros(n)
    r = _rng(seed)
    t = 0.0
    while t < n / SR - 0.01:
        t += r.exponential(1 / rate)
        i = int(t * SR)
        m = min(int(0.004 * SR), n - i)
        if m > 0:
            out[i:i + m] += r.choice([-1, 1]) * np.exp(-np.arange(m) / SR * 900)
    return out


def alarm_beeps(n, seed):
    t = np.arange(n) / SR
    gate = (np.sin(2 * np.pi * 1.25 * t) > 0).astype(float)
    tone = np.sin(2 * np.pi * 880 * t) + 0.4 * np.sin(2 * np.pi * 1760 * t)
    return tone * gate * 0.5


def ping(seed):
    n = int(SR * 2.0)
    t = np.arange(n) / SR
    x = np.sin(2 * np.pi * 1150 * t) * np.exp(-t * 2.5)
    echo = np.zeros(n); j = int(0.45 * SR); echo[j:] = x[: n - j] * 0.35
    return x + echo


def splash(seed):
    n = int(SR * 1.4)
    t = np.arange(n) / SR
    return _band(n, 300, 8000, seed, tilt=-0.3) * np.exp(-t * 3.5) + np.sin(2 * np.pi * (80 * t)) * np.exp(-t * 12) * 0.6


def crack(seed):
    n = int(SR * 1.2)
    t = np.arange(n) / SR
    out = np.zeros(n)
    r = _rng(seed)
    for k in range(7):
        i = int(r.uniform(0, 0.5) * SR)
        m = int(0.05 * SR)
        out[i:i + m] += _band(m, 1500, 9000, seed + k) * np.exp(-np.arange(m) / SR * 80)
    return out + _band(n, 40, 300, seed + 9) * np.exp(-t * 3) * 0.6


def roar(seed, dur=4.0):
    n = int(SR * dur)
    return _band(n, 30, 1800, seed, tilt=-0.6) * np.sin(np.linspace(0, np.pi, n)) ** 0.7 * _lfo(n, 1.5, seed, 0.3)


def boom(seed):
    n = int(SR * 3.0)
    t = np.arange(n) / SR
    sub = np.sin(2 * np.pi * (55 * t - 25 * t ** 2)) * np.exp(-t * 2.2)
    body = _band(n, 30, 1800, seed, tilt=-0.7) * _env(n, 0.004, 0.9, 3)
    return sub * 0.9 + body


def rumble_shake(dur, seed):
    n = int(SR * dur)
    return _band(n, 20, 160, seed, tilt=-1) * _lfo(n, 4.0, seed, 0.6) * _env(n, 0.2, dur, 1.5)


def rubble(seed, dur=2.2):
    """Rocas o restos cayendo: golpes graves que se espacian y se apagan (como los que se ven caer)."""
    n = int(SR * (dur + 0.8))
    out = np.zeros(n)
    r = _rng(seed)
    t = 0.0
    while t < dur:
        m = int(SR * 0.35)
        tt = np.arange(m) / SR
        f0 = r.uniform(45, 110)
        thud = np.sin(2 * np.pi * f0 * tt) * np.exp(-tt * 16) + _band(m, 150, 2500, int(r.integers(1e6))) * np.exp(-tt * 30) * 0.5
        i = int(t * SR)
        out[i:i + m] += thud * r.uniform(0.4, 1) * (1 - 0.6 * t / dur)
        t += r.exponential(0.09 + 0.25 * t / dur)
    return out


def whoosh(seed, dur=0.55):
    """Algo que pasa deprisa: aire que baja de tono según se aleja (y una de cada tres veces, sube al llegar). Hasta el 26-12-2026 era ruido parado con un volumen que sube y baja; es el sonido que
    más se repite (unas veinte veces por minuto), así que cada vez es un poco distinto."""
    r = np.random.default_rng(seed * 7 + 3); n = int(SR * dur); W, H = 1024, 256; f = np.fft.rfftfreq(W, 1 / SR); win = np.hanning(W); up = seed % 3 == 1; hi = 3400 * r.uniform(0.84, 1.18); lo = 420 * r.uniform(0.85, 1.2)
    out = np.zeros((n // H + 6) * H + W); lf = np.log2(np.maximum(f, 20))
    for i in range(n // H + 6):
        u = min(1.0, max(0.0, (i * H - W / 2) / n)); fc = lo * (hi / lo) ** (u if up else 1 - u)
        mag = np.exp(-0.5 * ((lf - np.log2(fc)) / 0.9) ** 2) + 0.5 * np.exp(-0.5 * ((lf - np.log2(fc * 2.6)) / 0.9) ** 2); mag /= np.sqrt((mag ** 2).sum())
        out[i * H:i * H + W] += np.fft.irfft(mag * (r.standard_normal(len(f)) + 1j * r.standard_normal(len(f)))) * win
    x = out[W // 2:W // 2 + n]; u = np.linspace(0, 1, n); x = x * np.where(u < 0.52, np.sin(np.pi / 2 * u / 0.52), np.cos(np.pi / 2 * (u - 0.52) / 0.48)) ** 2
    return 0.85 * x / max(1e-9, float(np.max(np.abs(x))))


def pin_drop(seed):
    n = int(SR * 0.9)
    t = np.arange(n) / SR
    thump = np.sin(2 * np.pi * (90 * t - 40 * t ** 2)) * np.exp(-t * 18)
    ping = np.sin(2 * np.pi * 1320 * t) * np.exp(-t * 7) * 0.35 + np.sin(2 * np.pi * 1980 * t) * np.exp(-t * 9) * 0.15
    return thump + ping


def hit(seed):
    n = int(SR * 1.6)
    t = np.arange(n) / SR
    return np.sin(2 * np.pi * (70 * t - 18 * t ** 2)) * np.exp(-t * 4) + _band(n, 200, 5000, seed) * np.exp(-t * 14) * 0.5


# ----------------------------------------------------------------- análisis de escenas
def lightning_onsets(dur: float) -> list[float]:
    """Mismo criterio que World.tsx: destello cuando sin(t·7.3)>0.96 o sin(t·3.1+1)>0.985."""
    out, on = [], False
    for k in range(int(dur * 60)):
        t = k / 60
        now = math.sin(t * 7.3) > 0.96 or math.sin(t * 3.1 + 1) > 0.985
        if now and not on and (not out or t - out[-1] > 1.6):
            out.append(t)
        on = now
    return out


def scene_layers(v: dict) -> dict:
    """Qué suena en una escena, deducido de lo que se ve."""
    kind = v.get("kind")
    L: dict = {"beds": [], "events": []}
    if kind == "map":
        L["beds"].append(("wind", 0.10))
        return L
    if kind == "card":
        L["events"].append(("hit", 0.15, 0.55))
        return L
    if kind == "info":
        if not any(str(b.get("bg") or v.get("bg") or "").startswith("toon_") for b in v.get("beats") or [{}]):   # en los sitios 3D, cada uno lleva su ambiente (ambience.py); aquí el salón y la oficina sonaban a viento (25-12-2026)
            L["beds"].append(("wind", 0.06))
        return L
    if kind == "inv":   # el ambiente de cada decorado lo pone sfx2 (radio, mar, cabina); aquí solo un fondo muy bajo
        L["beds"].append(("wind", 0.04))
        return L
    if kind != "world":
        return L
    fx = {f.get("type"): f for f in v.get("fx", [])}
    sky = v.get("sky", "day")
    actors = v.get("actors", [])
    water = v.get("water")
    tunnels = bool(v.get("tunnels"))
    diving = any(a.get("pose") in ("dive", "swim") for a in actors)
    in_tunnel_water = bool(water and water.get("inTunnelsOnly"))
    if "rain" in fx:
        L["beds"].append(("rain", 0.30))
    if sky == "storm" or "snow" in fx or v.get("mountain"):
        L["beds"].append(("wind_strong" if (sky == "storm" or "snow" in fx) else "wind", 0.20))
    if "lightning" in fx:
        L["events"].append(("lightning", 0, 0.65))
    if diving and (in_tunnel_water or v.get("seabed")):
        L["beds"].append(("underwater", 0.55))
        L["beds"].append(("bubbles", 0.18))
    elif water and not in_tunnel_water:
        L["beds"].append(("sea", 0.32 if "waves" in fx else 0.2))
    elif in_tunnel_water:
        L["beds"].append(("sea", 0.07))   # agua quieta en el sifón: chapoteo muy suave
    if tunnels and not diving:
        L["beds"].append(("cave", 0.32))
    if "fire" in fx or any(vh.get("fire") for vh in v.get("vehicles", [])):
        L["beds"].append(("fire", 0.22))
    if "bubbles" in fx and not diving:
        L["beds"].append(("bubbles", 0.14))
    for f in v.get("fx", []):
        ty = f.get("type")
        if ty in ("steam", "leak"):
            L["beds"].append(("hiss", 0.16))
        elif ty == "gas_cloud":
            L["beds"].append(("hiss_dark", 0.08))
        elif ty == "radiation":
            L["beds"].append(("geiger", 0.22))
        elif ty == "embers" and "fire" not in fx:
            L["beds"].append(("fire", 0.12))
        elif ty == "alarm":
            L["beds"].append(("alarm", 0.12))
        elif ty in ("sandstorm", "blizzard"):
            L["beds"].append(("wind_strong", 0.32))
        elif ty == "underwater" and not diving:
            L["beds"].append(("underwater", 0.45))
        elif ty == "splash":
            L["events"].append(("splash", f.get("start", 0), 0.7))
        elif ty == "sonar":
            L["events"].append(("sonar", f.get("start", 0), 0.35))
        elif ty == "tsunami":
            L["events"].append(("roar", f.get("start", 0), 0.9, max(2.0, (f.get("end") or f.get("start", 0) + 4) - f.get("start", 0) + 1)))
        elif ty == "mudflow":
            L["events"].append(("shake", f.get("start", 0), 0.6, max(1.5, (f.get("end") or f.get("start", 0) + 3) - f.get("start", 0))))
        elif ty == "crack":
            L["events"].append(("crack", f.get("start", 0), 0.6))
        elif ty == "decompression":
            L["events"].append(("roar", f.get("start", 0), 0.7, 2.5))
    for vh in v.get("vehicles", [])[:2]:
        L["beds"].append(("engine:" + vh.get("type", ""), 0.16, vh.get("when")))   # suena solo mientras se mueve
    for f in v.get("fx", []):
        if f.get("type") == "explosion":
            L["events"].append(("boom", f.get("start", 0), 0.95))
        elif f.get("type") == "shake":
            L["events"].append(("shake", f.get("start", 0), 0.7, (f.get("end") or f.get("start", 0) + 1.5) - f.get("start", 0)))
        elif f.get("type") == "debris":
            L["events"].append(("rubble", f.get("start", 0) + (0.25 if f.get("burst") else 0.45), 0.7))
        elif f.get("type") == "flash":
            L["events"].append(("hit", f.get("start", 0), 0.6))
    if v.get("building", {}).get("collapse"):
        c = v["building"]["collapse"]
        L["events"].append(("shake", c[0], 0.9, max(0.8, c[1] - c[0] + 1)))
    return L


def bed(name: str, n: int, seed: int) -> np.ndarray:
    if name == "rain":
        return rain(n, seed)
    if name == "wind":
        return wind(n, seed)
    if name == "wind_strong":
        return wind(n, seed, strong=True)
    if name == "sea":
        return sea(n, seed)
    if name == "underwater":
        return underwater(n, seed)
    if name == "bubbles":
        return bubbles(n, seed)
    if name == "cave":
        return cave(n, seed)
    if name == "fire":
        return fire(n, seed)
    if name == "hiss":
        return hiss(n, seed)
    if name == "hiss_dark":
        return hiss(n, seed, dark=True)
    if name == "geiger":
        return geiger(n, seed)
    if name == "alarm":
        return alarm_beeps(n, seed)
    if name.startswith("engine:"):
        return engine(n, seed, name.split(":", 1)[1])
    return np.zeros(n)


def _toon_accents(buf: np.ndarray, scene: dict, si: int, fps: int) -> None:
    """Un acento por movimiento real y un toque en la palabra destacada del remate."""
    from .validate import _norm

    start = scene["start"] / fps
    end = start + scene["frames"] / fps
    beats = scene["visual"]["beats"]
    last_sound = -1.0
    for k, b in enumerate(beats):
        at = start + b.get("at", 0.0)
        if at >= end:
            break
        seed = si * 101 + k
        # Duraciones de applyMove en Toon3D. InfoScene anula el primer latigazo del vídeo.
        if b.get("cam") == "whip" and (si or k):
            last_sound = at
            _place(buf, whoosh(seed, 0.25), at, 0.38, pan=0.15)
        elif b.get("cam") == "crash" and b.get("insert"):
            last_sound = max(at, min(at + 0.22, end - 1 / fps))
            _place(buf, hit(seed), last_sound, 0.48)
        elif b.get("tone") == "red" or b.get("shake") or b.get("flash"):
            last_sound = at
            _place(buf, hit(seed), at, 0.40)

    # El titular puede resumir el chiste. Solo sonar si el narrador pronuncia la palabra
    # final de «hi», en el último plano, separada del ataque de cámara o del golpe.
    last = beats[-1]
    hi = str(last.get("hi") or "").split()
    key = _norm(hi[-1]) if hi else ""
    if len(key) < 3 and not key.isdigit():
        return
    after = max(start + last.get("at", 0.0), last_sound + 0.35)
    for word in reversed(scene.get("words", [])):
        t = word["s"] / fps
        if after <= t < end and _norm(word["w"]) == key:
            _place(buf, accent(si), t, 0.24)
            break


def accent(si: int) -> np.ndarray:
    """El toque en la palabra del remate. No siempre el mismo (26-12-2026): el «plin» sonaba igual en cada escena, siete veces en medio minuto."""
    from . import piece_sounds as P
    return (pin_drop, P.clink, P.HIT["ding"])[si % 3](si)


def _js_rnd(n: float) -> float:
    """= rnd() de Atmos.ts (relámpagos deterministas)."""
    x = math.sin(n * 91.3458 + 17.17) * 47453.5453
    return x - math.floor(x)


def storm_flashes(t0: float, t1: float) -> list[float]:
    """Destellos de la tormenta 3D entre t0 y t1 (segundos de escena), igual que flash() en Atmos.ts."""
    out = []
    for k in range(max(0, int(t0 // 2.6) - 1), int(t1 // 2.6) + 1):
        at = k * 2.6 + 0.6 + 1.2 * _js_rnd(k + 77)
        if t0 <= at < t1:
            out.append(at)
    return out


def _toon_weather(buf: np.ndarray, scene: dict, si: int, fps: int) -> list[tuple[float, str]]:
    """Clima del humor 3D (18-12-2026): lluvia, tormenta con truenos en cada relámpago, viento, nieve y grillos de noche, en el tramo
    de cada beat que lleva `weather` o `time_of_day: night`. Devuelve [(segundo, sonido)] para las pruebas."""
    start = scene["start"] / fps
    end = start + scene["frames"] / fps
    beats = (scene.get("visual") or {}).get("beats") or []
    done = []
    from .validate import _toon_base, indoor_sets
    inside = indoor_sets() if any(b.get("weather") for b in beats) else set()   # dentro de casa, la lluvia se oye al otro lado del cristal
    for k, b in enumerate(beats):
        w, tod = b.get("weather"), b.get("time_of_day")
        if not w and tod != "night":
            continue
        far = 0.45 if _toon_base(str(b.get("bg") or (scene.get("visual") or {}).get("bg") or "")) in inside else 1.0
        a = float(b.get("at", 0.0))
        z = float(beats[k + 1].get("at", 0.0)) if k + 1 < len(beats) else scene["frames"] / fps
        n = int((z - a) * SR)
        if n <= int(0.1 * SR):
            continue
        env = np.ones(n)
        nf = min(int(0.12 * SR), n // 3)
        env[:nf] = np.linspace(0, 1, nf)
        env[-nf:] = np.linspace(1, 0, nf)
        seed = 7000 + si * 31 + k
        layers = []
        if w == "rain":
            layers = [("rain", _rec("rain", rain(n, seed), seed), 0.16)]
        elif w == "storm":
            layers = [("rain", _rec("rain", rain(n, seed), seed), 0.22), ("wind", _rec("wind_strong", wind(n, seed + 1, strong=True), seed + 1), 0.12)]
            for j, t in enumerate(storm_flashes(a, z)):
                _place(buf, _rec_hit("thunder", thunder(seed + j, close=True), seed + j), start + t + 0.05, 0.42 * (0.6 if far < 1 else 1), pan=0.3 * math.sin(j + si))
                done.append((round(start + t, 2), "thunder"))
        elif w == "wind":
            layers = [("wind", _rec("wind_strong", wind(n, seed, strong=True), seed), 0.18)]
        elif w == "snow":
            layers = [("wind", _rec("wind", wind(n, seed), seed), 0.07)]
        if tod == "night" and w not in ("rain", "storm"):
            layers.append(("crickets", _rec("crickets", crickets(n, seed + 5), seed + 5), 0.06))
        for name, x, g in layers:
            _place(buf, x * env, start + a, g * far)
            done.append((round(start + a, 2), name))
    return done



# ------------------------------------------------- efectos grabados (Lumina SFX, 19-12-2026)
def _rec(name: str, synth: np.ndarray, seed: int) -> np.ndarray:
    """Fondo grabado `name` al nivel de la síntesis; sin grabación, la síntesis."""
    from . import sfx_lib
    return sfx_lib.bed(name, len(synth), seed, synth)


def _rec_hit(name: str, synth: np.ndarray, seed: int) -> np.ndarray:
    """Golpe grabado con el mismo pico que la síntesis; sin grabación, la síntesis."""
    from . import sfx_lib
    peak = float(np.max(np.abs(synth))) if len(synth) else 0.9
    x = sfx_lib.hit(name, seed, peak or 0.9)
    return synth if x is None else x


STEP_K, STEP_MS, STEP_RAMP, WALK_BRISK, SCREEN_M = {"walk": 6.0, "run": 3.5}, {"walk": 1.3, "run": 3.4, "waddle": 0.8}, 0.25, 2.3, 3.1   # = Gait.ts (rad/m) y travelWorld
STEP_PH, STOP_S = 0.9, {"walk": 0.24, "run": 0.36}   # = Gait.cycleOf (por dónde empieza el ciclo) y Gait.STOP_WALK / STOP_RUN
FALL_AT = 0.38   # s: cuándo da con la espalda en el suelo (= Gestures.ts)


# Cada ánimo, su paso (27-12-2026; = v y k de Gait.WALKS y Gait.RUNS): lo deprisa que va y lo cortos que son los pasos. El que no está, como el normal
STEP_MOOD = {"walk": {"happy": (1.05, 0.94), "smug": (0.92, 0.86), "angry": (1.25, 1.02), "sad": (0.72, 1.12), "scared": (0.8, 1.55), "stoned": (0.8, 0.88), "drunk": (0.85, 0.96), "hungover": (0.66, 1.15), "evil": (0.8, 0.98)},
             "run": {"happy": (1, 0.86), "scared": (1.08, 1.24), "angry": (1.05, 1.04), "sad": (0.78, 1.08), "smug": (0.8, 1.02), "stoned": (0.88, 0.9), "drunk": (0.96, 0.94), "hungover": (0.75, 1.1), "evil": (0.95, 1.25)}}
STEP_AS = {"love": "happy", "cry": "sad", "bored": "sad", "shock": "scared", "disgust": "angry"}
STEP_LOUD = {"angry": 1.5, "scared": 0.5, "evil": 0.5, "sad": 0.8, "drunk": 1.2, "hungover": 0.75}   # a pisotones, de puntillas, a escondidas, arrastrando los pies


def _both_go(b: dict) -> bool:
    """Van dos andando o corriendo en el mismo plano."""
    g = b.get("graphic")
    return sum(isinstance(x, dict) and x.get("type") == "mascot" and x.get("pose") in ("walk", "run") for x in (g if isinstance(g, list) else [g])) > 1


def _go(pose: str, h: dict, dur: float, even: bool) -> tuple[float, float, float, float]:
    """(radianes por metro, m/s, metros hasta donde se para o 0, segundos que tarda en frenar) = travelWorld."""
    walk = pose == "walk"
    k, v = STEP_K["walk" if walk else "run"], STEP_MS["waddle" if walk and h.get("gait") == "waddle" else "walk" if walk else "run"]
    if h and not h.get("gait") and not h.get("ride"):   # sin ánimo en el guion, InfoScene pone «smug»; `even`: van dos andando, al mismo paso
        m = str(h.get("mood") or "smug")
        kv, kk = STEP_MOOD["walk" if walk else "run"].get(STEP_AS.get(m, m), (1, 1))
        k, v = k * kk, v * (1 if even else kv)
    base = v
    pts = [(float(q[0]), float(q[1]) if len(q) > 1 and q[1] is not None else 0.0) for q in h.get("path") or [] if isinstance(q, (list, tuple)) and q]
    length = sum(math.hypot((b[0] - a[0]) * SCREEN_M, b[1] - a[1]) for a, b in zip(pts, pts[1:]))
    if walk and length and h.get("gait") != "waddle" and dur:
        v = min(WALK_BRISK, max(v, length / max(0.5, dur - 0.15)))
        k *= math.sqrt(base / v) if v > base else 1.0
    elif not walk and length and dur and v < STEP_MS["run"] and not h.get("ride"):
        v = min(STEP_MS["run"], max(v, length / max(0.5, dur - 0.15)))
    end = STOP_S["walk" if walk else "run"]
    return k, v, length, end if pose != "fall" and not h.get("ride") and length > v * (STEP_RAMP + end) / 2 else 0.0


def arrive_time(pose: str, h: dict, dur: float = 0.0, even: bool = False) -> float | None:
    """Segundo en que llega a donde va (o None si no va a ningún sitio)."""
    _, v, length, end = _go(pose, h, dur, even)
    return length / v + (STEP_RAMP + end) / 2 if length else None


def step_times(pose: str, stop: float, h: dict | None = None, dur: float = 0.0, even: bool = False) -> list[float]:
    """Instantes (s del beat) en que cada pie TOCA el suelo, calculados con el mismo andar que se ve (24-12-2026: los pasos sonaban a ritmo
    fijo desde 0,08 s y no coincidían con los pies; con el paso apretado, menos). Medio ciclo = un paso; arranca en STEP_RAMP y, al llegar, frena.
    27-12-2026: sonaban 0,15 s tarde andando y 0,1 corriendo (faltaba STEP_PH, por dónde va el ciclo al arrancar)."""
    k, v, length, end = _go(pose, h or {}, dur, even)
    if length:
        stop = min(stop, length / v + (STEP_RAMP + end) / 2 + 0.05)
    out: list[float] = []
    n = 0
    while True:
        d = ((n + 0.5) * math.pi - STEP_PH) / k
        n += 1
        if length and d > length:
            return out
        if d < v * STEP_RAMP / 2:
            t = math.sqrt(2 * STEP_RAMP * d / v)
        elif end and d > length - v * end / 2:
            t = length / v + (STEP_RAMP + end) / 2 - math.sqrt(2 * end * (length - d) / v)
        else:
            t = d / v + STEP_RAMP / 2
        if t >= stop:
            return out
        out.append(t)


def stroll_k(speed: float, pose: str, mood: str = "neutral") -> float:
    """Lo cortos que son los pasos a esa velocidad y con ese ánimo (= `gaitK` de Gait.stroll)."""
    kind = "walk" if pose == "walk" else "run"
    kv, kk = STEP_MOOD[kind].get(STEP_AS.get(mood, mood), (1, 1))
    return kk * min(1.5 if kind == "walk" else 1.9, max(0.7 if kind == "walk" else 0.8, math.sqrt(STEP_MS[kind] * kv / max(0.2, speed))))


def _ramps(far: float, span: float, pose: str, first: bool, last: bool) -> tuple[float, float, float]:
    r0, r1 = min(0.22, span * 0.25) if first else 0.0, min(STOP_S["walk" if pose == "walk" else "run"], span * 0.3) if last else 0.0
    return r0, r1, far / max(0.05, span - (r0 + r1) / 2)


def stroll_times(far: float, span: float, pose: str, mood: str = "neutral", first: bool = False, last: bool = True, before: float = 0.0) -> list[float]:
    """Las pisadas de un actor con la actuación escrita (`seq` con `to`): anda `far` metros en `span` segundos (= Gait.stroll). `first`/`last`: arranca o frena. `before`: lo que ya traía andado sin pararse (zancadas, `stroll_far`)."""
    r0, r1, top = _ramps(far, span, pose, first, last)
    K = STEP_K["walk" if pose == "walk" else "run"]; k = K * stroll_k(top, pose, mood); ph = STEP_PH + before * K
    out: list[float] = []
    n = math.ceil(ph / math.pi - 0.5)
    while (d := ((n + 0.5) * math.pi - ph) / k) < far:
        n += 1
        out.append(math.sqrt(2 * r0 * d / top) if d < top * r0 / 2 else span - math.sqrt(2 * r1 * (far - d) / top) if d > far - top * r1 / 2 else d / top + r0 / 2)
    return out


def stroll_at(far: float, span: float, t: float, pose: str, first: bool, last: bool) -> float:
    """Por dónde va (metros) a los `t` segundos de ese tramo (= `w * D` de Gait.stroll)."""
    r0, r1, top = _ramps(far, span, pose, first, last); u = min(span, max(0.0, t))
    return top * u * u / (2 * r0) if u < r0 else far - top * (span - u) ** 2 / (2 * r1) if u > span - r1 else top * (u - r0 / 2)


def stroll_far(far: float, span: float, pose: str, mood: str = "neutral", first: bool = False, last: bool = True) -> float:
    """Lo andado en ese tramo, en zancadas: de ahí sigue el siguiente si no se para (= `walked` de KitSets.play)."""
    return far * stroll_k(_ramps(far, span, pose, first, last)[2], pose, mood)


STEP_HZ = {"walk": 2.5, "run": 3.8}   # pasos por segundo = cadencia de Toon3D (WALK_K 6,0 y 3,5 rad/m a 1,3 y 3,4 m/s; 21-12-2026)
DROP_SFX = {"boxes": "box", "presents": "box", "pizza": "box", "balls": "ball", "cans": "ball", "suitcases": "box"}


def _hero(b: dict) -> dict:
    g = b.get("graphic")
    for x in (g if isinstance(g, list) else [g] if isinstance(g, dict) else []):
        if isinstance(x, dict) and x.get("type") == "mascot":
            return x
    return {}


def _hits(buf, out, names_at, seed, start):
    from . import sfx_lib
    for nm, at, g in names_at:
        x = sfx_lib.hit(nm, seed, 0.9)
        if x is not None:
            _place(buf, x, start + at, g)
            out.append((round(start + at, 2), nm))


# ------------------------------------------------- viralidad (19-12-2026)
def rewind(seed: int) -> np.ndarray:
    """Rebobinado de cinta: barrido que sube de tono deprisa."""
    n = int(SR * 0.45); t = np.arange(n) / SR
    f = 300 + 2600 * (t / t[-1]) ** 2
    return (np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.35 + _band(n, 1500, 8000, seed) * 0.4) * np.sin(np.linspace(0, np.pi, n))


def _toon_viral(buf: np.ndarray, scene: dict, si: int, fps: int) -> list[tuple[float, str]]:
    """Golpe de zoom de los tramos largos (nudges) y el avance del clímax (golpe al empezar y rebobinado)."""
    start = scene["start"] / fps; v = scene.get("visual") or {}; out = []
    for k, n in enumerate(v.get("nudges") or []):
        _place(buf, whoosh(si * 29 + k, 0.22), start + n - 0.1, 0.16, pan=0.3 * (1 if k % 2 else -1)); out.append((round(start + n, 2), "nudge"))
    if v.get("teaser_s"):
        _place(buf, hit(si + 901), 0.0, 0.45); out.append((0.0, "teaser_hit"))
        _place(buf, rewind(si + 903), max(0.0, float(v["teaser_s"]) - 0.4), 0.3); out.append((round(float(v["teaser_s"]) - 0.4, 2), "rewind"))
    return out


# ------------------------------------------------- acciones narradas (Stage3D, 19-12-2026)
def applause(dur: float, seed: int) -> np.ndarray:
    """Aplauso: muchas palmadas cortas al azar sobre un fondo de manos, con ataque y caída suaves."""
    n = int(SR * dur); r = _rng(seed); x = _band(n, 900, 7000, seed) * 0.25
    for _ in range(int(dur * 38)):
        a = int(r.uniform(0, max(1, n - 900))); m = min(900, n - a); tt = np.arange(m) / SR
        x[a:a + m] += _band(m, 1200, 6500, seed + a)[:m] * np.exp(-tt * 70) * r.uniform(0.4, 1.0)
    e = np.minimum(1, np.minimum(np.arange(n) / (0.15 * SR), (n - np.arange(n)) / (0.4 * SR)))
    return _rec("applause", x, seed) * e * 0.6   # un aplauso de verdad (26-12-2026): el de antes sonaba a petardos


def knock(seed: int) -> np.ndarray:
    """Golpe de mazo de juez: madera seca."""
    n = int(SR * 0.35); t = np.arange(n) / SR
    return np.sin(2 * np.pi * (420 * t - 300 * t ** 2)) * np.exp(-t * 30) + _band(n, 600, 4000, seed) * np.exp(-t * 60) * 0.6


def sparkle(seed: int) -> np.ndarray:
    """Destello del anillo o del trofeo: tres notas agudas."""
    n = int(SR * 0.9); t = np.arange(n) / SR; x = np.zeros(n)
    for j, f in enumerate((1760, 2349, 2960)):
        a = int(j * 0.07 * SR); tt = t[: n - a]; x[a:] += np.sin(2 * np.pi * f * tt) * np.exp(-tt * 6) * 0.4
    return x


def click(seed: int) -> np.ndarray:
    """Clic metálico (esposas)."""
    n = int(SR * 0.25); t = np.arange(n) / SR
    return _band(n, 2500, 9000, seed) * np.exp(-t * 90) + np.sin(2 * np.pi * 3100 * t) * np.exp(-t * 40) * 0.3


STAGE_SFX = {"bang": "knock", "clap": "applause", "cheer": "applause"}


def stage_steps(spec: str, dur: float) -> list[tuple[float, dict]]:
    """Los mismos pasos y tiempos que stageStep (Stage3D.ts): [(segundo dentro del beat, paso)]."""
    from .validate import STAGES
    kind, _, want = spec.partition(":")
    d = STAGES.get(kind)
    if not d:
        return []
    if want:
        return [(0.0, next((x for x in d["steps"] if x["n"] == want), d["steps"][0]))]
    steps = d["steps"]; n = max(1, min(len(steps), int(max(dur, 0.9) // 0.9)))
    pick = list(range(len(steps))) if n >= len(steps) else [len(steps) - 1] if n == 1 else [round(j * (len(steps) - 1) / (n - 1)) for j in range(n)]
    seg = max(dur, 0.9) / n
    return [(j * seg, steps[i]) for j, i in enumerate(pick)]


def _toon_stage(buf: np.ndarray, scene: dict, si: int, fps: int) -> list[tuple[float, str]]:
    """Sonido de cada paso de la acción narrada: aplauso cuando la gente aplaude o celebra, golpes del mazo, destello del objeto de
    cerca (anillos, trofeo, diploma), clic de las esposas, pop del confeti."""
    start = scene["start"] / fps
    beats = (scene.get("visual") or {}).get("beats") or []
    out = []
    for k, b in enumerate(beats):
        if not b.get("stage"):
            continue
        a = float(b.get("at", 0.0))
        z = float(beats[k + 1].get("at", 0.0)) if k + 1 < len(beats) else scene["frames"] / fps
        steps = stage_steps(str(b["stage"]), z - a)
        for j, (t0, st) in enumerate(steps):
            t1 = steps[j + 1][0] if j + 1 < len(steps) else z - a
            at, seed = start + a + t0, 9100 + si * 37 + k * 5 + j
            acts = set((st.get("roles") or {}).values())
            if acts & {"clap", "cheer"} or st.get("burst"):
                _place(buf, applause(max(0.6, t1 - t0), seed), at + 0.05, 0.16); out.append((round(at, 2), "applause"))
            if "bang" in acts:
                for q in range(int(max(1, (t1 - t0) * 2.4))):
                    _place(buf, knock(seed + q), at + 0.29 + q / 2.4, 0.5); out.append((round(at + 0.29 + q / 2.4, 2), "knock"))
            if st.get("shot") == "detail":
                if "cuffs" in str(st.get("focus")) or "cop" in str(st.get("focus")):
                    _place(buf, click(seed), at + 0.25, 0.4); out.append((round(at + 0.25, 2), "click"))
                else:
                    _place(buf, sparkle(seed), at + 0.15, 0.22); out.append((round(at + 0.15, 2), "sparkle"))
            if st.get("burst"):
                _place(buf, hit(seed) * 0.5, at, 0.18); out.append((round(at, 2), "pop"))
    return out


def _toon_foley(buf: np.ndarray, scene: dict, si: int, fps: int) -> list[tuple[float, str]]:
    """Pasos grabados al andar/correr (suelo según interior o exterior), resbalón y golpe al caer y caídas de objetos.
    Devuelve [(segundo, sonido)] para las pruebas. Sin grabaciones no añade nada (el vídeo queda como antes)."""
    from . import buzz, sfx_lib
    from .validate import _toon_base, indoor_sets
    start = scene["start"] / fps
    total = scene["frames"] / fps
    beats = (scene.get("visual") or {}).get("beats") or []
    done: list[tuple[float, str]] = []
    indoor = None
    for k, b in enumerate(beats):
        a = float(b.get("at", 0.0))
        z = float(beats[k + 1].get("at", 0.0)) if k + 1 < len(beats) else total
        if b.get("insert") or z - a < 0.2:
            continue
        bg = str(b.get("bg") or (scene.get("visual") or {}).get("bg") or "")
        if not bg.startswith("toon_"):
            continue
        indoor = indoor if indoor is not None else indoor_sets()
        inside = _toon_base(bg) in indoor
        seed = 9100 + si * 37 + k
        h = _hero(b)
        if h and (scene.get("buzz") or h.get("state")):   # borracho pisa como un borracho (buzz.py)
            h = {**h, "mood": buzz.gait_mood(h, scene.get("buzz"))}
        pose = h.get("pose")
        does = str(h.get("does") or "")
        if does == "sit_down":
            _hits(buf, done, [("flop", a + 0.55, 0.1)], seed, start)
        if does.startswith("stairs"):   # cada pie en su peldaño (moves.py)
            from .moves import climb_times
            for j, tt in enumerate(climb_times(z - a, pose == "run")):
                x = sfx_lib.hit("step_wood", seed + j, 0.9)
                if x is None:
                    break
                _place(buf, x, start + a + tt, 0.15 if pose == "run" else 0.12, pan=0.12 * (1 if j % 2 else -1))
                done.append((round(start + a + tt, 2), "step_wood"))
        elif pose in STEP_HZ or (pose == "fall" and h.get("path")):
            surf = ("step_tile" if seed % 2 else "step_wood") if inside else ("step_grass" if seed % 2 else "step_gravel")
            if pose == "fall":
                stop = a + min(z - a - 0.4, float(h.get("move_s") or 1.2))
            else:
                stop = z - 0.05
                if h.get("path") and h.get("move_s"):
                    stop = min(stop, a + float(h["move_s"]))
            mo = str(h.get("mood") or "")
            loud = STEP_LOUD.get(STEP_AS.get(mo, mo), 1.0)
            for j, tt in enumerate(step_times(str(pose), stop - a, h, float(h.get("dur") or z - a), _both_go(b))):
                t = a + tt
                x = sfx_lib.hit(surf, seed + j, 0.9)
                if x is None:
                    break
                _place(buf, x, start + t, (0.10 if pose == "walk" else 0.13) * loud, pan=0.12 * (1 if j % 2 else -1))
                done.append((round(start + t, 2), surf))
            there = arrive_time("run", h, float(h.get("dur") or z - a), _both_go(b)) if pose == "run" and not h.get("ride") else None
            if there is not None and a + there < z:   # frena
                _hits(buf, done, [("skid", a + there - 0.3, 0.15)], seed, start)
        drop = DROP_SFX.get(str(b.get("drop") or ""))
        if drop:
            for j in range(4):
                at = a + 0.35 + j * 0.22
                if at >= z:
                    break
                x = sfx_lib.hit(drop, seed + j, 0.9)
                if x is not None:
                    _place(buf, x, start + at, 0.16 - 0.025 * j, pan=0.35 * (1 if j % 2 else -1))
                    done.append((round(start + at, 2), drop))
    return done

# ----------------------------------------------------------------- pista completa
def build(scenes: list[dict], fps: int, duration: float, lead: float = 0.0, *, cam_sfx: bool = False, punch: bool = False, loop: bool = False, hear: bool = True) -> np.ndarray:
    total = int((duration + 1.0) * SR)
    buf = np.zeros((total, 2))
    fade = 0.35
    taken: list[tuple[float, str]] = []; toons: set[int] = set()   # lo que ya suena en cada segundo y las escenas de dibujos: heard.py pone el resto
    for si, s in enumerate(scenes):
        start = s["start"] / fps
        dur = s["frames"] / fps
        v = s.get("visual", {})
        toon = cam_sfx and v.get("kind") == "info" and bool(v.get("beats")) and (
            (v.get("bg") or "").startswith("toon_") or (v["beats"][0].get("bg") or "").startswith("toon_"))
        if toon:
            toons.add(si)
        L = scene_layers(v)
        a0 = max(0.0, start - fade / 2)
        n = int((dur + fade) * SR)
        if n <= 0:
            continue
        env = np.ones(n)
        nf = int(fade * SR)
        env[:nf] = np.linspace(0, 1, nf)
        env[-nf:] = np.linspace(1, 0, nf)
        for k, (name, gain, *win) in enumerate(L["beds"]):
            x = bed(name, n, seed=1000 * si + 17 * k + 3) * env
            if win and isinstance(win[0], (list, tuple)) and len(win[0]) == 2:
                w0, w1 = (fade / 2 + float(win[0][0])) * SR, (fade / 2 + float(win[0][1]) + 0.4) * SR
                idx = np.arange(n)
                x = x * np.clip(np.minimum((idx - w0) / (0.25 * SR) + 1, (w1 - idx) / (0.4 * SR)), 0, 1)
            pan = 0.15 * math.sin(si * 1.7 + k)
            _place(buf, x, a0, gain, pan)
        for ev in L["events"]:
            name, at, gain = ev[0], ev[1], ev[2]
            if name == "lightning":
                for j, t in enumerate(lightning_onsets(dur)):
                    _place(buf, thunder(si * 50 + j, close=j % 2 == 0), start + t + (0.05 if j % 2 == 0 else 0.6), gain * (1 if j % 2 == 0 else 0.6), pan=0.3 * math.sin(j))
            elif name == "boom":
                _place(buf, boom(si), start + at, gain)
            elif name == "shake":
                _place(buf, rumble_shake(ev[3], si), start + at, gain)
            elif name == "splash":
                _place(buf, splash(si), start + at, gain)
            elif name == "crack":
                _place(buf, crack(si), start + at, gain)
            elif name == "roar":
                _place(buf, roar(si, ev[3]), start + at, gain)
            elif name == "sonar":
                for j in range(int(max(0.0, dur - at) / 2.0) + 1):
                    _place(buf, ping(si + j), start + at + j * 2.0, gain)
            elif name == "rubble":
                _place(buf, rubble(si * 7 + int(at * 10)), start + at, gain)
            elif name == "hit":
                _place(buf, hit(si), start + at, gain)
        if v.get("kind") == "inv":   # investigación: barrido en cada titular, golpe en flash y al entrar cada pantalla de prueba
            for k, b in enumerate(v.get("beats") or []):
                at = float(b.get("at", 0.0))
                if k > 0:
                    _place(buf, whoosh(si * 13 + k, 0.35), start + max(0.0, at - 0.06), 0.2, pan=0.15 * (k % 3 - 1))
                if b.get("flash") or b.get("hi_tone", "red") == "red" and b.get("hi"):
                    _place(buf, hit(si * 17 + k), start + at, 0.35)
                if b.get("screen"):
                    _place(buf, hit(si * 41 + k), start + at + (0.75 if b["screen"].get("stamp") else 0.2), 0.4)
        if v.get("kind") == "info" and v.get("beats"):
            taken += _toon_weather(buf, s, si, fps)
            taken += _toon_foley(buf, s, si, fps)
            from . import foley, spills
            taken += foley.place(buf, s, si, fps)   # sonido de los gestos (24-12-2026)
            taken += spills.place(buf, s, si, fps)   # las caídas: el patinazo, cada golpe y los pajaritos (28-12-2026)
            from . import piece_sounds
            taken += piece_sounds.place(buf, s, si, fps, piece_sounds.last_bg(scenes[si - 1]) if si else "") or []   # lo que pasa en el sitio y la gente (25-12-2026)
            taken += _toon_stage(buf, s, si, fps)
            _toon_viral(buf, s, si, fps)
        if v.get("kind") == "info":   # cada cambio de titular: barrido suave; golpes en tonos de alarma y en impactos
            if toon:
                _toon_accents(buf, s, si, fps)
            for k, b in enumerate(v.get("beats") or []):
                at = float(b.get("at", 0.0))
                if not toon and k > 0:
                    _place(buf, whoosh(si * 13 + k, 0.35), start + max(0.0, at - 0.06), 0.2, pan=0.15 * (k % 3 - 1))
                if not toon and (b.get("tone") == "red" or b.get("shake") or b.get("flash")):
                    _place(buf, hit(si * 17 + k), start + at, 0.45)
                for g in (b.get("graphic") if isinstance(b.get("graphic"), list) else [b.get("graphic")] if b.get("graphic") else []):
                    if g.get("type") == "vehicle" and g.get("motion") in ("land", "crash"):
                        _place(buf, hit(si * 19 + k), start + at + (1.87 if g["motion"] == "land" else 1.5), 0.6 if g["motion"] == "crash" else 0.4)
                    if g.get("type") == "chapter":
                        _place(buf, hit(si * 29 + k), start + at + 0.05, 0.5)
                    if g.get("type") == "radar":
                        for j in range(int(max(0.0, 6.0) / 4.0) + 1):
                            _place(buf, ping(si * 31 + k + j), start + at + 0.3 + j * 4.0, 0.25)
                    if g.get("type") == "map" and (g.get("points") or g.get("routes") or g.get("route")):
                        _place(buf, pin_drop(si * 23 + k), start + at + 0.25, 0.3)
        if v.get("kind") == "map":
            pts = v.get("points", [])
            for i in range(len(pts)):
                t0 = (0.2 if v.get("zoom_in") is False else dur * 0.3) + i * 0.4
                _place(buf, pin_drop(si * 10 + i), start + t0 + 0.3, 0.55, pan=0.2 * (i % 3 - 1))
            if v.get("zoom_in") is not False:
                _place(buf, whoosh(si, 1.2), start, 0.25)
        from cutaway.engine import sfx2
        sfx2.scene_extras(buf, v, si, start, dur)
        if not toon:  # con cam_sfx manda el momento del corte, sin barridos periódicos encima
            sfx2.camera_moves(buf, v, si, start, dur)
        if si > 0:
            sfx2.transition_sound(buf, v, si, start)
    if loop and len(scenes) > 1 and any(s["visual"].get("transition") in sfx2.HUMOR_SOUNDS for s in scenes):   # 25-12-2026: el bucle entra barriendo, y suena
        sfx2.loop_sound(buf, len(scenes), (scenes[-1]["start"] + scenes[-1]["frames"]) / fps)
    if toons and hear:   # se oye lo que se dice (26-12-2026)
        from . import heard
        heard.place(buf, scenes, fps, taken, duration, toons)
    if punch:   # punch_sfx (18-12-2026): efecto de dibujos en la palabra del remate
        from cutaway.engine import stings
        stings.place(buf, scenes, fps, loop)
    return limit(buf[: int(duration * SR)])


def quiet_titles(ep: dict) -> bool:
    """Sin soplido en cada titular (26-12-2026). Los vídeos de humor llevaban un «fshh» en cada frase y otro cada dos segundos, unos cincuenta por minuto, y tapaban lo que de verdad pasa
    (los pasos, la puerta, la vaca). Desde ahora suena lo que se mueve: la cámara cuando da el latigazo, los gestos, las piezas y lo que nombra la frase. `"title_whoosh": true` los devuelve."""
    return ep.get("format") == "humor" and ep.get("title_whoosh") is not True


LIMIT_TOP, LIMIT_KNEE = 0.5, 0.34


def limit(buf: np.ndarray) -> np.ndarray:
    """Tope suave de la pista de efectos (25-12-2026). Antes, si un solo golpe pasaba de 0,5 se bajaba la pista ENTERA en proporción: el
    derrumbe de una casa dejaba casi mudos los pasos, las palmadas y las puertas de todo el vídeo. Ahora solo se aplasta el pico."""
    a = np.abs(buf); over = a > LIMIT_KNEE
    if over.any():
        w = LIMIT_TOP - LIMIT_KNEE
        buf[over] = np.sign(buf[over]) * (LIMIT_KNEE + w * np.tanh((a[over] - LIMIT_KNEE) / w))
    return buf


def write(scenes: list[dict], fps: int, duration: float, dest: Path, *, cam_sfx: bool = False, punch: bool = False, loop: bool = False, hear: bool = True) -> Path:
    x = build(scenes, fps, duration, cam_sfx=cam_sfx, punch=punch, loop=loop, hear=hear)
    pcm = (np.clip(x, -1, 1) * 32767).astype("<i2")
    with wave.open(str(dest), "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())
    return dest
