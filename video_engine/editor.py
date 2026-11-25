"""Montaje con FFmpeg: normaliza clips, concatena, mezcla audio y quema subtítulos."""
from __future__ import annotations

import subprocess
from pathlib import Path


def _run(cmd: list[str], timeout: int = 900) -> None:
    proc = subprocess.run(cmd, capture_output=True, text=True, timeout=timeout)
    if proc.returncode != 0:
        raise RuntimeError(f"FFmpeg falló: {proc.stderr[-800:]}")


def has_audio(path: Path) -> bool:
    out = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "a", "-show_entries", "stream=index",
                          "-of", "csv=p=0", str(path)], capture_output=True, text=True).stdout.strip()
    return bool(out)


def normalize_clip(src: Path, dest: Path, duration: float, w: int, h: int, fps: int) -> Path:
    """Escala y recorta a w×h, fija fps, recorta a la duración y garantiza pista de audio estéreo 48 kHz."""
    vf = f"scale={w}:{h}:force_original_aspect_ratio=increase,crop={w}:{h},fps={fps},setsar=1,format=yuv420p"
    cmd = ["ffmpeg", "-y", "-loglevel", "error", "-i", str(src)]
    if has_audio(src):
        amap = ["-map", "0:v:0", "-map", "0:a:0"]
    else:
        cmd += ["-f", "lavfi", "-i", "anullsrc=r=48000:cl=stereo"]
        amap = ["-map", "0:v:0", "-map", "1:a:0"]
    cmd += [*amap, "-t", f"{duration:.3f}", "-vf", vf, "-af", "aresample=48000,aformat=channel_layouts=stereo",
            "-c:v", "libx264", "-preset", "veryfast", "-crf", "18", "-c:a", "aac", "-b:a", "192k", str(dest)]
    dest.parent.mkdir(parents=True, exist_ok=True)
    _run(cmd)
    return dest


def concat(clips: list[Path], dest: Path) -> Path:
    dest.parent.mkdir(parents=True, exist_ok=True)
    listing = dest.with_suffix(".txt")
    listing.write_text("".join(f"file '{c.resolve()}'\n" for c in clips), encoding="utf-8")
    _run(["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", str(listing), "-c", "copy", str(dest)])
    return dest


def _video_frames(path: Path, fps: int) -> int:
    """Use the *actual normalized video frames*, not an AAC-padded mp4 duration.

    This prevents round-to-frame drift between spoken word positions, scene
    cuts, and mixed sound when many 4.73/7.29s shots are concatenated.
    """
    from fractions import Fraction
    p = subprocess.run([
        "ffprobe", "-v", "error", "-select_streams", "v:0",
        "-show_entries", "stream=nb_frames,duration,avg_frame_rate",
        "-of", "json", str(path)],
        capture_output=True, text=True, check=True)
    import json
    streams = json.loads(p.stdout).get("streams") or []
    if not streams:
        raise ValueError(f"CUT_NO_VIDEO_STREAM: {path.name}")
    stream = streams[0]
    ratio = Fraction(stream.get("avg_frame_rate") or "0/1")
    if abs(float(ratio) - fps) > .01:
        raise ValueError(f"CUT_FPS_MISMATCH: {path.name} must be {fps} fps")
    raw_frames = stream.get("nb_frames")
    try:
        count = int(raw_frames)
    except (ValueError, TypeError):
        count = round(float(stream["duration"]) * fps)
    if count < 1:
        raise ValueError(f"CUT_EMPTY_VIDEO: {path.name}")
    return count


def concat_directed(clips: list[Path], dest: Path, cut_plan: dict) -> tuple[Path, dict]:
    """Join normalized MP4s with precise narration-directed hard/dissolve cuts.

    Returns a frame-calibrated assembly used by voice, sound, subtitles and
    visual cut QA. Only explicit SOURCE-VERIFIED time jumps may dissolve.
    No black fade, gratuitous swoosh, stock transition or new clip is made.
    """
    from .cut_director import plan_cuts
    if not clips:
        raise ValueError("CUT_NO_CLIPS")
    fps = cut_plan["fps"]
    proposed = cut_plan["cuts"]
    if len(proposed) != len(clips) - 1:
        raise ValueError("CUT_COUNT_MISMATCH")
    actual_frames = [_video_frames(c, fps) for c in clips]
    requested = [item["duration_frames"] for item in cut_plan["scenes"]]
    if len(requested) != len(actual_frames) or any(
            abs(actual - planned) > 1
            for actual, planned in zip(actual_frames, requested)):
        raise ValueError(
            "CUT_CLIP_DURATION_DRIFT: measured scene frames differ from "
            "the verified speech/pacing plan; don't silently desync audio.")
    spans = []
    cuts = []
    current = 0
    for i, (scene, frames) in enumerate(zip(cut_plan["scenes"], actual_frames)):
        overlap = proposed[i-1]["overlap_frames"] if i else 0
        if overlap < 0 or overlap >= frames or (i and overlap >= actual_frames[i-1]):
            raise ValueError("CUT_INVALID_OVERLAP")
        start = current - overlap
        if i:
            cuts.append({
                **proposed[i-1],
                "transition_start_s": round(start / fps, 4),
                "transition_end_s": round(current / fps, 4),
            })
        spans.append({
            **scene, "start_frame": start, "start_s": round(start / fps, 4),
            "duration_frames": frames,
            "duration_s": round(frames / fps, 4),
        })
        current = start + frames
    assembly = {
        **cut_plan, "scenes": spans, "cuts": cuts, "total_frames": current,
        "total_s": round(current / fps, 4), "measured": True,
    }
    if not any(c["style"] == "dissolve" for c in cuts):
        # Stream-copy concatenation remains the default: cheapest and safest.
        return concat(clips, dest), assembly
    dest.parent.mkdir(parents=True, exist_ok=True)
    command = ["ffmpeg", "-y", "-loglevel", "error"]
    for clip in clips:
        command += ["-i", str(clip)]
    filters = []
    for i, frames in enumerate(actual_frames):
        duration = frames / fps
        filters += [
            f"[{i}:v]settb=AVTB,setpts=PTS-STARTPTS,format=yuv420p[v{i}]",
            f"[{i}:a]aresample=48000,aformat=channel_layouts=stereo,"
            f"atrim=end={duration:.6f},asetpts=PTS-STARTPTS[a{i}]",
        ]
    v, a = "v0", "a0"
    merged_frames = actual_frames[0]
    for i, cut in enumerate(cuts, start=1):
        nxt_v, nxt_a = f"vm{i}", f"am{i}"
        frames = cut["overlap_frames"]
        if cut["style"] == "dissolve" and frames > 0:
            seconds = frames / fps
            offset = (merged_frames - frames) / fps
            effect=cut.get("effect") or "fade"
            if effect not in ("fade","smoothleft","smoothright"):effect="fade"
            filters += [
                f"[{v}][v{i}]xfade=transition={effect}:duration={seconds:.6f}:"
                f"offset={offset:.6f}[{nxt_v}]",
                f"[{a}][a{i}]acrossfade=d={seconds:.6f}:"
                f"c1=tri:c2=tri[{nxt_a}]",
            ]
        else:
            filters += [
                f"[{v}][v{i}]concat=n=2:v=1:a=0[{nxt_v}]",
                f"[{a}][a{i}]concat=n=2:v=0:a=1[{nxt_a}]",
            ]
        merged_frames += actual_frames[i] - frames
        v, a = nxt_v, nxt_a
    command += [
        "-filter_complex", ";".join(filters), "-map", f"[{v}]",
        "-map", f"[{a}]", "-c:v", "libx264", "-preset", "veryfast",
        "-crf", "19", "-pix_fmt", "yuv420p", "-r", str(fps),
        "-c:a", "aac", "-b:a", "192k", "-ar", "48000",
        "-movflags", "+faststart", str(dest),
    ]
    _run(command)
    return dest, assembly


def media_duration(path: Path) -> float:
    out = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(path)],
                         capture_output=True, text=True, check=True).stdout.strip()
    return float(out)


# Tratamiento de voz: corta graves, compresión suave, algo de presencia y calidez (estilo locución documental)
VOICE_CHAIN = ("highpass=f=75,lowpass=f=12000,"
               "equalizer=f=180:t=q:w=1:g=2,equalizer=f=3200:t=q:w=1.2:g=2.5,"
               "acompressor=threshold=-20dB:ratio=3:attack=8:release=180:makeup=2")


def bed_filter(vdur: float, idx: int) -> str:
    """Fondo sonoro sintetizado (sin licencias): tono de sala + dron grave con leve trémolo."""
    return (f"anoisesrc=color=brown:amplitude=0.035:duration={vdur:.3f}:sample_rate=48000,lowpass=f=900[room{idx}];"
            f"sine=frequency=55:duration={vdur:.3f}:sample_rate=48000,volume=0.05[d1_{idx}];"
            f"sine=frequency=82.41:duration={vdur:.3f}:sample_rate=48000,volume=0.03[d2_{idx}];"
            f"[d1_{idx}][d2_{idx}]amix=inputs=2:normalize=0,tremolo=f=0.15:d=0.5[drone{idx}];"
            f"[room{idx}][drone{idx}]amix=inputs=2:normalize=0,aformat=channel_layouts=stereo,"
            f"afade=t=in:d=1.5,afade=t=out:st={max(vdur - 2, 0):.3f}:d=2[bed{idx}]")


MUSIC_BELOW_VOICE_LU = 15.0   # la música (antes del ducking) 10 LU por debajo de la voz → en pausas se oye clara
DUCK = "threshold=0.03:ratio=2.5:attack=25:release=300"   # bajo la voz baja ~5 dB más (medido: ≈ −17,5 LU bajo la voz; en pausas ≈ −11 LU)


def measure_lufs(path: Path, pre: str = "") -> float | None:
    """Sonoridad integrada (EBU R128) de un archivo, opcionalmente tras un filtro."""
    chain = (pre + "," if pre else "") + "ebur128=framelog=quiet"
    r = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(path), "-af", chain, "-f", "null", "-"],
                       capture_output=True, text=True, timeout=300)
    vals = [ln.split("I:")[1].split("LUFS")[0].strip() for ln in r.stderr.splitlines() if ln.strip().startswith("I:")]
    try:
        v = float(vals[-1])
        return v if v > -70 else None
    except (IndexError, ValueError):
        return None


def voice_gain_db(narration: Path) -> tuple[float, dict]:
    """Match the treated voice to a stable dialogue reference before ducking.
    Bounded gain avoids boosting silence/noise or heavily compressing a hot take.
    """
    measured = measure_lufs(narration, f"aresample=48000,aformat=channel_layouts=stereo,{VOICE_CHAIN}")
    target = -15.0
    gain = max(-12.0, min(12.0, target - measured)) if measured is not None else 0.0
    return gain, {"treated_voice_lufs": measured, "target_voice_lufs": target,
                  "voice_gain_db": round(gain, 2),
                  "estimated_voice_lufs": round(measured + gain, 2) if measured is not None else None}


def music_gain_db(narration: Path, music: Path) -> tuple[float, dict]:
    """Ganancia para que la música quede MUSIC_BELOW_VOICE_LU por debajo de la voz ya tratada (medido, no a ojo)."""
    _, voice = voice_gain_db(narration)
    v = voice["estimated_voice_lufs"]
    m = measure_lufs(music, "aresample=48000,aformat=channel_layouts=stereo,equalizer=f=1200:t=q:w=1.4:g=-6")
    if v is None or m is None:
        return -10.5, {"voice_lufs": v, "music_lufs": m, "gain_db": -10.5, "note": "medida fallida, ganancia por defecto"}
    g = max(-30.0, min(6.0, (v - MUSIC_BELOW_VOICE_LU) - m))
    return g, {"voice_lufs": round(v, 1), "music_lufs": round(m, 1), "gain_db": round(g, 1),
               "target_music_below_voice_lu": MUSIC_BELOW_VOICE_LU}


def final_mix(video: Path, narration: Path, subs_ass: Path | None, dest: Path, narration_offset: float,
              ambient_volume: float, lufs: float, burn_subs: bool, bed: bool = True, sfx: Path | None = None,
              music: Path | None = None, music_volume: float = 0.14, music_gain: float | None = None) -> Path:
    """Ambiente (+ fondo) + música + efectos + narración tratada, con ducking bajo la voz y normalizado a `lufs`."""
    # Captions are an editorial output setting; require an actual track.
    if burn_subs and (subs_ass is None or not subs_ass.is_file()):
        raise ValueError("Caption overlay requested without an ASS track.")
    delay_ms = int(narration_offset * 1000)
    vdur = media_duration(video)
    amb_src = "[0:a]"
    pre = ""
    if bed:
        pre = bed_filter(vdur, 0) + ";"
        amb_src = "[0:a][bed0]amix=inputs=2:duration=first:normalize=0,"
    inputs = [video, narration]
    fx_idx = mus_idx = None
    if sfx:
        fx_idx = len(inputs); inputs.append(sfx)
    if music:
        mus_idx = len(inputs); inputs.append(music)
    pad = f"apad=whole_dur={vdur:.3f},atrim=0:{vdur:.3f}"
    nsplit = 2 + (1 if music else 0) + (1 if sfx else 0)
    voice_gain, _ = voice_gain_db(narration)
    afilter = (
        pre +
        f"[1:a]aresample=48000,aformat=channel_layouts=stereo,{VOICE_CHAIN},volume={voice_gain:.2f}dB,adelay={delay_ms}|{delay_ms},{pad}[nar];"
        f"[nar]asplit={nsplit}" + "".join(f"[nar{i}]" for i in range(1, nsplit + 1)) + ";"
        f"{amb_src}volume={ambient_volume}[amb];"
        f"[amb][nar1]sidechaincompress=threshold=0.03:ratio=8:attack=20:release=400[ducked];"
    )
    mix = ["[ducked]", "[nar2]"]
    if fx_idx is not None:
        afilter += (f"[{fx_idx}:a]aresample=48000,aformat=channel_layouts=stereo,volume=0.8,{pad}[fx0];"
                    f"[fx0][nar{nsplit}]sidechaincompress=threshold=0.035:ratio=3:attack=15:release=250[fx];")
        mix.append("[fx]")
    if mus_idx is not None:
        # música: graves y agudos intactos, hueco en la banda de la voz y ducking suave (sigue presente entre frases)
        afilter += (f"[{mus_idx}:a]aresample=48000,aformat=channel_layouts=stereo,"
                    f"equalizer=f=1200:t=q:w=1.4:g=-6,"
                    + (f"volume={music_gain:.2f}dB," if music_gain is not None else f"volume={music_volume},")
                    + f"{pad}[mus0];"
                    f"[mus0][nar3]sidechaincompress={DUCK}[mus];")
        mix.append("[mus]")
    afilter += (f"{''.join(mix)}amix=inputs={len(mix)}:duration=first:normalize=0,"
                f"loudnorm=I={lufs}:TP=-2.0:LRA=11,"
                # loudnorm en una pasada puede pasarse del pico, sobre todo con efectos transitorios (pasos, golpes);
                # limitador final a −3,6 dBFS: el AAC añade 1–2 dB de pico en transitorios tipo ruido; así el pico verdadero queda < −1 dBTP (puerta A01)
                # (el limitador actúa sobre la señal sobremuestreada a 192 kHz de loudnorm: así ve los picos entre muestras)
                f"alimiter=limit=0.66:attack=1:release=60:level=false,aresample=48000[aout]")
    cmd = ["ffmpeg", "-y", "-loglevel", "error"]
    for i in inputs:
        cmd += ["-i", str(i)]
    cmd += ["-filter_complex", afilter, "-map", "0:v", "-map", "[aout]"]
    if burn_subs and subs_ass:
        path = str(subs_ass.resolve()).replace("\\", "/").replace(":", "\\:")
        cmd += ["-vf", f"ass='{path}'", "-c:v", "libx264", "-preset", "medium", "-crf", "19"]
    else:
        cmd += ["-c:v", "copy"]
    cmd += ["-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-movflags", "+faststart", "-t", f"{vdur:.3f}", str(dest)]
    dest.parent.mkdir(parents=True, exist_ok=True)
    _run(cmd)
    return dest


FONT_BOLD = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"


def make_cover(video: Path, title: str, at_s: float, dest: Path, width: int = 1080) -> Path | None:
    """Portada vertical: fotograma representativo + título grande arriba (para TikTok/Reels/miniatura)."""
    import textwrap
    lines = textwrap.wrap(" ".join((title or "").upper().split()), 16)[:4]
    font = FONT_BOLD if Path(FONT_BOLD).exists() else ""
    # Una línea por drawtext: algunas compilaciones de ffmpeg (con text_shaping/harfbuzz) dibujan el salto de
    # línea de un textfile como un cuadrito "▯" al final de cada línea. Sin saltos, no hay glifo que falte.
    size, step, top, pad = 96, 110, 300, 28
    parts = []
    if lines:
        parts.append(f"drawbox=x=0:y={top - pad}:w=iw:h={len(lines) * step - (step - size) + 2 * pad}:"
                     f"color=black@0.62:t=fill")
    for i, line in enumerate(lines):
        txt = dest.with_name(f"{dest.stem}_l{i}.txt")
        txt.write_text(line, encoding="utf-8")
        parts.append(f"drawtext=textfile={txt}:fontfile={font}:fontsize={size}:fontcolor=white:"
                     f"x=(w-text_w)/2:y={top + i * step}")
    draw = ",".join(parts) if parts else "null"
    cmd = ["ffmpeg", "-y", "-loglevel", "error", "-ss", f"{max(0.0, at_s):.2f}", "-i", str(video), "-frames:v", "1",
           "-vf", f"scale={width}:-2,eq=contrast=1.08:saturation=1.1,{draw}", "-q:v", "2", str(dest)]
    try:
        subprocess.run(cmd, check=True, timeout=120)
        return dest
    except Exception:  # noqa: BLE001 — la portada es opcional
        return None
    finally:
        for f in dest.parent.glob(f"{dest.stem}_l*.txt"):
            f.unlink(missing_ok=True)
