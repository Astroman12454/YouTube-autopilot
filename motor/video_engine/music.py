"""Música de tensión sintetizada (sin licencias de terceros), pensada para ir muy baja bajo la narración.

Capas: colchón de cuerdas en menor con ataque lento, pulso grave tipo latido, pizzicato tenue
y un "shimmer" agudo disonante que sube al final. Casi todo vive en graves y agudos,
dejando libre la banda de la voz (≈300 Hz–3 kHz).
"""
from __future__ import annotations

import wave
from pathlib import Path

import numpy as np

from . import samples as _samples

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
    if _samples.available():  # bombo orquestal grabado (VCSL, CC0) bajo el golpe sintético de cuerpo grave
        try:
            tt = np.arange(n) / SR
            sub = np.sin(2 * np.pi * (38 + 40 * np.exp(-tt * 18)) * tt) * np.exp(-tt * 3.0)
            return _samples.hit("bassdrum_hit", n) * 1.1 + sub * 0.45
        except Exception:  # noqa: BLE001
            pass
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


# ------------------------------------------------------------- estados de ánimo
def _put(buf_l, buf_r, a, sig, gain=1.0, pan=0.5):
    n = len(buf_l)
    if a >= n or a < 0:
        return
    m = min(n - a, len(sig))
    buf_l[a:a + m] += sig[:m] * gain * (1 - pan) * 2
    buf_r[a:a + m] += sig[:m] * gain * pan * 2


def _kick(m):
    tt = np.arange(m) / SR
    return np.sin(2 * np.pi * (45 + 90 * np.exp(-tt * 35)) * tt) * np.exp(-tt * 7)


def _tom(m, f=95):
    if _samples.available():  # timbal grabado, ligeramente transportado según la altura pedida
        try:
            return _samples.hit("timpani", m, variant=int(f) % 2, ratio=f / 85) * 1.15
        except Exception:  # noqa: BLE001
            pass
    tt = np.arange(m) / SR
    return np.sin(2 * np.pi * (f + 40 * np.exp(-tt * 25)) * tt) * np.exp(-tt * 9)


def _snare(m, rng):
    tt = np.arange(m) / SR
    return (np.diff(rng.uniform(-1, 1, m), prepend=0) * 0.6 + np.sin(2 * np.pi * 190 * tt) * 0.4) * np.exp(-tt * 22)


def _bell(f, m):
    tt = np.arange(m) / SR
    return (np.sin(2 * np.pi * f * tt) + 0.4 * np.sin(2 * np.pi * f * 2.76 * tt) * np.exp(-tt * 6)) * np.exp(-tt * 2.2)


def _piano_low(f, m):
    if _samples.available():  # piano de cola grabado; se apaga algo antes para no empastar bajo la voz
        try:
            tt = np.arange(m) / SR
            return _samples.note("piano", f, m) * np.exp(-tt * 0.7) * 1.6
        except Exception:  # noqa: BLE001
            pass
    tt = np.arange(m) / SR
    return sum(np.sin(2 * np.pi * f * k * tt) / k ** 1.3 for k in range(1, 6)) * np.exp(-tt * 1.4) * np.minimum(1, tt / 0.003)


def _fade(t, duration, fin=1.0, fout=0.5):
    return np.minimum(1, t / fin) * np.minimum(1, np.maximum(duration - t, 0) / fout)


def dread(duration: float, cuts: list[float] | None = None, seed: int = 11) -> np.ndarray:
    """Asesinatos: tensión real. Dron grave disonante, notas sueltas de piano grave, latido lento,
    armónicos de cristal inquietantes, golpe sordo en cada corte y silencio tenso antes del golpe final."""
    rng = np.random.default_rng(seed)
    n = int(duration * SR)
    t = np.arange(n) / SR
    prog = t / max(duration, 1)
    L = np.zeros(n); R = np.zeros(n)
    d = (_soft_saw(41.2, t, 5) + _soft_saw(43.65, t, 5) * 0.9 + np.sin(2 * np.pi * 20.6 * t) * 0.8)
    d *= 0.55 + 0.45 * np.sin(2 * np.pi * 0.07 * t) ** 2
    L += d * 0.15 * (0.6 + 0.5 * prog); R += d * 0.15 * (0.6 + 0.5 * prog)
    # piano grave: notas sueltas de un motivo menor descendente
    motif = [110.0, 103.83, 98.0, 92.5, 87.31, 82.41]
    s, k = 1.2, 0
    while s < duration - 2:
        _put(L, R, int(s * SR), _piano_low(motif[k % len(motif)], int(3.0 * SR)), 0.11, 0.45)
        s += rng.choice([2.4, 3.2, 4.0]); k += 1
    # latido lento (56 → 72 ppm)
    s = 0.6
    while s < duration - 1.5:
        for off, g in ((0.0, 1.0), (0.22, 0.5)):
            m = int(0.45 * SR); tt = np.arange(m) / SR
            hit = np.sin(2 * np.pi * (44 + 30 * np.exp(-tt * 30)) * tt) * np.exp(-tt * 10)
            _put(L, R, int((s + off) * SR), hit, 0.22 * g)
        s += 60 / (56 + 16 * s / duration)
    # cristal: armónicos agudos disonantes que entran y salen
    glass = (np.sin(2 * np.pi * 2093 * t) + np.sin(2 * np.pi * 2217.5 * t)) * (0.5 + 0.5 * np.sin(2 * np.pi * 0.23 * t)) ** 3
    L += glass * 0.012 * (0.4 + prog); R += glass * 0.012 * (0.4 + prog)
    for c in (cuts or []):
        if 1.0 < c < duration - 1.5:
            _put(L, R, int(c * SR), _boom(int(2.2 * SR)), 0.30)
    # silencio tenso + golpe final
    gate = np.where((t > duration - 2.2) & (t < duration - 1.2), 0.25, 1.0)
    L *= gate; R *= gate
    a = int((duration - 1.2) * SR)
    if a > 0:
        _put(L, R, a, _boom(n - a), 0.5)
    st = np.stack([L, R], axis=1) * _fade(t, duration, 0.05, 0.4)[:, None]
    return st / (np.max(np.abs(st)) or 1) * 0.85


def pursuit(duration: float, cuts: list[float] | None = None, seed: int = 21) -> np.ndarray:
    """FBI / persecución / atraco: acción. Bajo en corcheas que empuja, percusión tipo toms y caja,
    golpes de metales en los cortes y subida final. Tempo 118 → 132 ppm."""
    rng = np.random.default_rng(seed)
    n = int(duration * SR)
    t = np.arange(n) / SR
    L = np.zeros(n); R = np.zeros(n)
    bass_notes = [55.0, 55.0, 65.41, 55.0, 58.27, 55.0, 73.42, 69.3]
    s, k = 0.4, 0
    while s < duration - 0.8:
        bpm = 118 + 14 * s / duration
        e = 60 / bpm / 2  # corchea
        p = s / duration
        # bajo staccato
        _put(L, R, int(s * SR), _note(bass_notes[k % 8], int(0.2 * SR), 0.09, 7), 0.20, 0.5)
        # octava aguda en la segunda mitad
        if p > 0.45:
            _put(L, R, int(s * SR), _note(bass_notes[k % 8] * 4, int(0.12 * SR), 0.04, 4), 0.06, 0.3 if k % 2 else 0.7)
        beat = k % 8
        if beat in (0, 3, 6) and p > 0.08:
            _put(L, R, int(s * SR), _kick(int(0.3 * SR)), 0.30)
        if beat in (2, 6) and p > 0.2:
            _put(L, R, int(s * SR), _snare(int(0.2 * SR), rng), 0.16, 0.55)
        if beat == 7 and p > 0.3:
            _put(L, R, int(s * SR), _tom(int(0.3 * SR), 120), 0.20, 0.35)
            _put(L, R, int((s + e / 2) * SR), _tom(int(0.3 * SR), 90), 0.20, 0.65)
        # hi-hat
        hh = np.diff(rng.uniform(-1, 1, int(0.03 * SR)), prepend=0) * np.exp(-np.arange(int(0.03 * SR)) / SR * 160)
        _put(L, R, int(s * SR), hh, 0.05 if k % 2 else 0.08, 0.7)
        s += e; k += 1
    # pads de cuerdas en quintas para dar cuerpo
    pad = _soft_saw(110, t, 5) + _soft_saw(164.81, t, 5) * 0.7
    L += pad * 0.05 * (0.5 + 0.5 * t / duration); R += pad * 0.05 * (0.5 + 0.5 * t / duration)
    # golpes de metales en los cortes
    for c in (cuts or []):
        if 0.8 < c < duration - 1.5:
            m = int(0.7 * SR)
            stab = sum(_note(f, m, 0.18, 8) for f in (110, 130.81, 164.81, 220))
            _put(L, R, int(c * SR), stab, 0.08)
            _put(L, R, int(c * SR), _kick(int(0.4 * SR)), 0.3)
    # subida final y golpe
    rs = duration - 4.5
    rr = np.clip((t - rs) / 3.3, 0, 1) * (t < duration - 1.2)
    riser = (np.sin(2 * np.pi * (200 + 900 * rr ** 2) * t) * 0.5 + np.diff(rng.uniform(-1, 1, n), prepend=0) * 0.5) * rr ** 2
    L += riser * 0.1; R += riser * 0.1
    a = int((duration - 1.2) * SR)
    if a > 0:
        m = n - a
        stab = sum(_note(f, m, 0.5, 8) for f in (55, 110, 130.81, 164.81))
        _put(L, R, a, stab, 0.12)
        _put(L, R, a, _boom(m), 0.5)
    st = np.stack([L, R], axis=1) * _fade(t, duration, 0.05, 0.4)[:, None]
    return st / (np.max(np.abs(st)) or 1) * 0.85


def mystery(duration: float, cuts: list[float] | None = None, seed: int = 31) -> np.ndarray:
    """Casos sin resolver / desapariciones: misterio. Caja de música en menor, colchón suave,
    tic-tac de reloj y un pulso grave que crece."""
    rng = np.random.default_rng(seed)
    n = int(duration * SR)
    t = np.arange(n) / SR
    L = tension_music(duration, 58)[:, 0] * 0.6
    R = L.copy()
    melody = [659.25, 587.33, 523.25, 493.88, 440.0, 493.88, 523.25, 415.3]
    s, k = 1.0, 0
    while s < duration - 1.5:
        _put(L, R, int(s * SR), _bell(melody[k % 8], int(2.0 * SR)), 0.07, 0.35 + 0.3 * (k % 2))
        s += 0.62 if k % 4 != 3 else 1.24; k += 1
    s = 0.0
    while s < duration:
        m = int(0.02 * SR)
        tick = np.diff(rng.uniform(-1, 1, m), prepend=0) * np.exp(-np.arange(m) / SR * 400)
        _put(L, R, int(s * SR), tick, 0.05, 0.2 if int(s * 2) % 2 else 0.8)
        s += 0.5
    for c in (cuts or []):
        if 1.0 < c < duration - 1.5:
            _put(L, R, int(c * SR), _boom(int(1.8 * SR)), 0.18)
    st = np.stack([L, R], axis=1) * _fade(t, duration, 0.05, 0.8)[:, None]
    return st / (np.max(np.abs(st)) or 1) * 0.85


STYLES.update({"dread": lambda d, cuts, bpm: dread(d, cuts),
               "pursuit": lambda d, cuts, bpm: pursuit(d, cuts),
               "mystery": lambda d, cuts, bpm: mystery(d, cuts)})

_KEYWORDS = {
    "dread": ["murder", "killed", "killer", "killing", "poison", "died", "death", "dead", "victims", "strangl",
              "stabb", "serial", "asesin", "muert", "crimen"],
    "pursuit": ["fbi", "hijack", "ransom", "manhunt", "chase", "fugitive", "escape",
                "parachut", "arrest", "agents", "secuestro", "persecuc"],
    "mystery": ["unsolved", "vanished", "disappear", "missing", "unknown", "never seen", "mystery", "desapar", "misterio"],
}


def pick_mood(sb: dict) -> str:
    """Elige la música según la tónica del caso. style.music explícito (dread/pursuit/mystery/tension_v1) manda;
    'auto', 'tension_v2' o vacío → se deduce del título, la narración y el estado judicial."""
    explicit = (sb.get("style") or {}).get("music")
    if explicit in ("dread", "pursuit", "mystery", "tension_v1"):
        return explicit
    case = sb.get("case") or {}
    text = " ".join([case.get("title", ""), case.get("case_id", ""), (sb.get("narration") or {}).get("full_text", "")]).lower()
    score = {m: sum(text.count(w) for w in ws) for m, ws in _KEYWORDS.items()}
    if case.get("judicial_status") == "unsolved":
        score["mystery"] += 1
    order = ["dread", "pursuit", "mystery"]
    return max(order, key=lambda m: (score[m], -order.index(m)))


# ------------------------------------------------------- catálogo ampliado (v3)
def _sine(f, t):
    return np.sin(2 * np.pi * f * t)


def _hat(m, rng, decay=160):
    return np.diff(rng.uniform(-1, 1, m), prepend=0) * np.exp(-np.arange(m) / SR * decay)


def _clap(m, rng):
    tt = np.arange(m) / SR
    env = np.exp(-tt * 30) + 0.6 * np.exp(-np.maximum(tt - 0.012, 0) * 30) * (tt > 0.012)
    return np.diff(rng.uniform(-1, 1, m), prepend=0) * env


def _808(f, m, glide=0.0):
    tt = np.arange(m) / SR
    freq = f * (1 + glide * np.exp(-tt * 12))
    x = np.sin(2 * np.pi * np.cumsum(freq) / SR)
    return np.tanh(x * 1.6) * np.exp(-tt * 1.6) * np.minimum(1, tt / 0.004)


def _pad(freqs, t, detune=1.004):
    return sum(_soft_saw(f, t, 4) + _soft_saw(f * detune, t, 4) for f in freqs) / (2 * len(freqs))


def _chord_bed(L, R, duration, chords, span, gain, detune=1.004, attack=1.2):
    n = len(L)
    s, i = 0.0, 0
    while s < duration:
        a, b = int(s * SR), min(n, int((s + span + 0.8) * SR))
        tt = np.arange(b - a) / SR
        x = _pad(chords[i % len(chords)], tt, detune) * _adsr(b - a, attack, 0.8)
        L[a:b] += x * gain
        R[a:b] += x * gain * 0.95
        s += span
        i += 1


def _finish(L, R, t, duration, fin=0.05, fout=0.5):
    st = np.stack([L, R], axis=1) * _fade(t, duration, fin, fout)[:, None]
    return st / (np.max(np.abs(st)) or 1) * 0.85


def noir(duration, cuts=None, seed=41):
    """Casos antiguos (años 20–50): jazz noir. Contrabajo caminando, escobillas con swing,
    acordes menores con séptima en piano eléctrico y una trompeta con sordina simulada."""
    rng = np.random.default_rng(seed)
    n = int(duration * SR); t = np.arange(n) / SR
    L = np.zeros(n); R = np.zeros(n)
    beat = 60 / 92
    walk = [55.0, 65.41, 73.42, 77.78, 82.41, 77.78, 73.42, 61.74]
    chords = [(220.0, 261.63, 329.63, 392.0), (196.0, 233.08, 293.66, 349.23), (174.61, 220.0, 261.63, 329.63), (164.81, 207.65, 246.94, 293.66)]
    k = 0
    s = 0.0
    while s < duration - 0.3:
        _put(L, R, int(s * SR), _piano_low(walk[k % 8], int(0.6 * SR)) * np.exp(-np.arange(int(0.6 * SR)) / SR * 3), 0.16, 0.45)
        # escobillas: swing (corchea larga-corta)
        _put(L, R, int(s * SR), _hat(int(0.12 * SR), rng, 40), 0.035, 0.7)
        _put(L, R, int((s + beat * 0.66) * SR), _hat(int(0.06 * SR), rng, 90), 0.025, 0.7)
        if k % 4 == 0:
            ch = chords[(k // 4) % 4]
            m = int(beat * 3.5 * SR)
            x = sum(_bell(f, m) * 0.5 + _note(f, m, 0.6, 3) * 0.5 for f in ch)
            _put(L, R, int((s + beat * 0.33) * SR), x, 0.035, 0.35)
        s += beat; k += 1
    # trompeta con sordina: frase larga cada 4 compases
    phrase = [440.0, 392.0, 349.23, 329.63]
    s = beat * 8
    while s < duration - 3:
        for j, f in enumerate(phrase):
            m = int(beat * 1.6 * SR); tt = np.arange(m) / SR
            tone = _soft_saw(f * (1 + 0.006 * np.sin(2 * np.pi * 5.5 * tt)), tt, 6) * _adsr(m, 0.12, 0.3)
            _put(L, R, int((s + j * beat * 1.5) * SR), tone, 0.03, 0.6)
        s += beat * 16
    for c in (cuts or []):
        if 1.0 < c < duration - 1:
            _put(L, R, int(c * SR), _boom(int(1.2 * SR)), 0.12)
    return _finish(L, R, t, duration)


def dark_trap(duration, cuts=None, seed=51):
    """Casos modernos (2000+): trap oscuro. 808 con caída, charles en semicorcheas con redobles,
    palmada en el 3 y melodía de campana en menor."""
    rng = np.random.default_rng(seed)
    n = int(duration * SR); t = np.arange(n) / SR
    L = np.zeros(n); R = np.zeros(n)
    beat = 60 / 140
    bassline = [55.0, 55.0, 51.91, 49.0]
    mel = [659.25, 622.25, 523.25, 493.88, 523.25, 415.3, 440.0, 392.0]
    s, k = 0.0, 0
    while s < duration - 0.3:
        bar = k // 8
        pos = k % 8                       # corcheas dentro de un compás de 4/4 a medio tiempo
        if pos in (0, 3) or (pos == 6 and bar % 2):
            _put(L, R, int(s * SR), _808(bassline[bar % 4], int(0.9 * SR), 0.6 if pos == 0 else 0), 0.30)
            _put(L, R, int(s * SR), _kick(int(0.25 * SR)), 0.22)
        if pos == 4:
            _put(L, R, int(s * SR), _clap(int(0.25 * SR), rng), 0.14, 0.5)
        # charles: semicorcheas, con redoble de fusas cada 2 compases
        rolls = 4 if (pos == 7 and bar % 2) else 2
        for r in range(rolls):
            _put(L, R, int((s + r * beat / 2 / rolls) * SR), _hat(int(0.03 * SR), rng, 220), 0.035, 0.65)
        if pos % 2 == 0:
            _put(L, R, int(s * SR), _bell(mel[(k // 2) % 8], int(0.8 * SR)), 0.04, 0.3)
        s += beat / 2; k += 1
    pad = _pad((110.0, 130.81, 164.81), t, 1.006)
    L += pad * 0.06; R += pad * 0.06
    for c in (cuts or []):
        if 1.0 < c < duration - 1:
            _put(L, R, int(c * SR), _boom(int(1.4 * SR)), 0.14)
    return _finish(L, R, t, duration)


def heist(duration, cuts=None, seed=61):
    """Atracos, estafas y golpes ingeniosos: groove con bajo funk, acordes de piano eléctrico a contratiempo,
    palmadas y redoble de tensión en los cortes. 104 ppm."""
    rng = np.random.default_rng(seed)
    n = int(duration * SR); t = np.arange(n) / SR
    L = np.zeros(n); R = np.zeros(n)
    beat = 60 / 104
    bass = [73.42, 0, 73.42, 87.31, 0, 98.0, 87.31, 65.41]
    stabs = [(293.66, 349.23, 440.0, 523.25), (261.63, 311.13, 392.0, 466.16)]
    s, k = 0.0, 0
    while s < duration - 0.3:
        pos = k % 8
        if bass[pos]:
            _put(L, R, int(s * SR), _note(bass[pos], int(0.22 * SR), 0.08, 8), 0.22, 0.5)
        if pos in (0, 5):
            _put(L, R, int(s * SR), _kick(int(0.25 * SR)), 0.25)
        if pos in (2, 6):
            _put(L, R, int(s * SR), _clap(int(0.2 * SR), rng), 0.12, 0.45)
        if pos in (1, 4, 7):
            ch = stabs[(k // 16) % 2]
            _put(L, R, int(s * SR), sum(_bell(f, int(0.25 * SR)) * np.exp(-np.arange(int(0.25 * SR)) / SR * 12) for f in ch), 0.035, 0.35)
        _put(L, R, int(s * SR), _hat(int(0.03 * SR), rng, 200), 0.03 if pos % 2 else 0.05, 0.7)
        s += beat / 2; k += 1
    for c in (cuts or []):
        if 1.0 < c < duration - 1:
            for r in range(6):
                _put(L, R, int((c - 0.3 + r * 0.05) * SR), _snare(int(0.1 * SR), rng), 0.05 + r * 0.01, 0.5)
    return _finish(L, R, t, duration)


def courtroom(duration, cuts=None, seed=71):
    """Juicios y veredictos: cuerdas orquestales que crecen, timbales y un acorde final rotundo."""
    rng = np.random.default_rng(seed)
    n = int(duration * SR); t = np.arange(n) / SR
    L = np.zeros(n); R = np.zeros(n)
    prog = t / max(duration, 1)
    chords = [(110.0, 164.81, 220.0, 261.63), (87.31, 174.61, 220.0, 261.63), (98.0, 196.0, 246.94, 293.66), (82.41, 164.81, 207.65, 246.94)]
    _chord_bed(L, R, duration, chords, 60 / 70 * 4, 0.25, 1.003, 0.9)
    L *= 0.4 + 0.8 * prog; R *= 0.4 + 0.8 * prog
    beat = 60 / 70
    s, k = 0.0, 0
    while s < duration - 1.5:
        if k % 4 == 0 or (prog[min(int(s * SR), n - 1)] > 0.6 and k % 2 == 0):
            _put(L, R, int(s * SR), _tom(int(0.8 * SR), 70) * 1.2, 0.22)
        s += beat; k += 1
    # redoble de timbal hacia el final
    rs = duration - 4.0
    s = rs
    while s < duration - 1.2:
        g = (s - rs) / 2.8
        _put(L, R, int(s * SR), _tom(int(0.2 * SR), 72), 0.05 + 0.15 * g)
        s += 0.06
    a = int((duration - 1.2) * SR)
    if a > 0:
        m = n - a
        hit = sum(_note(f, m, 0.9, 8) for f in (55, 110, 164.81, 220, 261.63)) + _boom(m)
        _put(L, R, a, hit, 0.25)
    for c in (cuts or []):
        if 1.0 < c < duration - 4:
            _put(L, R, int(c * SR), _tom(int(0.9 * SR), 62), 0.25)
    return _finish(L, R, t, duration)


def cold_case(duration, cuts=None, seed=81):
    """Víctimas, familias y casos que duelen: piano en arpegios lentos y cuerdas cálidas, melancólico."""
    rng = np.random.default_rng(seed)
    n = int(duration * SR); t = np.arange(n) / SR
    L = np.zeros(n); R = np.zeros(n)
    chords = [(220.0, 261.63, 329.63), (174.61, 220.0, 261.63), (130.81, 196.0, 261.63), (196.0, 246.94, 293.66)]
    span = 60 / 72 * 4
    _chord_bed(L, R, duration, [tuple(f / 2 for f in c) for c in chords], span, 0.12, 1.003, 1.5)
    s, k = 0.0, 0
    while s < duration - 0.5:
        ch = chords[int(s // span) % 4]
        f = (ch + tuple(x * 2 for x in ch))[k % 6]
        m = int(2.2 * SR)
        tone = _bell(f, m) * 0.6 + _piano_low(f, m) * 0.4
        _put(L, R, int(s * SR), tone, 0.05, 0.3 + 0.4 * ((k % 6) / 5))
        s += 60 / 72 / 2; k += 1
    return _finish(L, R, t, duration, 0.05, 1.5)


def psycho(duration, cuts=None, seed=91):
    """Asesinos en serie y perfiles psicológicos: caja de música desafinada, susurros de ruido,
    crescendos invertidos y pulsos irregulares."""
    rng = np.random.default_rng(seed)
    n = int(duration * SR); t = np.arange(n) / SR
    L = np.zeros(n); R = np.zeros(n)
    tune = [783.99, 739.99, 659.25, 622.25, 659.25, 587.33, 523.25, 554.37]
    s, k = 0.2, 0
    while s < duration - 1:
        det = 1 + rng.uniform(-0.012, 0.012)
        _put(L, R, int(s * SR), _bell(tune[k % 8] * det, int(1.5 * SR)), 0.06, 0.25 if k % 2 else 0.75)
        s += 0.42 * (1 + 0.25 * np.sin(k * 0.9)); k += 1
    # crescendos invertidos (swells) cada ~4 s
    s = 1.5
    while s < duration - 1:
        m = int(1.8 * SR); tt = np.arange(m) / SR
        sw = (_soft_saw(98.0, tt, 6) + _soft_saw(103.83, tt, 6)) * (tt / tt[-1]) ** 3
        sw[-int(0.03 * SR):] *= np.linspace(1, 0, int(0.03 * SR))
        _put(L, R, int(s * SR), sw, 0.12)
        s += rng.choice([3.5, 4.2, 5.0])
    # susurro: ruido filtrado con trémolo lento
    wh = np.diff(rng.uniform(-1, 1, n), prepend=0) * (0.5 + 0.5 * np.sin(2 * np.pi * 0.3 * t)) ** 4
    L += wh * 0.02; R += np.roll(wh, 900) * 0.02
    # pulso irregular grave
    s = 0.5
    while s < duration - 1:
        m = int(0.4 * SR)
        _put(L, R, int(s * SR), _kick(m), 0.18)
        s += rng.choice([0.9, 1.1, 1.6])
    for c in (cuts or []):
        if 1.0 < c < duration - 1:
            _put(L, R, int(c * SR), _boom(int(1.6 * SR)), 0.2)
    return _finish(L, R, t, duration)


def conspiracy(duration, cuts=None, seed=101):
    """Espionaje, encubrimientos y gobiernos: arpegio de sintetizador ochentero, pulso de bajo y pads fríos. 112 ppm."""
    rng = np.random.default_rng(seed)
    n = int(duration * SR); t = np.arange(n) / SR
    L = np.zeros(n); R = np.zeros(n)
    beat = 60 / 112
    arps = [(220.0, 261.63, 329.63, 440.0), (174.61, 220.0, 261.63, 349.23), (196.0, 246.94, 293.66, 392.0), (164.81, 207.65, 246.94, 329.63)]
    s, k = 0.0, 0
    while s < duration - 0.3:
        ch = arps[(k // 32) % 4]
        f = ch[[0, 1, 2, 3, 2, 1][k % 6]]
        _put(L, R, int(s * SR), _note(f, int(0.14 * SR), 0.05, 6), 0.06, 0.3 if k % 2 else 0.7)
        if k % 2 == 0:
            _put(L, R, int(s * SR), _note(ch[0] / 2, int(0.18 * SR), 0.07, 6), 0.12, 0.5)
        if k % 8 == 0:
            _put(L, R, int(s * SR), _kick(int(0.3 * SR)), 0.2)
        s += beat / 4; k += 1
    _chord_bed(L, R, duration, [tuple(f / 2 for f in a[:3]) for a in arps], beat * 8, 0.08, 1.007, 1.5)
    for c in (cuts or []):
        if 1.0 < c < duration - 1:
            _put(L, R, int(c * SR), _boom(int(1.4 * SR)), 0.15)
    return _finish(L, R, t, duration)


STYLES.update({
    "noir": lambda d, cuts, bpm: noir(d, cuts),
    "dark_trap": lambda d, cuts, bpm: dark_trap(d, cuts),
    "heist": lambda d, cuts, bpm: heist(d, cuts),
    "courtroom": lambda d, cuts, bpm: courtroom(d, cuts),
    "cold_case": lambda d, cuts, bpm: cold_case(d, cuts),
    "psycho": lambda d, cuts, bpm: psycho(d, cuts),
    "conspiracy": lambda d, cuts, bpm: conspiracy(d, cuts),
})

MOODS = ["dread", "pursuit", "mystery", "noir", "dark_trap", "heist", "courtroom", "cold_case", "psycho", "conspiracy"]

_KEYWORDS.update({
    "heist": ["heist", "robbery", "robbed", "stole", "stolen", "vault", "con man", "con artist", "fraud", "scam", "swindl",
              "jewel", "museum", "atraco", "estafa", "robo"],
    "courtroom": ["trial", "jury", "verdict", "convicted", "sentenced", "acquitted", "court", "judge", "appeal",
                  "juicio", "jurado", "veredicto", "condena"],
    "cold_case": ["family", "mother", "father", "daughter", "son", "grief", "never came home", "memorial", "justice for",
                  "decades later", "cold case", "familia", "madre"],
    "psycho": ["serial killer", "serial", "obsess", "psycholog", "profil", "stalker", "victims", "letters to police",
               "cipher", "asesino en serie"],
    "conspiracy": ["cia", "kgb", "spy", "espionage", "cover-up", "cover up", "classified", "government", "secret",
                   "intelligence", "conspiracy", "espía", "encubrimiento"],
    "dark_trap": ["cartel", "gang", "drug", "online", "social media", "dark web", "shooting", "instagram", "tiktok"],
})


def _event_year(sb):
    import re as _re
    m = _re.search(r"(1[89]\d\d|20\d\d)", str((sb.get("case") or {}).get("event_date", "")))
    return int(m.group(1)) if m else None


def pick_mood(sb: dict) -> str:  # noqa: F811 — sustituye a la versión de 3 estilos
    """Elige el estilo según la historia. style.music explícito (cualquiera de MOODS o tension_v1) manda;
    'auto', 'tension_v2' o vacío → se puntúa por palabras clave (título, id del caso, narración),
    época del caso y estado judicial."""
    explicit = (sb.get("style") or {}).get("music")
    if explicit in MOODS or explicit == "tension_v1":
        return explicit
    case = sb.get("case") or {}
    text = " ".join([case.get("title", ""), case.get("case_id", ""),
                     (sb.get("narration") or {}).get("full_text", "")]).lower()
    score = {m: float(sum(text.count(w) for w in _KEYWORDS.get(m, []))) for m in MOODS}
    year = _event_year(sb)
    if case.get("judicial_status") == "unsolved":
        score["mystery"] += 1
    if year and year < 1960:
        score["noir"] += 1.5 + 0.3 * (score["dread"] + score["mystery"])   # lo antiguo suena a noir salvo que domine otra cosa
    if year and year >= 2000:
        score["dark_trap"] += 1 + 0.3 * score["dread"]
    order = MOODS
    return max(order, key=lambda m: (score[m], -order.index(m)))


TARGET_RMS_DB = -20.0


def _swells(data: np.ndarray, duration: float, cuts: list[float] | None, style: str) -> np.ndarray:
    """Plato suspendido grabado que crece hasta los cortes principales (como en un tráiler), muy bajo.
    Solo con muestras disponibles; como mucho 3 por pista y nunca en el estilo melancólico."""
    if not _samples.available() or style in ("cold_case",) or not cuts:
        return data
    try:
        sw = _samples.hit("cymbal_swell_short", int(2.2 * SR))
    except Exception:  # noqa: BLE001
        return data
    a = np.max(np.abs(sw)) or 1
    nz = np.argmax(np.abs(sw[::-1]) > a * 0.05)  # final efectivo de la subida
    peak = len(sw) - nz
    out = data.copy()
    level = (np.max(np.abs(data)) or 1) * 0.22
    for c in [c for c in cuts if 2.5 < c < duration - 1][:3]:
        start = int(c * SR) - peak
        if start < 0:
            continue
        m = min(len(sw), len(out) - start)
        out[start:start + m] += (sw[:m] * level)[:, None]
    return out


def _level(data: np.ndarray, style: str) -> np.ndarray:
    """Gancho y nivel homogéneo: golpe grave en el segundo 0 (los primeros segundos deciden si se sigue viendo)
    y todos los estilos al mismo nivel eficaz, con limitador suave."""
    if style not in ("cold_case",):
        m = min(len(data), int(1.6 * SR))
        hit = _boom(m)[:, None] * np.ones((1, 2))
        data = data.copy()
        data[:m] += hit * 0.5 * (np.max(np.abs(data)) or 1)
    rms = np.sqrt(np.mean(data ** 2)) or 1e-9
    data = data * (10 ** (TARGET_RMS_DB / 20) / rms)
    return np.tanh(data * 1.2) / 1.2 * 0.98



# ------------------------------------------------ humor de EE. UU. (Luis, 14-12-2026: referencia @elrizoloco «¿Y si te pierdes en Fabrik?»)
# La referencia lleva un bombo de discoteca constante bajo la voz (medido: graves 30–120 Hz siempre por encima de la voz). Dos fondos:
def club(duration, cuts=None, seed=111):
    """Discoteca/festival: techno a 126 ppm, bombo a negras, bajo en contratiempo con «sidechain», charles y palmas;
    filtro que se abre poco a poco y golpe en cada corte. Pensado para ir por debajo de la voz."""
    rng = np.random.default_rng(seed)
    n = int(duration * SR); t = np.arange(n) / SR; L = np.zeros(n); R = np.zeros(n)
    beat = 60 / 126; roots = [55.0, 55.0, 49.0, 58.27]
    k = 0; s = 0.0
    while s < duration:
        bar = int(k // 4)
        _put(L, R, int(s * SR), _kick(int(0.35 * SR)), 0.42)
        root = roots[bar % 4]
        _put(L, R, int((s + beat / 2) * SR), _808(root, int(beat * 0.45 * SR)), 0.16)          # bajo en contratiempo
        _put(L, R, int((s + beat / 2) * SR), _hat(int(0.05 * SR), rng, 90), 0.07, 0.65)         # charles abierto
        _put(L, R, int((s + beat / 4) * SR), _hat(int(0.02 * SR), rng, 220), 0.03, 0.35)
        if k % 2 == 1:
            _put(L, R, int(s * SR), _clap(int(0.15 * SR), rng), 0.09, 0.5)
        s += beat; k += 1
    # acorde de sintetizador cortado (stab) cada 2 compases, con filtro que se abre
    s = 0.0
    while s < duration - 0.5:
        m = int(0.25 * SR); tt = np.arange(m) / SR; f0 = [220, 261.63, 329.63]
        open_ = 0.3 + 0.7 * min(1.0, s / max(duration, 1))
        stab = sum(np.tanh(np.sin(2 * np.pi * f * tt) * (1 + 4 * open_)) for f in f0) * np.exp(-tt * 9) / 3
        _put(L, R, int((s + beat * 1.5) * SR), stab, 0.05, 0.3 if int(s) % 2 else 0.7)
        s += beat * 8
    for c in (cuts or []):
        if 0.6 < c < duration - 0.8:
            _put(L, R, int(c * SR), _boom(int(0.9 * SR)), 0.18)
    # «sidechain»: todo se agacha un poco en cada bombo (el pulso de discoteca)
    duck = 1 - 0.35 * np.exp(-((t % beat) / 0.09))
    L *= duck; R *= duck
    return _finish(L, R, t, duration)


def stadium(duration, cuts=None, seed=121):
    """Estadio/evento deportivo: pisotón-pisotón-palmada (dos bombos y una palmada), órgano de pabellón y
    «hey!» de público sintético en los cortes."""
    rng = np.random.default_rng(seed)
    n = int(duration * SR); t = np.arange(n) / SR; L = np.zeros(n); R = np.zeros(n)
    beat = 60 / 92; s = 0.0; k = 0
    while s < duration:
        _put(L, R, int(s * SR), _kick(int(0.4 * SR)), 0.4)
        _put(L, R, int((s + beat) * SR), _kick(int(0.4 * SR)), 0.4)
        clap = sum(_clap(int(0.2 * SR), np.random.default_rng(seed + k * 7 + j)) for j in range(5)) / 3   # muchas palmas a la vez
        _put(L, R, int((s + beat * 2) * SR), clap, 0.22)
        s += beat * 4; k += 1
    # órgano: arpegio ascendente «charge» cada 4 tiempos dobles
    notes = [261.63, 329.63, 392.0, 523.25]
    s = beat * 8
    while s < duration - 1.5:
        for i, f in enumerate(notes):
            m = int(0.22 * SR); tt = np.arange(m) / SR
            org = (np.sin(2 * np.pi * f * tt) + 0.5 * np.sin(2 * np.pi * f * 2 * tt) + 0.25 * np.sin(2 * np.pi * f * 3 * tt)) * np.minimum(1, tt / 0.01) * np.exp(-tt * 2)
            _put(L, R, int((s + i * beat / 2) * SR), org, 0.05, 0.4 + 0.2 * (i % 2))
        s += beat * 16
    for c in (cuts or []):
        if 0.8 < c < duration - 0.8:
            m = int(0.25 * SR)
            hey = np.diff(rng.uniform(-1, 1, m), prepend=0) * np.exp(-np.arange(m) / SR * 14) * np.sin(2 * np.pi * 300 * np.arange(m) / SR)
            _put(L, R, int(c * SR), hey, 0.08)
    return _finish(L, R, t, duration)


STYLES.update({"club": lambda d, cuts, bpm: club(d, cuts), "stadium": lambda d, cuts, bpm: stadium(d, cuts)})

def write_track(duration: float, dest: Path, style: str = "dread", cuts: list[float] | None = None,  # noqa: F811
                bpm: float = 64) -> Path:
    fn = STYLES.get(style) or STYLES["dread"]
    data = _swells(fn(duration, cuts, bpm), duration, cuts, style)
    data = _level(data, style)
    pcm = (np.clip(data, -1, 1) * 32767).astype(np.int16)
    dest.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(dest), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())
    return dest
