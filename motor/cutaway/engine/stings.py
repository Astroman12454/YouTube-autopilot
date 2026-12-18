"""Mejora `punch_sfx` (punto 6 de la lista de Luis, 18-12-2026: «golpes y efectos que caigan justo en el remate; en TikTok el
sonido pesa mucho»). Un efecto de dibujos animados por titular, en la palabra exacta del remate («hi») cuando la voz la dice,
elegido por el gesto del protagonista en ese momento:

  panic / scared → bocina          recoil / shock → frenazo de disco      facepalm / sad → silbato que cae
  cheer / happy  → campanita       point / smug   → muelle (boing)        última frase   → ba-dum-tss

Todo sintetizado aquí (sin archivos ni servicios de pago), deterministas y bajos (≤ 0,32) para no tapar la voz; como mucho uno
cada 2 s y nunca encima de otro golpe de cámara (sfx._toon_accents)."""
from __future__ import annotations

import numpy as np

from .sfx import SR, _env, _place, _rng


def _peak(f):
    """Todos los efectos salen con el mismo pico (0,9): el volumen lo decide _place, no el ruido de cada síntesis."""
    def g(seed: int) -> np.ndarray:
        x = f(seed)
        m = float(np.abs(x).max())
        return x * (0.9 / m) if m > 0 else x
    g.__name__ = f.__name__
    return g


def _t(d: float) -> np.ndarray:
    return np.arange(int(d * SR)) / SR


@_peak
def boing(seed: int) -> np.ndarray:
    t = _t(0.55)
    f = 180 + 260 * np.exp(-t * 6) * (1 + 0.35 * np.sin(2 * np.pi * 14 * t))
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 5.5)


@_peak
def slide_down(seed: int) -> np.ndarray:
    t = _t(0.7)
    f = 1500 * np.exp(-t * 2.4) + 220
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.25 * np.sin(4 * np.pi * np.cumsum(f) / SR)
    return x * np.minimum(1, t / 0.03) * np.exp(-t * 1.2) * 0.8


@_peak
def honk(seed: int) -> np.ndarray:
    t = _t(0.32)
    x = np.sign(np.sin(2 * np.pi * 330 * t)) * 0.6 + np.sign(np.sin(2 * np.pi * 415 * t)) * 0.4
    return x * np.minimum(1, t / 0.01) * np.clip((0.32 - t) / 0.06, 0, 1) * 0.55


@_peak
def scratch(seed: int) -> np.ndarray:
    t = _t(0.38)
    r = _rng(seed)
    noise = r.standard_normal(len(t))
    sweep = np.sin(2 * np.pi * np.cumsum(900 + 1400 * np.sin(np.pi * t / 0.38)) / SR)
    return (0.55 * sweep + 0.45 * noise) * np.sin(np.pi * t / 0.38) * 0.7


@_peak
def ding(seed: int) -> np.ndarray:
    t = _t(0.9)
    x = sum(a * np.sin(2 * np.pi * f * t) for f, a in ((1568, 1), (3136, 0.4), (4704, 0.15)))
    return x * np.exp(-t * 4.5) * 0.6


@_peak
def rimshot(seed: int) -> np.ndarray:
    r = _rng(seed)
    out = np.zeros(int(1.4 * SR))
    for at, g in ((0.0, 0.7), (0.16, 0.8)):   # ba-dum
        t = _t(0.18)
        hitx = (np.sin(2 * np.pi * (150 + 40 * np.exp(-t * 30)) * t) * 0.6 + r.standard_normal(len(t)) * 0.4) * np.exp(-t * 22)
        i = int(at * SR); out[i:i + len(hitx)] += g * hitx
    t = _t(1.0)   # tss
    cym = r.standard_normal(len(t))
    cym = cym - np.concatenate([[0], cym[:-1]])   # agudo
    i = int(0.34 * SR); out[i:i + len(t)] += 0.45 * cym * np.exp(-t * 4.0)
    return out * 0.8


KIND = {"panic": honk, "scared": honk, "recoil": scratch, "shock": scratch, "facepalm": slide_down, "sad": slide_down,
        "fall": slide_down, "jump": boing, "dance": ding, "cheer": ding, "happy": ding, "point": boing, "smug": boing}


def _hero(b: dict) -> dict:
    g = b.get("graphic")
    for x in g if isinstance(g, list) else [g] if g else []:
        if isinstance(x, dict) and x.get("type") == "mascot" and x.get("who") in (None, "earl"):
            return x
    return {}


def place(buf: np.ndarray, scenes: list[dict], fps: int, loop: bool = False) -> list[tuple[float, str]]:
    """Coloca los efectos y devuelve [(segundo, nombre)] para el registro y las pruebas."""
    from .validate import _norm

    done: list[tuple[float, str]] = []
    last = -9.0
    for si, sc in enumerate(scenes):
        v = sc.get("visual") or {}
        beats = v.get("beats") or []
        start, end = sc["start"] / fps, (sc["start"] + sc["frames"]) / fps
        final = si == len(scenes) - 1
        for k, b in enumerate(beats):
            at = start + float(b.get("at", 0.0))
            nxt = start + float(beats[k + 1].get("at", 0.0)) if k + 1 < len(beats) else end
            words = [str(w) for w in str(b.get("hi") or "").split()]
            key = _norm(words[-1]) if words else ""
            t = next((w["s"] / fps for w in sc.get("words", []) if at <= w["s"] / fps < nxt and _norm(w["w"]) == key), None) if key else None
            if t is None:
                continue
            hero = _hero(b)
            fx = rimshot if final and k == len(beats) - 1 and not loop else KIND.get(hero.get("pose")) or KIND.get(hero.get("mood"))
            if fx is None or t - last < 2.0 or b.get("cam") in ("whip", "crash") and t - at < 0.4:
                continue
            _place(buf, fx(si * 37 + k), t, 0.3 if fx is not rimshot else 0.32)
            done.append((round(t, 2), fx.__name__))
            last = t
    return done
