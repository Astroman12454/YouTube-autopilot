"""Subtítulos sincronizados.

1) Si faster-whisper está disponible y el audio tiene voz: marcas de tiempo por palabra,
   y se sustituye el texto reconocido por el texto original del guion (alineación por posición).
2) Si no: reparto proporcional de las palabras del guion a lo largo de la narración.
"""
from __future__ import annotations

import re
from pathlib import Path

import pysubs2

from .voice import audio_duration


def _script_words(text: str) -> list[str]:
    return text.split()


def _load_pcm16k(audio: Path):
    """Decodifica con FFmpeg a float32 mono 16 kHz (evita depender de PyAV)."""
    import subprocess

    import numpy as np

    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(audio), "-f", "f32le", "-ac", "1", "-ar", "16000", "-"],
                         capture_output=True, check=True, timeout=300).stdout
    return np.frombuffer(raw, dtype=np.float32)


def _whisper_words(audio: Path, cfg: dict) -> list[tuple[float, float, str]]:
    from faster_whisper import WhisperModel

    sub = cfg["subtitles"]
    model = WhisperModel(sub["whisper_model"], device="cpu", compute_type="int8")
    pcm = _load_pcm16k(audio)
    extra = {k: sub[k] for k in ("initial_prompt", "hotwords", "vad_filter") if sub.get(k)}
    try:  # con el guion como contexto Whisper acierta casi todas las palabras (nombres propios incluidos)
        segments, _ = model.transcribe(pcm, language=sub["language"], word_timestamps=True, condition_on_previous_text=False, **extra)
        words = [(w.start, w.end, w.word.strip()) for seg in segments for w in (seg.words or [])]
        if (words and len(words) >= 0.8 * sub.get("expected_words", 0)) or not extra:
            return words   # si reconoce mucho menos de lo esperado, se repite sin extras
    except TypeError:  # versión de faster-whisper sin alguno de esos parámetros
        pass
    segments, _ = model.transcribe(pcm, language=sub["language"], word_timestamps=True)
    return [(w.start, w.end, w.word.strip()) for seg in segments for w in (seg.words or [])]


def _proportional(words: list[str], duration: float) -> list[tuple[float, float, str]]:
    weights = [max(len(re.sub(r"\W", "", w)), 1) for w in words]
    total = sum(weights)
    t, out = 0.0, []
    for w, wt in zip(words, weights):
        d = duration * wt / total
        out.append((t, t + d, w))
        t += d
    return out


def _norm(w: str) -> str:
    return re.sub(r"[^\w]", "", w.lower())


def align(script_words: list[str], recognized: list[tuple[float, float, str]]) -> list[tuple[float, float, str]]:
    """Alinea palabras del guion con las reconocidas (difflib) e interpola las no emparejadas."""
    import difflib

    a = [_norm(w) for w in script_words]
    b = [_norm(w[2]) for w in recognized]
    times: list[tuple[float, float] | None] = [None] * len(a)
    for block in difflib.SequenceMatcher(a=a, b=b, autojunk=False).get_matching_blocks():
        for k in range(block.size):
            r = recognized[block.b + k]
            times[block.a + k] = (r[0], r[1])
    total_end = recognized[-1][1] if recognized else 0.0
    i = 0
    while i < len(a):
        if times[i] is not None:
            i += 1
            continue
        j = i
        while j < len(a) and times[j] is None:
            j += 1
        start = times[i - 1][1] if i > 0 else 0.0
        end = times[j][0] if j < len(a) else total_end
        step = max(end - start, 0.05 * (j - i)) / (j - i)
        for k in range(i, j):
            times[k] = (start + (k - i) * step, start + (k - i + 1) * step)
        i = j
    return [(t[0], t[1], w) for t, w in zip(times, script_words)]


def extra_speech(script_words: list[str], recognized: list[tuple[float, float, str]]) -> dict:
    """Detecta voz que no está en el guion (p. ej. instrucciones leídas en alto) al principio o al final."""
    import difflib

    a = [_norm(w) for w in script_words]
    b = [_norm(r[2]) for r in recognized]
    blocks = [bl for bl in difflib.SequenceMatcher(a=a, b=b, autojunk=False).get_matching_blocks() if bl.size >= 2]
    if not blocks:
        return {"leading_words": len(b), "trailing_words": 0, "leading_text": " ".join(r[2] for r in recognized)[:200]}
    first, last = blocks[0], blocks[-1]
    lead = max(first.b - first.a, 0)
    trail = max((len(b) - (last.b + last.size)) - (len(a) - (last.a + last.size)), 0)
    return {"leading_words": lead, "trailing_words": trail,
            "leading_text": " ".join(r[2] for r in recognized[:lead])[:200]}


def word_timings(audio: Path, script: str, cfg: dict, log, use_whisper: bool = True) -> tuple[list, str]:
    words = _script_words(script)
    if use_whisper:
        try:
            recognized = _whisper_words(audio, cfg)
            if recognized:
                timed = align(words, recognized)
                # Mark words directly matched by sequence alignment. The
                # align() interpolator also fills missing words, but those
                # fabricated timestamps must NOT trigger visual reveals.
                import difflib
                a = [_norm(w) for w in words]
                b = [_norm(w[2]) for w in recognized]
                direct = {block.a + j
                          for block in difflib.SequenceMatcher(
                              a=a, b=b, autojunk=False).get_matching_blocks()
                          for j in range(block.size)}
                matched = len(direct)
                word_timings.last_direct_match_indices = sorted(direct)
                extra = extra_speech(words, recognized)
                log.log("subtitles_aligned", recognized=len(recognized), script=len(words), matched=matched,
                        extra=extra, transcript=" ".join(r[2] for r in recognized)[:1200])
                word_timings.last_extra = extra
                if matched >= len(words) * 0.6:
                    return timed, "whisper"
        except Exception as err:  # noqa: BLE001
            log.log("subtitles_whisper_error", error=str(err)[:300])
    word_timings.last_extra = None
    word_timings.last_direct_match_indices = []
    return _proportional(words, audio_duration(audio)), "proportional"


def group_lines(timed: list, max_chars: int, max_dur: float = 2.2) -> list[tuple[float, float, str]]:
    lines, cur, start = [], [], None
    for s, e, w in timed:
        candidate = " ".join([*(x[2] for x in cur), w])
        if cur and (len(candidate) > max_chars or e - start > max_dur or cur[-1][2][-1:] in ".!?;"):
            lines.append((start, cur[-1][1], " ".join(x[2] for x in cur)))
            cur, start = [], None
        if start is None:
            start = s
        cur.append((s, e, w))
    if cur:
        lines.append((start, cur[-1][1], " ".join(x[2] for x in cur)))
    return lines


def write_ass(lines: list, dest: Path, offset_s: float, sb: dict, width: int, height: int) -> Path:
    subs = pysubs2.SSAFile()
    subs.info["PlayResX"] = str(width)
    subs.info["PlayResY"] = str(height)
    position = (sb.get("subtitles") or {}).get("position", "lower_safe")
    style = pysubs2.SSAStyle(
        fontname="DejaVu Sans", fontsize=68, bold=True,
        primarycolor=pysubs2.Color(255, 255, 255), outlinecolor=pysubs2.Color(0, 0, 0),
        backcolor=pysubs2.Color(0, 0, 0, 120), outline=5, shadow=2,
        alignment=pysubs2.Alignment.BOTTOM_CENTER if position == "lower_safe" else pysubs2.Alignment.MIDDLE_CENTER,
        marginv=int(height * 0.25) if position == "lower_safe" else 0, marginl=110, marginr=150,
    )
    subs.styles["Default"] = style
    for s, e, text in lines:
        subs.append(pysubs2.SSAEvent(start=int((s + offset_s) * 1000), end=int((e + offset_s) * 1000), text=text))
    dest.parent.mkdir(parents=True, exist_ok=True)
    subs.save(str(dest))
    subs.save(str(dest.with_suffix(".srt")))
    return dest
