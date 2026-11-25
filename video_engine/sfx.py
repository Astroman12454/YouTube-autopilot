"""Efectos de sonido (grabaciones CC0 cuando existen, si no sintetizados) y pista de efectos alineada con las escenas.

Pasos, papel, sello, golpe grave y barrido usan grabaciones de dominio público (assets/audio/sfx, ver su
manifest.json); máquina de escribir, teléfono, sirena y chincheta siguen sintetizados. Sin muestras (o con
ORYNAX_SAMPLES=off) todo vuelve a la síntesis de siempre.

Cada escena recibe efectos según lo que muestra (o según scenes[].sfx si el storyboard los indica):
  - insert con telephone     → phone_ring
  - document                 → typewriter + stamp (si hay sello)
  - calendar                 → paper
  - evidence_board           → paper + pin
  - street_night + police    → siren_distant
  - figuras que caminan      → footsteps
  - title_card               → low_hit
"""
from __future__ import annotations

import wave
import math
from pathlib import Path

import numpy as np

from . import samples as _samples

SR = 48000
rng = np.random.default_rng(1958)


def _env(n: int, attack: float, decay: float) -> np.ndarray:
    t = np.arange(n) / SR
    a = np.minimum(1, t / max(attack, 1e-4))
    return a * np.exp(-t / max(decay, 1e-4))


def _noise(n: int) -> np.ndarray:
    return rng.uniform(-1, 1, n)


def _lowpass(x: np.ndarray, alpha: float) -> np.ndarray:
    y = np.empty_like(x)
    acc = 0.0
    for i, v in enumerate(x):
        acc += alpha * (v - acc)
        y[i] = acc
    return y


def click(gain=0.5):
    n = int(0.035 * SR)
    x = _noise(n) * _env(n, 0.0005, 0.006)
    return np.diff(x, prepend=0) * gain  # paso alto simple: chasquido seco


def type_key(seed: int = 0) -> np.ndarray:
    """Pulsación individual, corta y seca (cada carácter visible, no ruido aleatorio continuo)."""
    n = int(.045 * SR)
    t = np.arange(n) / SR
    noise = np.random.default_rng(1000 + seed).uniform(-1, 1, n)
    return (noise * .55 + np.sin(2 * np.pi * 780 * t) * .35) * _env(n, .0006, .008) * .35


def typing_key_cues(lines: list[str], duration: float, fps: int = 30) -> list[tuple[float, str]]:
    """Misma ecuación de fotograma que Board2D.tsx. Un click por carácter revelado."""
    full = "\n".join(lines)
    start_frame = round(fps * .2)
    duration_frames = round(duration * fps)
    window = int(duration_frames * .72) - start_frame
    if not full or len(full) > window:
        return []  # el documento permanece completo y estático si no cabe el efecto
    per_char = max(1, window // len(full))
    return [((start_frame + i * per_char) / fps, ch) for i, ch in enumerate(full)
            if not ch.isspace() and start_frame + i * per_char < duration_frames]


def typewriter(duration: float) -> np.ndarray:
    out = np.zeros(int(duration * SR))
    t = 0.05
    while t < duration - 0.05:
        c = click(0.6 + rng.uniform(-0.15, 0.15))
        i = int(t * SR)
        out[i:i + len(c)] += c[: len(out) - i]
        t += rng.uniform(0.07, 0.16) + (0.25 if rng.random() < 0.08 else 0)
    return out


_variant = [0]


def _real(kind: str, gain: float) -> np.ndarray | None:
    """Grabación CC0 rotando variantes (no repetir el mismo paso/papel); None si no hay muestras."""
    if not _samples.available():
        return None
    try:
        x = _samples.sfx(kind, _variant[0])
    except Exception:  # noqa: BLE001
        return None
    _variant[0] += 1
    return x * gain


def stamp() -> np.ndarray:
    real = _real("stamp", 0.95)
    if real is not None:
        return real
    n = int(0.35 * SR)
    t = np.arange(n) / SR
    body = np.sin(2 * np.pi * 75 * t) * _env(n, 0.002, 0.08)
    slap = _lowpass(_noise(n), 0.25) * _env(n, 0.001, 0.02)
    return 0.9 * body + 0.6 * slap


def paper() -> np.ndarray:
    real = _real("paper", 0.6)
    if real is not None:
        return real
    n = int(0.45 * SR)
    x = _lowpass(_noise(n), 0.12) * np.sin(np.linspace(0, np.pi, n)) ** 2
    return x * 0.8


def pin() -> np.ndarray:
    n = int(0.12 * SR)
    t = np.arange(n) / SR
    ping = np.sin(2 * np.pi * 1800 * t) * _env(n, 0.0005, 0.015) * 0.25
    c = click(0.4)
    ping[: len(c)] += c[:n]
    return ping


def phone_ring(duration: float) -> np.ndarray:
    out = np.zeros(int(duration * SR))
    t = np.arange(len(out)) / SR
    tone = (np.sin(2 * np.pi * 440 * t) + np.sin(2 * np.pi * 480 * t)) * 0.18
    tremolo = 0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 20 * t))  # timbre de campana mecánica
    gate = ((t % 1.6) < 0.9) & (t < 2.4)
    return tone * tremolo * gate


def footsteps(duration: float, interval=0.52) -> np.ndarray:
    out = np.zeros(int(duration * SR))
    t = 0.15
    while t < duration - 0.2:
        n = int(0.09 * SR)
        step = _real("footstep", 0.55)
        if step is None:
            step = _lowpass(_noise(n), 0.18) * _env(n, 0.002, 0.025) * 0.7
        n = len(step)
        i = int(t * SR)
        out[i:i + n] += step[: len(out) - i]
        t += interval + rng.uniform(-0.03, 0.03)
    return out


def siren_distant(duration: float) -> np.ndarray:
    t = np.arange(int(duration * SR)) / SR
    f = np.where((t % 1.0) < 0.5, 660, 880)
    phase = 2 * np.pi * np.cumsum(f) / SR
    x = _lowpass(np.sin(phase), 0.05) * 0.18
    echo = np.zeros_like(x)
    d = int(0.21 * SR)
    echo[d:] = x[:-d] * 0.5
    return (x + echo) * np.minimum(1, t / 0.8)


def low_hit() -> np.ndarray:
    real = _real("low_hit", 1.0)
    if real is not None:
        return real
    n = int(1.6 * SR)
    t = np.arange(n) / SR
    return (np.sin(2 * np.pi * 48 * t) * 0.9 + np.sin(2 * np.pi * 96 * t) * 0.25) * _env(n, 0.01, 0.45)


def whoosh(d: float = 0.45) -> np.ndarray:
    """Barrido de aire para los cortes: ruido filtrado que sube y se corta justo en el cambio de plano."""
    n = int(d * SR)
    real = _real("whoosh", 0.85)
    if real is not None:
        # el pico del barrido debe caer justo en el corte (final del fragmento)
        peak = int(np.argmax(np.abs(real))) + int(0.02 * SR)
        real = real[:min(len(real), peak)]
        out = np.zeros(n)
        m = min(n, len(real))
        out[n - m:] = real[len(real) - m:]
        return out
    t = np.arange(n) / SR
    x = _noise(n)
    out = np.zeros(n)
    acc = 0.0
    for i in range(n):  # paso bajo que se abre (de oscuro a brillante)
        a = 0.02 + 0.25 * (t[i] / d) ** 2
        acc += a * (x[i] - acc)
        out[i] = acc
    return out * (t / d) ** 2.2 * 0.9


def effects_for_scene(scene: dict, duration: float) -> list[tuple[float, np.ndarray]]:
    """Lista de (desfase_s, señal) para una escena."""
    shot = scene.get("shot_type", "reconstruction_3d")
    # Documentary SFX are scheduled from the same visible frame boundaries
    # used by Remotion, not from arbitrary .2/.45-second sound presets.
    board = scene.get("board") or {}
    if board.get("evidence_family"):
        from .evidence_motion import cues
        sounds = {"paper": paper, "pin": pin, "stamp": stamp}
        events = []
        for ev in cues(scene, duration):
            if ev["sound"] == "typewriter_key":
                events.append((ev["at"], type_key(ev.get("seed",0)) * ev["gain"]))
            elif ev["sound"] in sounds:
                events.append((ev["at"], sounds[ev["sound"]]() * ev["gain"]))
        if shot == "document" and board.get("type_reveal") and board.get("evidence_family") == "case_file":
            # Case-file renderer filters empty rows and shows a maximum of 7.
            # Never type invisible rows or emit phantom keypresses.
            shown_lines = [line for line in (board.get("lines") or []) if line][:7]
            for i, (at, ch) in enumerate(typing_key_cues(shown_lines, duration)):
                events.append((at, type_key(ord(ch) + i)))
        return sorted(events, key=lambda item: item[0])
    st = scene.get("staging") or {}
    names = scene.get("sfx")
    out: list[tuple[float, np.ndarray]] = []
    if names is None:
        names = []
        if shot == "document":
            # El documento es estático por defecto: no suena una máquina que no escribe.
            names = (["stamp"] if (scene.get("board") or {}).get("stamp") else [])
        elif shot == "calendar":
            names = ["paper"]
        elif shot == "evidence_board":
            names = ["paper", "pin"]
        elif shot == "title_card":
            names = ["low_hit"]
        elif shot == "reconstruction_3d":
            if "telephone" in (st.get("props") or []):
                names.append("phone_ring")
            if st.get("lighting") == "police_lights":
                names.append("siren_distant")
            if any(f.get("path") for f in st.get("figures", [])):
                names.append("footsteps")
    if shot == "document":
        # Un texto fijo no debe producir tecleo, aunque un storyboard antiguo lo solicite.
        names = [n for n in names if n != "typewriter"]
    if shot == "document" and (scene.get("board") or {}).get("type_reveal"):
        lines = (scene.get("board") or {}).get("lines") or []
        for i, (at, ch) in enumerate(typing_key_cues(lines, duration)):
            out.append((at, type_key(ord(ch) + i)))
    for n in names:
        if n == "typewriter":
            out.append((0.2, typewriter(duration * 0.68)))
        elif n == "stamp":
            # Board2D: spring del sello arranca en min(45 % de frames, 48 frames).
            stamp_frame = math.floor(min(round(duration * 30) * .45, 48))
            out.append((stamp_frame / 30, stamp()))
        elif n == "paper":
            out.append((0.05, paper()))
        elif n == "pin":
            out.append((0.45, pin()))
        elif n == "phone_ring":
            out.append((0.1, phone_ring(min(duration, 2.6))))
        elif n == "siren_distant":
            out.append((0.0, siren_distant(duration)))
        elif n == "footsteps":
            out.append((0.0, footsteps(duration * 0.8)))
        elif n == "low_hit":
            out.append((0.0, low_hit()))
    return out


def declick_scene_edges(left: np.ndarray, right: np.ndarray,
                       ms: float = 8.0) -> tuple[np.ndarray, np.ndarray]:
    """Suppress PCM boundary clicks without changing music, voice or cue times.

    An 8ms raised-cosine fade only affects each synthesized scene's
    ambient/foley bus; no structural crossfade or false sound is introduced.
    """
    if len(left) != len(right):
        raise ValueError("Stereo scene channels must have the same length.")
    n = min(round(ms * SR / 1000), len(left) // 2)
    if n <= 0:
        return left.copy(), right.copy()
    window = (1.0 - np.cos(np.linspace(0, np.pi, n))) * 0.5
    l, r = left.copy(), right.copy()
    for channel in (l, r):
        channel[:n] *= window
        channel[-n:] *= window[::-1]
    return l, r


def build_sfx_track(scenes_timeline: list[tuple[dict, float, float]], total_s: float, dest: Path) -> Path:
    """scenes_timeline: [(scene, start_s, duration_s)]. Escribe un WAV estéreo 48 kHz."""
    track = np.zeros(int(total_s * SR) + SR)
    w = whoosh()
    for k, (scene, start, dur) in enumerate(scenes_timeline):
        if k == 0 and not (scene.get("animation") or {}).get("kit3d_sound_owned"):
            hit = low_hit()
            track[: len(hit)] += hit[: len(track)] * 0.8
        elif scene.get("audio_transition") == "whoosh":
            # Only an explicitly authorized whoosh. Its *end* lands on the
            # cut, never spills into the next shot (even for a very short
            # preceding scene). Use the peak/end of the synthesized sweep.
            cut_sample = min(len(track), max(0, round(start * SR)))
            first = max(0, cut_sample - len(w))
            usable = cut_sample - first
            if usable:
                track[first:cut_sample] += w[-usable:] * 0.35
    right = track.copy()
    from .sound_design import render_scene
    for scene, start, dur in scenes_timeline:
        anim = scene.get("animation") or {}
        native=bool(anim.get("kit3d_sound_owned"))
        if native or anim.get("sfx") or anim.get("bed"):
            # escena viva: efectos ligados a sus acciones + fondo ambiental (sound_design.py)
            # La reverberación pertenece al decorado, no a un preset global.
            acoustic_anim = dict(anim)
            acoustic_anim.setdefault("setting", (scene.get("staging") or {}).get("setting"))
            l_, r_ = render_scene(acoustic_anim, dur)
            l_, r_ = declick_scene_edges(l_, r_)
            i = int(start * SR)
            j = min(len(track), i + len(l_))
            if i < len(track):
                track[i:j] += l_[: j - i]
                right[i:j] += r_[: j - i]
            # Some illustration shots also have director-level atmospheric events.
            # Keep them, but layer editorial contact sounds on top exactly once.
            if native or not (scene.get("board") or {}).get("evidence_family"):
                continue
        for off, sig in effects_for_scene(scene, dur):
            i = int((start + off) * SR)
            j = min(len(track), i + len(sig))
            if i < len(track):
                track[i:j] += sig[: j - i]
                right[i:j] += sig[: j - i]
    track = track[: int(total_s * SR)]
    right = right[: int(total_s * SR)]
    peak = max(np.max(np.abs(track)), np.max(np.abs(right))) or 1.0
    if peak > 0.89:   # solo se reduce si se acerca a saturar: los niveles relativos del plan se respetan
        track, right = track / peak * 0.89, right / peak * 0.89
    pcm = (np.stack([track, right], axis=1) * 32767).astype(np.int16)
    dest.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(dest), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())
    return dest
