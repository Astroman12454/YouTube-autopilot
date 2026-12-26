"""Alineación forzada del guion con la voz (la técnica de WhisperX, sin sus dependencias).

Whisper transcribe y luego se empareja con el guion: si oye mal una palabra, su tiempo se inventa por interpolación.
Aquí no se transcribe nada: como el texto exacto ya se conoce, un modelo CTC (wav2vec2) da para cada 20 ms la
probabilidad de cada letra y un Viterbi coloca TODAS las letras del guion en el audio, en orden.

Modelo: facebook/wav2vec2-base-960h (licencia Apache-2.0, inglés, 16 kHz). Necesita torch (CPU) y transformers
(`cutaway/requirements-align.txt`); si no están, run.py vuelve a Whisper.
"""
from __future__ import annotations

import re

import numpy as np

MODEL = "facebook/wav2vec2-base-960h"
SR = 16000
CHUNK_S = 30.0          # wav2vec2 en CPU: trozos de 30 s (memoria acotada)
MIN_SCORE = 0.25        # prob. media de las letras de una palabra para darla por «encontrada»


def tokens_for(word: str) -> str:
    """Letras alineables de una palabra del guion: A–Z y apóstrofo (vocabulario del modelo)."""
    w = word.upper().replace("’", "'")
    w = re.sub(r"[^A-Z']", "", w)
    return w.strip("'") or ""


def viterbi(logp: np.ndarray, targets: list[int], blank: int = 0) -> list[tuple[int, int, int]]:
    """Camino CTC más probable que recorre `targets` en orden (como el tutorial de forced alignment de torchaudio).
    En cada frame se sigue en el token actual (blanco o la misma letra) o se pasa al siguiente.
    logp: [T, V] log‑probabilidades. Devuelve [(índice_token, frame_inicio, frame_fin_exclusivo)]."""
    T, J = logp.shape[0], len(targets)
    if J == 0 or T < J:
        return []
    tgt = np.asarray(targets)
    emit = logp[:, tgt]                                   # [T, J]
    stay = np.maximum(logp[:, [blank]], emit)             # [T, J] quedarse en j
    NEG = -1e30
    trellis = np.full((T + 1, J + 1), NEG)
    trellis[0, 0] = 0.0
    trellis[1:, 0] = np.cumsum(logp[:, blank])            # silencio antes de la primera letra
    moved = np.zeros((T, J), dtype=bool)
    for t in range(T):
        a = trellis[t, 1:] + stay[t]
        b = trellis[t, :-1] + emit[t]
        moved[t] = b > a
        trellis[t + 1, 1:] = np.maximum(a, b)
    first = np.full(J, -1); last = np.full(J, -1)
    j = J
    for t in range(T, 0, -1):
        if j == 0:
            break
        f = t - 1
        last[j - 1] = f if last[j - 1] < 0 else last[j - 1]
        first[j - 1] = f
        if moved[f, j - 1]:
            j -= 1
    out = []
    for i in range(J):
        if first[i] < 0:
            continue
        f0, f1 = int(first[i]), int(last[i])
        while f1 > f0 and logp[f1, blank] > emit[f1, i]:   # los blancos finales no son la letra
            f1 -= 1
        out.append((i, f0, f1 + 1))
    return out


def align_emissions(words: list[str], logp: np.ndarray, vocab: dict[str, int], frame_s: float,
                    duration: float) -> tuple[list[tuple[float, float, str]], float]:
    """Coloca cada palabra del guion. Las que no tienen letras alineables (cifras sueltas, símbolos)
    se reparten entre sus vecinas. Devuelve (tiempos, fracción de palabras bien encontradas)."""
    blank = vocab.get("<pad>", 0)
    sep = vocab.get("|")
    targets, owner = [], []                       # owner[k] = índice de palabra (o -1 para el separador)
    for wi, w in enumerate(words):
        letters = tokens_for(w)
        ids = [vocab[c] for c in letters if c in vocab]
        if not ids:
            continue
        if targets and sep is not None:
            targets.append(sep); owner.append(-1)
        targets.extend(ids); owner.extend([wi] * len(ids))
    path = viterbi(logp, targets, blank)
    probs = np.exp(logp)
    start = [None] * len(words); end = [None] * len(words); score = [[] for _ in words]
    for k, f0, f1 in path:
        wi = owner[k]
        if wi < 0:
            continue
        s, e = f0 * frame_s, f1 * frame_s
        start[wi] = s if start[wi] is None else min(start[wi], s)
        end[wi] = e if end[wi] is None else max(end[wi], e)
        score[wi].append(float(probs[f0:f1, targets[k]].mean()))
    # rellenar palabras sin letras con el hueco entre vecinas
    out, i, n = [], 0, len(words)
    while i < n:
        if start[i] is not None:
            out.append((round(start[i], 3), round(end[i], 3), words[i])); i += 1; continue
        j = i
        while j < n and start[j] is None:
            j += 1
        a = out[-1][1] if out else 0.0
        b = start[j] if j < n else duration
        step = max(b - a, 0.0) / (j - i)
        for k in range(i, j):
            out.append((round(a + step * (k - i), 3), round(a + step * (k - i + 1), 3), words[k]))
        i = j
    good = sum(1 for s in score if s and float(np.mean(s)) >= MIN_SCORE)
    return out, round(good / max(1, n), 3)


def _load(audio) -> np.ndarray:
    from video_engine.subtitles import _load_pcm16k
    return _load_pcm16k(audio)


def ready() -> bool:
    """¿Está el alineador (torch y transformers)? Se mira antes de pedir una toma larga que sin él no se podría cortar."""
    from importlib.util import find_spec
    return bool(find_spec("torch") and find_spec("transformers"))


def align(words: list[str], audio) -> tuple[list[tuple[float, float, str]], float]:
    """Tiempos por palabra del guion en el audio. Lanza ImportError si faltan torch/transformers."""
    import torch
    from transformers import Wav2Vec2ForCTC, Wav2Vec2Processor

    proc = Wav2Vec2Processor.from_pretrained(MODEL)
    model = Wav2Vec2ForCTC.from_pretrained(MODEL).eval()
    wav = _load(audio)
    duration = len(wav) / SR
    step = int(CHUNK_S * SR)
    parts = []
    with torch.inference_mode():
        for i in range(0, max(len(wav), 1), step):
            seg = wav[i:i + step]
            if len(seg) < SR // 10:
                continue
            x = proc(seg, sampling_rate=SR, return_tensors="pt").input_values
            parts.append(torch.log_softmax(model(x).logits[0], dim=-1).numpy())
    logp = np.concatenate(parts, 0)
    frame_s = duration / logp.shape[0]
    return align_emissions(words, logp, proc.tokenizer.get_vocab(), frame_s, duration)
