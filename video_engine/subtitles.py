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


def _norm(w: str) -> str:
    return re.sub(r"[^\w]", "", w.lower())


# Whisper commonly writes spoken calendar ordinals as digits. Normalize
# only a day following a month; never treat arbitrary "first"/"one" as
# interchangeable or certify interpolated timestamps as measured.
_MONTHS = frozenset("january february march april may june july august september october november december".split())
_DAY_ORDINALS = dict(zip(
    "first second third fourth fifth sixth seventh eighth ninth tenth eleventh twelfth thirteenth fourteenth fifteenth sixteenth seventeenth eighteenth nineteenth twentieth".split(),
    range(1, 21)))
_DAY_ORDINALS["thirtieth"] = 30


def _alignment_tokens(words: list[str]) -> list[str]:
    tokens = [_norm(w) for w in words]
    for i in range(1, len(tokens)):
        if tokens[i-1] not in _MONTHS:
            continue
        token = tokens[i]
        day = _DAY_ORDINALS.get(token)
        if day is None:
            match = re.fullmatch(r"([0-9]{1,2})(?:st|nd|rd|th)?", token)
            if match and 1 <= int(match.group(1)) <= 31:
                day = int(match.group(1))
        if day is not None:
            tokens[i] = str(day)
    return tokens


def align(script_words: list[str], recognized: list[tuple[float, float, str]]) -> list[tuple[float, float, str]]:
    """Alinea palabras del guion con las reconocidas (difflib) e interpola las no emparejadas."""
    import difflib

    a = _alignment_tokens(script_words)
    b = _alignment_tokens([w[2] for w in recognized])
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

    a = _alignment_tokens(script_words)
    b = _alignment_tokens([r[2] for r in recognized])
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
                a = _alignment_tokens(words)
                b = _alignment_tokens([w[2] for w in recognized])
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


def group_lines(timed: list, max_chars: int, max_dur: float = 2.2, max_words: int | None = None) -> list[tuple[float, float, str]]:
    lines, cur, start = [], [], None
    for s, e, w in timed:
        candidate = " ".join([*(x[2] for x in cur), w])
        if cur and (len(candidate) > max_chars or e - start > max_dur or cur[-1][2][-1:] in ".!?;" or (max_words is not None and len(cur)>=max_words)):
            lines.append((start, cur[-1][1], " ".join(x[2] for x in cur)))
            cur, start = [], None
        if start is None:
            start = s
        cur.append((s, e, w))
    if cur:
        lines.append((start, cur[-1][1], " ".join(x[2] for x in cur)))
    return lines


def placed_caption_lines(rows: list, placements: list, video_s: float, tempo: float = 1.0,
                         max_chars: int = 19, max_words: int = 1) -> list:
    """Reuse speech alignment and final montage placements, no new TTS/ASR.
    The stored word clock is relative to each segment before the final fit.
    End each caption within its actual spoken segment; never span a cut's
    silent tail. Short phrases preserve the animated scene behind the text.
    """
    by_scene = {}
    for row in rows:
        by_scene.setdefault(row["scene_id"], []).append(row)
    result=[]
    for placement in placements:
        pending=by_scene.get(placement.get("scene_id")) or []
        if not pending:
            continue
        row=pending.pop(0)
        start=float(placement["start_s"])
        end=min(video_s,float(placement.get("end_s",start+placement["duration_s"])))
        words=row.get("words") or []
        timed=[]
        for i,(at,word) in enumerate(words):
            a=start+float(at)/max(1.,tempo)
            b=start+float(words[i+1][0])/max(1.,tempo) if i+1<len(words) else end
            if a<end:
                timed.append((max(start,a),min(end,max(a+.05,b)),str(word)))
        cur=[]
        for item in timed:
            if cur and (len(cur)>=max_words or len(" ".join([x[2] for x in cur]+[item[2]]))>max_chars
                        or item[1]-cur[0][0]>.82 or cur[-1][2].endswith((".","?","!",";"))):
                result.append((cur[0][0],cur[-1][1]," ".join(x[2] for x in cur)))
                cur=[]
            cur.append(item)
        if cur:
            result.append((cur[0][0],cur[-1][1]," ".join(x[2] for x in cur)))
    result.sort(key=lambda x:x[0])
    return [(a,min(b,result[i+1][0]) if i+1<len(result) else b,t)
            for i,(a,b,t) in enumerate(result)
            if min(b,result[i+1][0] if i+1<len(result) else b)>a]


def caption_font() -> str:
    import subprocess
    try:
        match=subprocess.run(["fc-match","-f","%{family}","Lilita One"],capture_output=True,text=True,timeout=3,check=False).stdout
    except (OSError,subprocess.TimeoutExpired):
        match=""
    return "Lilita One" if "Lilita One" in match else "DejaVu Sans"


def write_ass(lines: list, dest: Path, offset_s: float, sb: dict, width: int, height: int) -> Path:
    subs = pysubs2.SSAFile()
    subs.info["PlayResX"] = str(width)
    subs.info["PlayResY"] = str(height)
    position = (sb.get("subtitles") or {}).get("position", "lower_safe")
    font=caption_font()
    lilita=font=="Lilita One"
    style = pysubs2.SSAStyle(
        fontname=font, fontsize=round(width*(104/1080 if lilita else .083)), bold=not lilita,
        primarycolor=pysubs2.Color(255, 255, 255), outlinecolor=pysubs2.Color(0, 0, 0),
        backcolor=pysubs2.Color(0, 0, 0, 120), outline=round(width*(9/1080 if lilita else .007)), shadow=3,
        alignment=pysubs2.Alignment.MIDDLE_CENTER,
        marginv=0, marginl=90, marginr=90,
    )
    subs.styles["Default"] = style
    plain = pysubs2.SSAFile()
    for s, e, text in lines:
        start,end=int((s + offset_s) * 1000),int((e + offset_s) * 1000)
        # Render the source kit\'s restrained 70 ms pop, without leaking ASS tags into SRT.
        tag = r"{\pos(" + str(width//2) + "," + str(round(height*.66) if position=="lower_safe" else height//2) + r")\fscx88\fscy88\t(0,70,\fscx100\fscy100)}"
        subs.append(pysubs2.SSAEvent(start=start,end=end,text=tag+text))
        plain.append(pysubs2.SSAEvent(start=start,end=end,text=text))
    if sb.get("content_profile")=="fictional_simulation":
        # A brief, legible fiction disclosure, distinct from the spoken captions.
        notice=r"{\an8\pos("+str(width//2)+","+str(round(height*.10))+r")\fs"+str(round(width*.037))+r"\bord3\shad0}FICTIONAL SCENARIO"
        subs.append(pysubs2.SSAEvent(start=0,end=3000,text=notice,layer=1))
    dest.parent.mkdir(parents=True, exist_ok=True)
    subs.save(str(dest))
    plain.save(str(dest.with_suffix(".srt")))
    return dest
