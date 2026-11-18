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

    model = WhisperModel(cfg["subtitles"]["whisper_model"], device="cpu", compute_type="int8")
    segments, _ = model.transcribe(_load_pcm16k(audio), language=cfg["subtitles"]["language"], word_timestamps=True)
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


def word_timings(audio: Path, script: str, cfg: dict, log, use_whisper: bool = True) -> tuple[list, str]:
    words = _script_words(script)
    if use_whisper:
        try:
            recognized = _whisper_words(audio, cfg)
            if recognized and abs(len(recognized) - len(words)) <= max(3, len(words) * 0.15):
                # Mapear por posición relativa: tiempos de whisper, texto del guion.
                n = len(recognized)
                timed = []
                for i, w in enumerate(words):
                    j = min(int(i * n / len(words)), n - 1)
                    k = min(int((i + 1) * n / len(words)) - 1, n - 1)
                    timed.append((recognized[j][0], recognized[max(j, k)][1], w))
                return timed, "whisper"
            log.log("subtitles_whisper_mismatch", recognized=len(recognized), script=len(words))
        except Exception as err:  # noqa: BLE001
            log.log("subtitles_whisper_error", error=str(err)[:300])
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
        marginv=int(height * 0.28) if position == "lower_safe" else 0, marginl=80, marginr=80,
    )
    subs.styles["Default"] = style
    for s, e, text in lines:
        subs.append(pysubs2.SSAEvent(start=int((s + offset_s) * 1000), end=int((e + offset_s) * 1000), text=text))
    dest.parent.mkdir(parents=True, exist_ok=True)
    subs.save(str(dest))
    subs.save(str(dest.with_suffix(".srt")))
    return dest
