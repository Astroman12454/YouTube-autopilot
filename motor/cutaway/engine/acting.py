"""Voz que actúa (26-11-2026): pausas antes de las revelaciones y ritmo por escena, aplicados sobre la voz ya alineada.

En el episodio:
- escena `pause_before` (0–0,8 s; hasta 2,2 si en el plano de antes le llega algo al móvil, `ping`): silencio antes de la primera palabra de la escena (la revelación respira).
- escena `pace`: "fast" (×1,12: tensión, cuenta atrás) o "slow" (×0,9: desenlace, cifra final).
- escena `reveal: true`: atajo = pause_before 0,45 + pace slow.
- beat de infografía `pause` (0–0,8 s): silencio justo antes de la palabra `on` de ese beat.
- beat `mute` (0,4–1,8 s): plano mudo, un gag que se ve sin que nadie hable (2-1-2027). Van uno detrás de otro entre dos frases y su tiempo se suma en silencio antes de la palabra que viene después.
Los tiempos de cada palabra se recalculan, así subtítulos, titulares y efectos siguen sincronizados.
"""
from __future__ import annotations

import subprocess
import tempfile
import wave
from pathlib import Path

import numpy as np

from .validate import beat_word_indices, mark_indices, words

PACE = {"fast": 1.12, "slow": 0.9}
MAX_PAUSE = 0.8
QUIET_MAX = 5.8     # lo más que puede callar la voz entre dos frases: planos mudos seguidos (validate.MUTE_RUN) más su pausa
PHONE_PAUSE = 2.2   # si lo que llena el silencio es el móvil (el beat de antes lleva `ping`: llega el mensaje, se lee y se abre el vídeo). Lo vigila validate (1-1-2027)
# Respiración entre frases en el humor (Luis, 11-12-2026: «va demasiado seguido, no hay espacio entre frases»). Se SUMA al silencio
# que deja `tighten` (0,12 s): punto ≈ 0,40 s, pregunta/exclamación ≈ 0,50 s, coma/dos puntos ≈ 0,22 s. La voz sigue rápida; solo respira.
GAPS_HUMOR = {".": 0.28, "?": 0.38, "!": 0.34, ",": 0.10, ":": 0.14, ";": 0.12}   # YA NO SE USA (ver abajo)
# Luis (12-12-2026): «hay cortes malos, no suena natural». Trocear la voz en cada frase para meter silencio digital y cambiar el tempo
# por escena sonaba a cortes. En el humor ya no se trocea: las pausas son las de la propia voz (run.tighten las deja hasta 0,3 s) y
# solo se respeta la pausa de la revelación. Cada empalme cae en el punto más silencioso cerca del límite y lleva fundido de 12 ms.
HUMOR_NATURAL = True
FADE_S = 0.012
SNAP_S = 0.06


def gap_after(token: str, gaps: dict) -> float:
    t = token.rstrip("\"'”’)»")
    return gaps.get(t[-1], 0.0) if t else 0.0


def plan(ep: dict) -> list[tuple[int, float, float]]:
    """(índice de palabra global donde empieza el tramo, pausa antes, tempo del tramo)."""
    out: list[tuple[int, float, float]] = []
    humor = ep.get("format") == "humor"
    gaps = {} if (humor and HUMOR_NATURAL) else (GAPS_HUMOR if humor else {})
    prev_tok = ""
    idx = 0
    quiet = 0.0   # segundos de planos mudos acumulados hasta la siguiente palabra (también de una escena a la otra)
    for s in ep["scenes"]:
        toks = words(s["narration"])
        sp = PACE.get(s.get("pace") or ("slow" if s.get("reveal") else ""), 1.0)
        for j, tok in enumerate(toks):
            g = gap_after(prev_tok, gaps) if (idx + j) > 0 else 0.0
            if g > 0:
                out.append((idx + j, g, sp))
            prev_tok = tok
        n = len(words(s["narration"]))
        reveal = bool(s.get("reveal"))
        pause = min(PHONE_PAUSE, float(s.get("pause_before", (0.3 if humor else 0.45) if reveal else 0.0)))   # humor: pausa de remate corta
        tempo = PACE.get(s.get("pace") or ("slow" if reveal else ""), 1.0)
        out.append((idx, pause + quiet, tempo)); quiet = 0.0
        v = s.get("visual") or {}
        if v.get("kind") in ("info", "inv"):
            for b, got in zip(v.get("beats") or [], mark_indices(s["narration"], v.get("beats") or [])):   # «Change of plans… champ»: la voz se calla antes de la palabra marcada, con el mismo plano (`breath`, 2-1-2027)
                for q, w in zip(b.get("breath") or [], got):
                    if q and w:
                        out.append((idx + w, min(MAX_PAUSE, float(q)), tempo))
            for b, j in zip(v.get("beats") or [], beat_word_indices(s["narration"], v.get("beats") or [])):
                if b.get("mute"):
                    quiet += float(b["mute"]); continue
                if (b.get("pause") or quiet) and j:
                    out.append((idx + j, min(MAX_PAUSE, float(b.get("pause") or 0)) + quiet, tempo))
                quiet = 0.0
        idx += n
    if humor and HUMOR_NATURAL:   # sin cambios de tempo por escena y sin empalmes que no metan una pausa
        out = [(i, p, 1.0) for i, p, _ in out if p > 0]
    best: dict[int, tuple[float, float]] = {}
    for i, p, t in out:
        q = best.get(i)
        best[i] = (max(p, q[0]) if q else p, t if not q or p >= q[0] else q[1])
    return sorted((i, min(QUIET_MAX, p), t) for i, (p, t) in best.items())


def needed(ep: dict) -> bool:
    return any(p > 0 or abs(t - 1) > 1e-3 for _, p, t in plan(ep))


def _read(path: Path) -> tuple[np.ndarray, int, int]:
    with wave.open(str(path)) as w:
        sr, ch, sw = w.getframerate(), w.getnchannels(), w.getsampwidth()
        data = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16 if sw == 2 else np.int32).reshape(-1, ch)
    return data, sr, ch


def _write(path: Path, data: np.ndarray, sr: int) -> None:
    with wave.open(str(path), "wb") as w:
        w.setnchannels(data.shape[1]); w.setsampwidth(2); w.setframerate(sr)
        w.writeframes(data.astype(np.int16).tobytes())


def _tempo(seg: np.ndarray, sr: int, tempo: float) -> np.ndarray:
    if abs(tempo - 1) < 1e-3 or len(seg) < sr // 10:
        return seg
    with tempfile.TemporaryDirectory() as td:
        a, b = Path(td) / "a.wav", Path(td) / "b.wav"
        _write(a, seg, sr)
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(a), "-af", f"atempo={tempo:.3f}", str(b)], check=True)
        out, _, _ = _read(b)
    return out


def quietest(data: np.ndarray, sr: int, t: float, prev_end: float) -> float:
    """Punto de corte: el tramo de 10 ms más silencioso entre el final de la palabra anterior y el inicio de la siguiente (±SNAP_S),
    para no cortar nunca dentro de un sonido (el «corte malo» que se oía)."""
    lo, hi = max(0.0, min(t, prev_end) - SNAP_S), min(len(data) / sr, t + SNAP_S)
    w = max(1, int(0.01 * sr)); a, b = int(lo * sr), int(hi * sr)
    if b - a <= w:
        return t
    mono = np.abs(data[a:b].astype(np.float32)).mean(axis=1) if data.ndim > 1 else np.abs(data[a:b].astype(np.float32))
    energy = np.convolve(mono, np.ones(w, dtype=np.float32), mode="valid")
    return (a + int(np.argmin(energy)) + w // 2) / sr


def fade(seg: np.ndarray, sr: int, fin: bool, fout: bool) -> np.ndarray:
    """Fundido corto en los extremos de un tramo empalmado: sin chasquidos al pegar trozos ni al meter silencio."""
    n = min(int(FADE_S * sr), len(seg) // 4)
    if n < 2:
        return seg
    out = seg.astype(np.float32).copy(); r = np.linspace(0.0, 1.0, n, dtype=np.float32)[:, None] if out.ndim > 1 else np.linspace(0.0, 1.0, n, dtype=np.float32)
    if fin:
        out[:n] *= r
    if fout:
        out[-n:] *= r[::-1]
    return out.astype(seg.dtype)


def perform(ep: dict, voice_wav: Path, timed: list, dest: Path) -> tuple[Path, list]:
    """Devuelve (wav nuevo, tiempos nuevos). Si el episodio no pide nada, devuelve lo mismo."""
    pl = [p for p in plan(ep) if p[0] < len(timed)]
    if not pl or not needed(ep):
        return voice_wav, timed
    data, sr, ch = _read(voice_wav)
    total = len(data) / sr
    # tramos [inicio, fin) en segundos del audio original; el corte cae 40 ms antes de la palabra (entre palabras)
    if pl[0][0] > 0:
        pl = [(0, 0.0, 1.0)] + pl
    cuts = [0.0] + [quietest(data, sr, max(0.0, timed[i][0] - 0.04), timed[i - 1][1] if i > 0 else 0.0) for i, _, _ in pl[1:]] + [total]
    pieces, maps, t_out = [], [], 0.0
    for k, (_, pause, tempo) in enumerate(pl):
        a, b = cuts[k], max(cuts[k], cuts[k + 1])
        if pause > 0 and k > 0:
            pieces.append(np.zeros((int(pause * sr), ch), dtype=data.dtype)); t_out += pause
        seg = fade(_tempo(data[int(a * sr):int(b * sr)], sr, tempo), sr, k > 0, k < len(pl) - 1)
        maps.append((a, b, t_out, tempo))
        pieces.append(seg); t_out += len(seg) / sr
    _write(dest, np.concatenate(pieces), sr)

    def remap(t: float) -> float:
        for a, b, o, tp in maps:
            if a <= t < b or (b == total and t >= a):
                return o + (t - a) / tp
        return maps[-1][2] + (t - maps[-1][0]) / maps[-1][3]

    return dest, [(remap(s), remap(e), w) for s, e, w in timed]
