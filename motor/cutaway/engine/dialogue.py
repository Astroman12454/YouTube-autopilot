"""UNA TOMA POR VOZ (27-12-2026).

La voz buena da ~10 peticiones al día por clave y cada cambio de turno gastaba una: «La moneda» (20 turnos, 7 voces) no se podía hacer. Ahora se pide UNA toma por personaje con todas
sus frases seguidas, separadas por un silencio, y se corta por ahí: tantas peticiones como voces, no como turnos. Además cada personaje suena igual en todo el vídeo, porque es la misma toma.

El corte lo da la alineación forzada (dónde acaba la última palabra de una frase y dónde empieza la primera de la siguiente) y se hace en el centro del silencio que hay entre las dos.
Si no se puede cortar con seguridad (sin alineador, palabras que no casan o sin silencio), devuelve None y `run.synthesize` sigue como siempre, un turno por petición.
"""
from __future__ import annotations

import wave
from pathlib import Path

import numpy as np

SR = 24000
GAP_MIN = 0.12          # menos silencio que esto entre dos frases: no es seguro cortar
NOTE = (" The script is a list of separate takes divided by blank lines. Leave a clear one-second silence between takes, "
        "finish each take completely before the next one, and never blend one into another.")


def read(p: Path) -> np.ndarray:
    with wave.open(str(p), "rb") as w:
        assert w.getframerate() == SR and w.getsampwidth() == 2, "se esperaba PCM de 24 kHz"
        x = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768.0
        return x.reshape(-1, w.getnchannels())[:, 0]


def write(p: Path, x: np.ndarray) -> None:
    with wave.open(str(p), "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((np.clip(x, -1, 1) * 32767).astype("<i2").tobytes())


def level(x: np.ndarray, win: float = 0.02) -> np.ndarray:
    """Energía (dBFS) cada 10 ms."""
    h, n = int(0.01 * SR), int(win * SR)
    k = max(1, (len(x) - n) // h + 1)
    return np.array([20 * np.log10(np.sqrt(float(np.mean(x[i * h:i * h + n] ** 2)) + 1e-10)) for i in range(k)])


def silence(db: np.ndarray, a: float, b: float) -> tuple[float, float] | None:
    """El silencio más largo entre los segundos a y b: (principio, fin)."""
    i, j = max(0, int(a * 100)), min(len(db), int(b * 100) + 1)
    if j <= i:
        return None
    thr = max(float(np.percentile(db, 5)) + 9, float(np.percentile(db, 90)) - 38)
    best, k = None, i
    while k < j:
        if db[k] < thr:
            e = k
            while e < j and db[e] < thr:
                e += 1
            if best is None or e - k > best[1] - best[0]:
                best = (k, e)
            k = e
        else:
            k += 1
    return (best[0] / 100, best[1] / 100) if best else None


def trim(x: np.ndarray, head: float = 0.03, tail: float = 0.09) -> np.ndarray:
    """Quita el silencio de los lados y deja un respiro mínimo, con los bordes suavizados."""
    db = level(x); thr = max(float(np.percentile(db, 5)) + 6, float(db.max()) - 42); on = np.where(db > thr)[0]
    if not len(on):
        return x
    y = x[max(0, int((on[0] / 100 - head) * SR)):min(len(x), int((on[-1] / 100 + 0.02 + tail) * SR))].copy(); n = min(len(y) // 4, int(0.012 * SR))
    if n:
        y[:n] *= np.linspace(0, 1, n); y[-n:] *= np.linspace(1, 0, n)
    return y


def split(x: np.ndarray, counts: list[int], timed: list[tuple[float, float, str]]) -> list[np.ndarray] | None:
    """Parte la toma en sus frases (`counts` = palabras de cada una). None si entre dos frases no hay un silencio claro."""
    if sum(counts) != len(timed):
        return None
    db, cuts, n = level(x), [], 0
    for c in counts[:-1]:
        n += c; end, start = timed[n - 1][1], timed[n][0]
        s = silence(db, min(end, start) - 0.15, max(end, start) + 0.15)
        if s is None or s[1] - s[0] < GAP_MIN:
            return None
        cuts.append((s[0] + s[1]) / 2)
    edges = [0.0, *cuts, len(x) / SR]
    if any(b - a < 0.12 for a, b in zip(edges, edges[1:])):
        return None
    return [trim(x[int(a * SR):int(b * SR)]) for a, b in zip(edges, edges[1:])]


def by_silence(x: np.ndarray, counts: list[int]) -> list[np.ndarray] | None:
    """Plan B sin alineación (1-1-2027): la toma se pide con un segundo de silencio entre frases, así que se corta por los silencios más largos, si se distinguen sin duda de las pausas de dentro
    de una frase y cada trozo dura lo que tardan en decirse sus palabras. None si hay dudas."""
    y = trim(x); db = level(y); thr = max(float(np.percentile(db, 5)) + 9, float(np.percentile(db, 90)) - 38); gaps, k, need = [], 0, len(counts) - 1
    while k < len(db):
        if db[k] < thr:
            e = k
            while e < len(db) and db[e] < thr:
                e += 1
            if e - k >= 12:
                gaps.append((e - k, k, e))
            k = e
        else:
            k += 1
    gaps.sort(reverse=True)
    if len(gaps) < need or gaps[need - 1][0] < 42 or (len(gaps) > need and gaps[need][0] * 1.3 > gaps[need - 1][0]):
        return None
    edges = [0.0, *sorted((a + b) / 200 for _, a, b in gaps[:need]), len(y) / SR]; out = [trim(y[int(a * SR):int(b * SR)]) for a, b in zip(edges, edges[1:])]
    return out if all(0.09 <= (len(p) / SR - 0.12) / max(1, c) <= 1.1 for p, c in zip(out, counts)) else None


def choir(run: tuple[str, list[dict]]) -> str | None:
    """Quién más dice este turno a la vez (`says` con `"with"`), si es a coro."""
    return next((p["with"] for p in run[1] if p.get("with")), None)


def takes(runs: list[tuple[str, list[dict]]]) -> dict[str, list[int]]:
    """Qué turnos dice cada voz, en orden de aparición. El que es a coro lo graban las dos."""
    out: dict[str, list[int]] = {}
    for i, r in enumerate(runs):
        for who in (r[0], choir(r)):
            if who:
                out.setdefault(who, []).append(i)
    return out


def together(x: np.ndarray, y: np.ndarray) -> np.ndarray:
    """DOS VOCES A LA VEZ (2-1-2027: «What plan?» «NOTHING!», el padre y Earl a coro): arrancan juntas, igual de fuertes, y la suma no satura."""
    x, y = trim(x), trim(y); rms = lambda v: float(np.sqrt(np.mean(v[np.abs(v) > 0.05 * max(1e-6, float(np.abs(v).max()))] ** 2))) or 1e-6  # noqa: E731
    y = y * min(4.0, rms(x) / rms(y)); z = np.zeros(max(len(x), len(y)), np.float32); z[:len(x)] += x; z[:len(y)] += y
    return z * min(1.0, 0.94 / max(1e-6, float(np.abs(z).max())))


def one_take_per_voice(runs, dest: Path, say, align, words, log, always: bool = False) -> tuple[list[Path], list[str]] | None:
    """`say(who, frases, wav) -> (wav, motor)` hace la toma; `align(palabras, wav) -> (tiempos, acierto)`. Devuelve los turnos en su orden, o None."""
    from . import bleep          # «^palabra» = taco con pitido: la voz y la alineación leen el texto limpio
    T, parts, eng = takes(runs), [None] * len(runs), []; second: dict[int, np.ndarray] = {}
    if len(T) == len(runs) and not always and not any(choir(r) for r in runs):
        return None          # cada voz habla una sola vez: no hay nada que ahorrar
    for who, idx in T.items():
        said = [bleep.clean(" ".join(p["narration"].strip() for p in runs[i][1])) for i in idx]
        lines = list(dict.fromkeys(said))          # la misma frase repetida («Hang on.», cuatro veces) se graba una sola vez y suena igual siempre: es el chiste, y así se corta sin dudas (1-1-2027)
        wav, e = say(who, lines, dest.with_name(f"{dest.stem}_v_{who}.wav")); eng.append(e)
        if len(lines) == 1:
            pieces = [trim(read(wav))]
        else:
            W = [words(s) for s in lines]; timed, match = align([w for ws in W for w in ws], wav)
            pieces = (split(read(wav), [len(ws) for ws in W], timed) if match >= 0.8 else None) or by_silence(read(wav), [len(ws) for ws in W])
            log.log("voice_take", who=who, lines=len(lines), match=round(float(match), 3), ok=pieces is not None)
            if pieces is None:
                return None
        for i, t in zip(idx, said):
            y = pieces[lines.index(t)]
            if runs[i][0] != who:          # la otra voz del coro
                second[i] = y; continue
            p = dest.with_name(f"{dest.stem}_t{i:02d}.wav"); write(p, y); parts[i] = p
    for i, y in second.items():
        write(parts[i], together(read(parts[i]), y))
    return parts, eng          # type: ignore[return-value]
