"""Música de tensión sintetizada (sin licencias de terceros), pensada para ir muy baja bajo la narración.

Capas: colchón de cuerdas en menor con ataque lento, pulso grave tipo latido, pizzicato tenue
y un "shimmer" agudo disonante que sube al final. Casi todo vive en graves y agudos,
dejando libre la banda de la voz (≈300 Hz–3 kHz).
"""
from __future__ import annotations

import wave
from pathlib import Path

import numpy as np

SR = 48000

# progresión en La menor (i – VI – iv – V), en Hz de las fundamentales del acorde
CHORDS = [
    (110.00, 130.81, 164.81),   # Am
    (87.31, 110.00, 130.81),    # F
    (73.42, 87.31, 110.00),     # Dm
    (82.41, 103.83, 123.47),    # E (sensible: tensión)
]


def _soft_saw(freq: float, t: np.ndarray, harmonics: int = 6) -> np.ndarray:
    out = np.zeros_like(t)
    for k in range(1, harmonics + 1):
        out += np.sin(2 * np.pi * freq * k * t + k * 0.7) / (k ** 1.6)
    return out


def _adsr(n: int, attack: float, release: float) -> np.ndarray:
    a = min(int(attack * SR), n // 2)
    r = min(int(release * SR), n // 2)
    env = np.ones(n)
    env[:a] = np.linspace(0, 1, a) ** 2
    env[n - r:] = np.linspace(1, 0, r) ** 2
    return env


def tension_music(duration: float, bpm: float = 64, seed: int = 58) -> np.ndarray:
    rng = np.random.default_rng(seed)
    n = int(duration * SR)
    t = np.arange(n) / SR
    beat = 60 / bpm
    bar = beat * 4
    out_l = np.zeros(n)
    out_r = np.zeros(n)

    # 1) colchón de cuerdas: un acorde cada 2 compases, con leve desafinado estéreo
    span = bar * 2
    i = 0
    start = 0.0
    while start < duration:
        a, b = int(start * SR), min(n, int((start + span + 1.0) * SR))
        tt = t[a:b] - start
        env = _adsr(b - a, 1.8, 1.4)
        vib = 1 + 0.003 * np.sin(2 * np.pi * 5 * tt)
        for f in CHORDS[i % len(CHORDS)]:
            out_l[a:b] += _soft_saw(f * vib, tt) * env * 0.10
            out_r[a:b] += _soft_saw(f * 1.004 * vib, tt) * env * 0.10
        i += 1
        start += span

    # 2) pulso grave tipo latido (doble golpe) en cada pulso, más fuerte en el último tercio
    k = 0
    while k * beat < duration:
        for off, g in ((0.0, 1.0), (0.22, 0.6)):
            s = k * beat + off
            a = int(s * SR)
            m = min(n - a, int(0.5 * SR))
            if m <= 0:
                continue
            tt = np.arange(m) / SR
            hit = np.sin(2 * np.pi * (52 + 30 * np.exp(-tt * 30)) * tt) * np.exp(-tt * 9)
            intensity = 0.55 + 0.45 * min(1.0, s / max(duration * 0.7, 1))
            out_l[a:a + m] += hit * 0.35 * g * intensity
            out_r[a:a + m] += hit * 0.35 * g * intensity
        k += 1

    # 3) pizzicato tenue en semicorcheas aleatorias sobre notas del acorde, en agudo
    s = beat * 2
    while s < duration - 0.3:
        chord = CHORDS[int(s // span) % len(CHORDS)]
        f = rng.choice(chord) * 4
        a = int(s * SR)
        m = min(n - a, int(0.35 * SR))
        tt = np.arange(m) / SR
        pl = np.sin(2 * np.pi * f * tt) * np.exp(-tt * 14) * 0.05
        pan = rng.uniform(0.3, 0.7)
        out_l[a:a + m] += pl * (1 - pan)
        out_r[a:a + m] += pl * pan
        s += beat * rng.choice([0.5, 1.0, 1.5])

    # 4) shimmer agudo disonante (segunda menor) que crece hacia el final
    rise = np.clip((t - duration * 0.55) / max(duration * 0.45, 1), 0, 1) ** 2
    shim = (np.sin(2 * np.pi * 1760 * t) + np.sin(2 * np.pi * 1864.66 * t)) * (0.5 + 0.5 * np.sin(2 * np.pi * 7 * t))
    out_l += shim * rise * 0.018
    out_r += shim * rise * 0.018

    # fundidos de entrada y salida
    fade = np.minimum(1, t / 1.5) * np.minimum(1, (duration - t) / 2.5)
    stereo = np.stack([out_l * fade, out_r * fade], axis=1)
    peak = np.max(np.abs(stereo)) or 1.0
    return stereo / peak * 0.8


def write_music(duration: float, dest: Path, bpm: float = 64) -> Path:
    data = tension_music(duration, bpm)
    pcm = (data * 32767).astype(np.int16)
    dest.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(dest), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())
    return dest


# ------------------------------------------------------------------ tension_v2
def _note(f: float, n: int, decay: float, harmonics: int = 5) -> np.ndarray:
    tt = np.arange(n) / SR
    return _soft_saw(f, tt, harmonics) * np.minimum(1, tt / 0.004) * np.exp(-tt / decay)


def _boom(n: int) -> np.ndarray:
    tt = np.arange(n) / SR
    body = np.sin(2 * np.pi * (38 + 60 * np.exp(-tt * 18)) * tt) * np.exp(-tt * 2.2)
    rng = np.random.default_rng(3)
    crack = np.diff(rng.uniform(-1, 1, n), prepend=0) * np.exp(-tt * 40) * 0.25
    return body + crack


def tension_v2(duration: float, cuts: list[float] | None = None, seed: int = 7) -> np.ndarray:
    """Más tensión: dron disonante (segunda menor), ostinato de cuerdas en semicorcheas que se acelera,
    latido que pasa de 70 a 100 ppm, tic-tac, golpes graves en los cortes de escena y subida final."""
    rng = np.random.default_rng(seed)
    n = int(duration * SR)
    t = np.arange(n) / SR
    prog = np.clip(t / max(duration, 1), 0, 1)          # 0→1 a lo largo del vídeo
    L = np.zeros(n)
    R = np.zeros(n)

    # 1) dron disonante La–Si♭ con batido lento + sub
    drone = (_soft_saw(55.0, t, 4) + _soft_saw(58.27, t, 4) * 0.8) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.11 * t))
    drone += np.sin(2 * np.pi * 27.5 * t) * 0.6
    L += drone * 0.16 * (0.6 + 0.4 * prog)
    R += drone * 0.16 * (0.6 + 0.4 * prog)

    # 2) ostinato staccato (patrón en La frigio) cuya densidad sube con la historia
    pattern = [110.0, 110.0, 130.81, 110.0, 116.54, 110.0, 164.81, 155.56]
    s, k = 0.8, 0
    while s < duration - 0.5:
        p = s / duration
        step = 60 / (96 + 30 * p) / 4                    # semicorcheas de 96 a 126 ppm
        if p > 0.15 or k % 2 == 0:                       # al principio, solo corcheas
            f = pattern[k % len(pattern)] * (2 if p > 0.6 and k % 4 == 3 else 1)
            m = min(n - int(s * SR), int(0.16 * SR))
            note = _note(f, m, 0.045) * (0.10 + 0.08 * p) * (1.15 if k % 4 == 0 else 0.85)
            a = int(s * SR)
            pan = 0.35 if k % 2 else 0.65
            L[a:a + m] += note * (1 - pan) * 2
            R[a:a + m] += note * pan * 2
        s += step
        k += 1

    # 3) latido que se acelera (70 → 100 ppm)
    s = 0.5
    while s < duration - 0.3:
        for off, g in ((0.0, 1.0), (0.2, 0.55)):
            a = int((s + off) * SR)
            m = min(n - a, int(0.45 * SR))
            if m <= 0:
                continue
            tt = np.arange(m) / SR
            hit = np.sin(2 * np.pi * (48 + 34 * np.exp(-tt * 30)) * tt) * np.exp(-tt * 10)
            L[a:a + m] += hit * 0.42 * g
            R[a:a + m] += hit * 0.42 * g
        s += 60 / (70 + 30 * (s / duration))

    # 4) tic-tac de reloj, muy tenue, en agudos
    s = 0.0
    while s < duration:
        a = int(s * SR)
        m = min(n - a, int(0.02 * SR))
        tick = np.diff(rng.uniform(-1, 1, m), prepend=0) * np.exp(-np.arange(m) / SR * 400) * 0.05
        (L if int(s) % 2 else R)[a:a + m] += tick
        s += 0.5

    # 5) golpe grave en cada corte de escena
    for c in (cuts or []):
        if 1.0 < c < duration - 0.5:
            a = int(c * SR)
            m = min(n - a, int(2.0 * SR))
            b = _boom(m) * 0.55
            L[a:a + m] += b
            R[a:a + m] += b

    # 6) subida final (cluster que asciende + ruido) y golpe de cierre
    rs = max(duration - 6.0, duration * 0.7)
    mask = (t >= rs) & (t < duration - 1.2)
    rr = np.clip((t - rs) / max(duration - 1.2 - rs, 0.1), 0, 1) * mask
    riser = (np.sin(2 * np.pi * (220 + 660 * rr ** 2) * t) + np.sin(2 * np.pi * (233 + 700 * rr ** 2) * t)) * 0.5
    riser += np.diff(rng.uniform(-1, 1, n), prepend=0) * 0.6
    L += riser * rr ** 2 * 0.12
    R += riser * rr ** 2 * 0.12
    a = int((duration - 1.2) * SR)
    if a > 0:
        b = _boom(n - a) * 0.9
        L[a:] += b
        R[a:] += b

    fade = np.minimum(1, t / 1.0) * np.minimum(1, (duration - t) / 0.4)
    stereo = np.stack([L * fade, R * fade], axis=1)
    return stereo / (np.max(np.abs(stereo)) or 1.0) * 0.85


STYLES = {"tension_v1": lambda d, cuts, bpm: tension_music(d, bpm),
          "tension_v2": lambda d, cuts, bpm: tension_v2(d, cuts)}


def write_track(duration: float, dest: Path, style: str = "tension_v2", cuts: list[float] | None = None,
                bpm: float = 64) -> Path:
    data = STYLES.get(style, STYLES["tension_v2"])(duration, cuts, bpm)
    pcm = (data * 32767).astype(np.int16)
    dest.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(dest), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())
    return dest
