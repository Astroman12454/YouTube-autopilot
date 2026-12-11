"""ZzFX en Python: sintetizador diminuto de efectos (un solo generador con 20 parámetros).

Portado de ZzFX de Frank Force (https://github.com/KilledByAPixel/ZzFX, licencia MIT, © 2019 Frank Force).
Mismos parámetros y orden que zzfx() en JavaScript, así que sirven los sonidos diseñados en su editor web
(https://killedbyapixel.github.io/ZzFX/): copia la lista de números en `{"type": "zzfx", "params": [...]}`.
La aleatoriedad usa una semilla: el mismo episodio suena siempre igual.
"""
from __future__ import annotations

import math

import numpy as np

SR = 48000

# Efectos con nombre (diseñados para el canal; parámetros en el orden de zzfx()).
PRESETS = {
    # sistemas que se apagan: tono que cae con temblor
    "power_down": [1, 0, 420, .02, .5, .7, 2, 1.6, -2, 0, 0, 0, 0, .1, 0, 0, 0, .6, .2, .2, 900],
    # pitido de aviso doble, seco
    "warning_blip": [.8, 0, 880, 0, .3, .05, 1, 1, 0, 0, 0, 0, .09, 0, 0, 0, 0, 1, 0, 1, 0],
    # descarga eléctrica (cables, rayo cercano)
    "shock": [1, .05, 160, 0, .12, .25, 4, 2.2, 0, 0, 0, 0, .03, .9, 9, .1, 0, .5, .05, .3, 0],
    # golpe sordo contra metal o roca
    "thud": [3, .05, 70, 0, .02, .35, 0, 2, -3, 0, 0, 0, 0, .4, 0, 0, 0, .4, .08, 0, 600],
}


def zzfx(params, seed: int = 0, sr: int = SR) -> np.ndarray:
    p = list(params) + [None] * 21
    d = [1, .05, 220, 0, 0, .1, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0]
    (volume, randomness, frequency, attack, sustain, release, shape, shapeCurve, slide, deltaSlide, pitchJump, pitchJumpTime,
     repeatTime, noise, modulation, bitCrush, delay, sustainVolume, decay, tremolo, filt) = [
        d[i] if p[i] is None else float(p[i]) for i in range(21)]
    rnd = np.random.default_rng(seed).random()
    PI2 = math.pi * 2
    sign = lambda v: -1.0 if v < 0 else 1.0
    slide *= 500 * PI2 / sr / sr; startSlide = slide
    frequency *= (1 + randomness * 2 * rnd - randomness) * PI2 / sr; startFrequency = frequency
    quality = 2; w = PI2 * abs(filt) * 2 / sr
    cosw = math.cos(w); alpha = math.sin(w) / 2 / quality
    a0 = 1 + alpha; a1 = -2 * cosw / a0; a2 = (1 - alpha) / a0
    b0 = (1 + sign(filt) * cosw) / 2 / a0; b1 = -(sign(filt) + cosw) / a0; b2 = b0
    x2 = x1 = y2 = y1 = 0.0
    attack = attack * sr + 9; decay *= sr; sustain *= sr; release *= sr; delay *= sr
    deltaSlide *= 500 * PI2 / sr ** 3; modulation *= PI2 / sr; pitchJump *= PI2 / sr; pitchJumpTime *= sr
    repeatTime = int(repeatTime * sr)
    length = int(attack + decay + sustain + release + delay)
    b = np.zeros(length)
    t = tm = 0.0; j = 1; r = 0; c = 0; s = 0.0
    crush = int(bitCrush * 100)
    for i in range(length):
        c += 1
        if crush == 0 or c % crush == 0:
            if shape > 4: s = 1.0 if (t / PI2 % 1) < shapeCurve / 2 else -1.0
            elif shape > 3: s = math.sin(t ** 3)
            elif shape > 2: s = max(min(math.tan(t), 1), -1)
            elif shape > 1: s = 1 - (2 * t / PI2 % 2 + 2) % 2
            elif shape > 0: s = 1 - 4 * abs(round(t / PI2) - t / PI2)
            else: s = math.sin(t)
            env = (i / attack if i < attack else
                   1 - ((i - attack) / decay) * (1 - sustainVolume) if i < attack + decay else
                   sustainVolume if i < attack + decay + sustain else
                   (length - i - delay) / release * sustainVolume if i < length - delay else 0)
            trem = 1 - tremolo + tremolo * math.sin(PI2 * i / repeatTime) if repeatTime else 1
            s = trem * sign(s) * abs(s) ** shapeCurve * env
            if delay:
                k = int(i - delay)
                s = s / 2 + (0 if delay > i else (1 if i < length - delay else (length - i) / delay) * b[k] / 2)
            if filt:
                y = b2 * x2 + b1 * x1 + b0 * s - a2 * y2 - a1 * y1
                x2, x1 = x1, s; y2, y1 = y1, y; s = y
        b[i] = s
        slide += deltaSlide; frequency += slide
        f = frequency * math.cos(modulation * tm); tm += 1
        t += f + f * noise * math.sin(i ** 5)
        if j:
            j += 1
            if j > pitchJumpTime:
                frequency += pitchJump; startFrequency += pitchJump; j = 0
        if repeatTime:
            r += 1
            if r % repeatTime == 0:
                frequency = startFrequency; slide = startSlide; j = j or 1
    return (b * volume * 0.3).astype(np.float32)
